'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin, authClient } from '@/lib/supabase/server';
import { db } from '@/lib/supabase/admin';
import { uploadImages, files, money, ping, log, chatExtras, type Project, type Client } from '@/lib/portal';
import { sendMail, siteUrl } from '@/lib/brevo';
import { sendToSpace } from './brands/actions';
import { reviewEmail, completionEmail, noticeEmail } from '@/lib/contactEmails';

const s = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
const n = (fd: FormData, k: string) => Math.max(0, Number(s(fd, k).replace(/[^\d.]/g, '')) || 0);
const url = (v: string) => (!v ? null : /^https?:\/\//i.test(v) ? v : `https://${v}`);
const back = (id: string) => { revalidatePath(`/studio/project/${id}`); void ping(id); };

export async function signOut() {
  const sb = await authClient();
  await sb.auth.signOut();
  redirect('/studio/login');
}

/* ── leads & clients ── */

export async function setLeadStatus(id: string, status: string) {
  await requireAdmin();
  await db().from('leads').update({ status }).eq('id', id);
  revalidatePath('/studio');
}

export async function convertLead(id: string) {
  await requireAdmin();
  const { data: l } = await db().from('leads').select('*').eq('id', id).single();
  if (!l) return;
  const { data: c } = await db().from('clients').insert({ name: l.name, email: l.email, phone: l.phone }).select('id').single();
  const { data: p } = await db().from('projects').insert({ client_id: c!.id, name: `${l.name}: ${l.type || 'Project'}`, payment_note: null }).select('id').single();
  await db().from('leads').update({ status: 'converted', client_id: c!.id }).eq('id', id);
  redirect(`/studio/project/${p!.id}`);
}

export async function createClientProject(fd: FormData) {
  await requireAdmin();
  const name = s(fd, 'name');
  if (!name) return;
  const { data: c, error } = await db().from('clients').insert({ name, email: s(fd, 'email') || null, phone: s(fd, 'phone') || null, company: s(fd, 'company') || null }).select('id').single();
  if (error) throw new Error(error.message);
  const { data: p } = await db().from('projects').insert({
    client_id: c!.id, name: s(fd, 'project') || `${name}: Website`, live_url: url(s(fd, 'live_url')),
    total_amount: n(fd, 'total'), advance_paid: n(fd, 'advance'),
  }).select('id').single();
  redirect(`/studio/project/${p!.id}`);
}

export async function updateClient(fd: FormData) {
  await requireAdmin();
  await db().from('clients').update({ name: s(fd, 'name'), email: s(fd, 'email') || null, phone: s(fd, 'phone') || null, company: s(fd, 'company') || null, notes: s(fd, 'notes') || null }).eq('id', s(fd, 'id'));
  back(s(fd, 'project_id'));
}

/* ── project ── */

export async function updateProject(fd: FormData) {
  await requireAdmin();
  const id = s(fd, 'id');
  // payment QR: upload a new one, or remove the current one
  const qr = fd.get('pay_qr');
  let pay_qr: string | null | undefined;
  if (qr instanceof File && qr.size) {
    if (!/^image\//.test(qr.type)) throw new Error('The QR must be an image.');
    [pay_qr] = await uploadImages(id, [qr]);
  } else if (s(fd, 'remove_qr')) pay_qr = null;
  await db().from('projects').update({
    upi_id: s(fd, 'upi_id').replace(/\s/g, '') || null, ...(pay_qr !== undefined ? { pay_qr } : {}),
    name: s(fd, 'name'), live_url: url(s(fd, 'live_url')), total_amount: n(fd, 'total'), advance_paid: n(fd, 'advance'), payment_note: s(fd, 'payment_note') || null,
    launch_date: s(fd, 'launch_date') || null, support_days: Math.min(3650, Math.round(n(fd, 'support_days'))),
  }).eq('id', id);
  back(id);
}

export async function rotateLink(id: string) {
  await requireAdmin();
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  await db().from('projects').update({ token: Buffer.from(bytes).toString('hex'), token_active: true }).eq('id', id);
  back(id);
}

export async function toggleLink(id: string, active: boolean) {
  await requireAdmin();
  await db().from('projects').update({ token_active: active }).eq('id', id);
  back(id);
}

async function projectWithClient(id: string) {
  const { data: p } = await db().from('projects').select('*').eq('id', id).single<Project>();
  const { data: c } = await db().from('clients').select('*').eq('id', p!.client_id).single<Client>();
  return { p: p!, c: c! };
}

/** site is live and done: ask for the balance. Support starts only after you confirm the payment. */
export async function completeProject(id: string) {
  await requireAdmin();
  const { p, c } = await projectWithClient(id);
  const now = new Date().toISOString();
  await db().from('projects').update({
    status: 'completed', completed_at: now, phase: 'launch', pay_claimed_at: null, paid_at: null,
    live_at: p.live_at || now, support_until: null, token_active: true,
  }).eq('id', id);
  const balance = Number(p.total_amount) - Number(p.advance_paid);
  await log(id, 'admin', 'completed', money(balance, p.currency) + ' due');
  if (c.email) {
    try {
      await sendMail({ email: c.email, name: c.name }, `${p.name} is complete · balance due · bydattu.`,
        completionEmail(c.name, p.name, money(balance, p.currency), [p.upi_id ? `UPI: ${p.upi_id} (or scan the QR on your project page)` : '', p.payment_note || ''].filter(Boolean).join('\n'), `${siteUrl()}/p/${p.token}`, p.live_url, p.support_days));
    } catch (e) { console.error('[complete mail]', e); }
  }
  back(id);
}

/** you verified the payment: support days start now */
export async function markPaid(id: string) {
  await requireAdmin();
  const { p, c } = await projectWithClient(id);
  const now = new Date(), until = new Date(now.getTime() + p.support_days * 864e5);
  await db().from('projects').update({
    status: 'paid', pay_claimed_at: null, paid_at: now.toISOString(), advance_paid: p.total_amount,
    live_at: p.live_at || now.toISOString(), support_until: until.toISOString(), token_active: true,
  }).eq('id', id);
  await log(id, 'admin', 'paid', `${p.support_days} days support`);
  if (c.email) {
    try {
      await sendMail({ email: c.email, name: c.name }, `Payment received · ${p.name} · bydattu.`, noticeEmail({
        eyebrow: 'Payment received', title: `Thank you, ${c.name.split(' ')[0]}.`, sub: `${p.support_days} days of support start today`,
        text: `Your payment for ${p.name} is confirmed. Until ${until.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}, report any issue or ask for small changes through your project link.`,
        link: `${siteUrl()}/p/${p.token}`, cta: 'Open your project ↗',
      }));
    } catch (e) { console.error('[paid mail]', e); }
  }
  back(id);
}

/** back to building: clears the balance request and any support window */
export async function reopenProject(id: string) {
  await requireAdmin();
  await db().from('projects').update({ status: 'active', completed_at: null, paid_at: null, pay_claimed_at: null, support_until: null, token_active: true }).eq('id', id);
  back(id);
}

export async function deleteProject(id: string) {
  await requireAdmin();
  const { p } = await projectWithClient(id);
  const { data: list } = await db().storage.from('portal').list(id, { limit: 1000 });
  if (list?.length) await db().storage.from('portal').remove(list.map(f => `${id}/${f.name}`));
  await db().from('projects').delete().eq('id', id);
  const { count } = await db().from('projects').select('id', { count: 'exact', head: true }).eq('client_id', p.client_id);
  if (!count) await db().from('clients').delete().eq('id', p.client_id);
  redirect('/studio');
}

/* ── timeline updates ── */

export async function addUpdate(fd: FormData) {
  await requireAdmin();
  const title = s(fd, 'title');
  if (title) {
    await db().from('updates').insert({ project_id: s(fd, 'project_id'), title, body: s(fd, 'body') || null });
    await log(s(fd, 'project_id'), 'admin', 'update', title);
  }
  back(s(fd, 'project_id'));
}

export async function deleteUpdate(id: string, projectId: string) {
  await requireAdmin();
  await db().from('updates').delete().eq('id', id);
  back(projectId);
}

/* ── pages & features ── */

export async function saveItem(fd: FormData) {
  await requireAdmin();
  const projectId = s(fd, 'project_id'), id = s(fd, 'id');
  const row: Record<string, unknown> = {
    title: s(fd, 'title'), kind: s(fd, 'kind') || 'page', description: s(fd, 'description') || null, preview_url: (v => (!v ? null : v.startsWith('/') ? v : /^https?:\/\//i.test(v) ? v : /\./.test(v.split('/')[0]) ? `https://${v}` : `/${v}`))(s(fd, 'preview_url')),
    due_date: s(fd, 'due_date') || null,
  };
  if (s(fd, 'status')) row.status = s(fd, 'status');
  if (!row.title) return;
  if (id) await db().from('items').update(row).eq('id', id);
  else {
    const { count } = await db().from('items').select('id', { count: 'exact', head: true }).eq('project_id', projectId);
    await db().from('items').insert({ ...row, project_id: projectId, sort: count || 0 });
  }
  back(projectId);
}

/* ── item media: screenshots and videos go straight from the browser to storage (no size limit from the server) ── */
const MEDIA = /\.(png|jpe?g|webp|gif|avif|mp4|webm|mov|m4v)$/i;
export async function mediaTargets(projectId: string, names: { name: string; size: number }[]) {
  await requireAdmin();
  const out: { path: string; token: string }[] = [];
  for (const f of names.slice(0, 20)) {
    if (!MEDIA.test(f.name)) throw new Error(`${f.name}: only images or videos (mp4, webm, mov).`);
    if (f.size > 50 * 1024 * 1024) throw new Error(`${f.name} is over 50 MB.`);
    const ext = f.name.split('.').pop()!.toLowerCase();
    const path = `${projectId}/${crypto.randomUUID()}.${ext}`;
    const { data, error } = await db().storage.from('portal').createSignedUploadUrl(path);
    if (error) throw new Error(error.message);
    out.push({ path, token: data.token });
  }
  return out;
}

export async function addItemMedia(itemId: string, projectId: string, paths: string[]) {
  await requireAdmin();
  const ok = paths.filter(p => p.startsWith(projectId + '/') && MEDIA.test(p));
  const { data } = await db().from('items').select('media').eq('id', itemId).eq('project_id', projectId).single();
  await db().from('items').update({ media: [...(data?.media || []), ...ok] }).eq('id', itemId);
  back(projectId);
}

export async function removeItemMedia(itemId: string, projectId: string, path: string) {
  await requireAdmin();
  const { data } = await db().from('items').select('media').eq('id', itemId).eq('project_id', projectId).single();
  await db().from('items').update({ media: (data?.media || []).filter((m: string) => m !== path) }).eq('id', itemId);
  if (path.startsWith(projectId + '/')) await db().storage.from('portal').remove([path]);
  back(projectId);
}

export async function deleteItem(id: string, projectId: string) {
  await requireAdmin();
  await db().from('items').delete().eq('id', id);
  back(projectId);
}

export async function submitForReview(id: string, projectId: string) {
  await requireAdmin();
  const { data: it } = await db().from('items').update({ status: 'review', submitted_at: new Date().toISOString(), client_notified_at: null, decided_at: null }).eq('id', id).select('title').single();
  await log(projectId, 'admin', 'submitted', it?.title);
  back(projectId);
}

/** one batched mail: "N items to review" for everything submitted since the last notice */
export async function notifyClient(projectId: string) {
  await requireAdmin();
  const { p, c } = await projectWithClient(projectId);
  if (!c.email) throw new Error('This client has no email address.');
  const { data: items } = await db().from('items').select('id,title').eq('project_id', projectId).eq('status', 'review').is('client_notified_at', null);
  if (!items?.length) return;
  await sendMail({ email: c.email, name: c.name }, `${items.length} ${items.length === 1 ? 'item' : 'items'} ready for your review · ${p.name}`,
    reviewEmail(c.name, p.name, items.map(i => i.title), `${siteUrl()}/p/${p.token}`));
  await db().from('items').update({ client_notified_at: new Date().toISOString() }).in('id', items.map(i => i.id));
  await log(projectId, 'admin', 'notified', `${items.length} item(s) emailed for review`);
  back(projectId);
}

/* ── conversation ── */

export async function adminComment(fd: FormData) {
  await requireAdmin();
  const projectId = s(fd, 'project_id'), body = s(fd, 'body');
  const att = await uploadImages(projectId, files(fd));
  if (!body && !att.length) return;
  const { data: it } = await db().from('comments').insert({ item_id: s(fd, 'item_id'), author: 'admin', body, attachments: att, seen: false }).select('item_id').single();
  const { data: ti } = await db().from('items').select('title').eq('id', it?.item_id || '').maybeSingle();
  await log(projectId, 'admin', 'replied', ti?.title);
  back(projectId);
}

export async function markSeen(projectId: string, what = { chat: true, comments: true }) {
  await requireAdmin();
  const { data: items } = what.comments ? await db().from('items').select('id').eq('project_id', projectId) : { data: null };
  await Promise.all([
    items?.length ? db().from('comments').update({ seen: true }).eq('author', 'client').eq('seen', false).in('item_id', items.map(i => i.id)) : null,
    what.chat ? db().from('messages').update({ seen: true }).eq('project_id', projectId).eq('author', 'client').eq('seen', false) : null,
  ]);
  // the client's "Seen" tick updates live
  if (what.chat) void ping(projectId);
}

/** add days to the support window (also reopens an expired link) */
export async function extendSupport(id: string, days: number) {
  await requireAdmin();
  const { p } = await projectWithClient(id);
  const base = Math.max(Date.now(), p.support_until ? new Date(p.support_until).getTime() : 0);
  await db().from('projects').update({ support_until: new Date(base + Math.max(1, days) * 864e5).toISOString(), token_active: true }).eq('id', id);
  await log(id, 'admin', 'extended', `+${days} days`);
  back(id);
}

export async function extendSupportForm(fd: FormData) {
  await extendSupport(s(fd, 'id'), Math.round(n(fd, 'days')) || 7);
}

/** close the support window now */
export async function endSupport(id: string) {
  await requireAdmin();
  await db().from('projects').update({ support_until: new Date().toISOString() }).eq('id', id);
  await log(id, 'admin', 'ended');
  back(id);
}

export async function toggleTab(id: string, tab: string, hide: boolean) {
  await requireAdmin();
  if (!['brief', 'pages', 'chat'].includes(tab)) return;
  const { data } = await db().from('projects').select('hidden_tabs').eq('id', id).single();
  const cur: string[] = data?.hidden_tabs || [];
  await db().from('projects').update({ hidden_tabs: hide ? [...new Set([...cur, tab])] : cur.filter(t => t !== tab) }).eq('id', id);
  back(id);
}

/** your bell: mark everything clients did as read */
export async function readAdminNotifs() {
  await requireAdmin();
  await Promise.all(['activity', 'space_activity'].map(t => db().from(t).update({ seen: true }).eq('actor', 'client').eq('seen', false)));
}

export async function setPhase(id: string, phase: string) {
  await requireAdmin();
  await db().from('projects').update({ phase }).eq('id', id);
  await log(id, 'admin', 'phase', phase);
  back(id);
}

/* ── project chat ── */

export async function adminMessage(fd: FormData) {
  await requireAdmin();
  const projectId = s(fd, 'project_id'), body = s(fd, 'body').slice(0, 5000);
  const att = await uploadImages(projectId, files(fd));
  if (!body && !att.length) return { ok: false, error: 'Write a message.' };
  const { refs, reply_to } = await chatExtras(projectId, fd);
  await db().from('messages').insert({ project_id: projectId, author: 'admin', body, attachments: att, refs, reply_to });
  await log(projectId, 'admin', 'message', body.length > 160 ? body.slice(0, 157) + '…' : body);
  // email the client only if they haven't been on the portal for 15 min and weren't mailed in the last hour
  const { p, c } = await projectWithClient(projectId);
  const quiet = (t: string | null, min: number) => !t || Date.now() - new Date(t).getTime() > min * 60000;
  if (c.email && quiet(p.client_last_seen, 15) && quiet(p.last_client_mail_at, 60)) {
    try {
      await sendMail({ email: c.email, name: c.name }, `New message about ${p.name} · bydattu.`, noticeEmail({
        eyebrow: 'New message', title: `Hi ${c.name.split(' ')[0]}, you have a new message.`, sub: p.name,
        text: body.length > 400 ? body.slice(0, 400) + '…' : body, link: `${siteUrl()}/p/${p.token}?tab=chat`, cta: 'Reply in your portal ↗',
      }));
      await db().from('projects').update({ last_client_mail_at: new Date().toISOString() }).eq('id', projectId);
    } catch (e) { console.error('[chat mail]', e); }
  }
  back(projectId);
  return { ok: true };
}

/* ── things needed from the client ── */

export async function addRequest(fd: FormData) {
  await requireAdmin();
  const projectId = s(fd, 'project_id'), title = s(fd, 'title');
  if (!title) return;
  await db().from('requests').insert({ project_id: projectId, title, description: s(fd, 'description') || null, due_date: s(fd, 'due_date') || null });
  await log(projectId, 'admin', 'requested', title);
  if (fd.get('email') === '1') {
    const { p, c } = await projectWithClient(projectId);
    if (c.email) await sendMail({ email: c.email, name: c.name }, `I need something from you · ${p.name}`, noticeEmail({
      eyebrow: 'Needed from you', title, sub: p.name, text: s(fd, 'description'), link: `${siteUrl()}/p/${p.token}`, cta: 'Upload or reply ↗',
    }));
  }
  back(projectId);
}

export async function setRequestStatus(id: string, projectId: string, status: string) {
  await requireAdmin();
  await db().from('requests').update({ status }).eq('id', id);
  back(projectId);
}

export async function deleteRequest(id: string, projectId: string) {
  await requireAdmin();
  await db().from('requests').delete().eq('id', id);
  back(projectId);
}

/** reply straight from a bell notification */
export async function replyFromNotif(text: string, activityId: string) {
  await requireAdmin();
  const { data: a } = await db().from('activity').select('project_id').eq('id', activityId).maybeSingle();
  if (!a) {
    // not a project notification: it may be from a brand workspace
    const { data: w } = await db().from('space_activity').select('space_id').eq('id', activityId).maybeSingle();
    return w ? sendToSpace(w.space_id, { body: text, files: [], refs: [], replyTo: null }) : { ok: false, error: 'Project not found.' };
  }
  const fd = new FormData();
  fd.set('project_id', a.project_id); fd.set('body', text);
  return adminMessage(fd);
}
