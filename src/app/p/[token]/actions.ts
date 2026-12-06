'use server';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/supabase/admin';
import { uploadImages, files, ping, log, linkOpen, type Project, type Client } from '@/lib/portal';
import { sendMail, ownerEmail, siteUrl } from '@/lib/brevo';
import { activityEmail } from '@/lib/contactEmails';
import { BRIEF_KEYS, type BriefData } from '@/lib/brief';
import { BLOCKED, MAX_FILE, safeName } from '@/lib/files';

/** the token is the client's key: every action re-checks it */
async function project(token: string) {
  const { data: p } = await db().from('projects').select('*').eq('token', token).maybeSingle<Project>();
  if (!p || !linkOpen(p)) throw new Error('This link is no longer active.');
  const { data: c } = await db().from('clients').select('*').eq('id', p.client_id).single<Client>();
  return { p, c: c! };
}
async function guard(token: string, itemId: string) {
  const { p, c } = await project(token);
  const { data: item } = await db().from('items').select('id,title,project_id,status').eq('id', itemId).eq('project_id', p.id).maybeSingle();
  if (!item) throw new Error('Item not found.');
  return { p, c, item };
}

/** owner mail; `throttle` skips it if one went out in the last 10 minutes (chat bursts) */
async function tellOwner(c: Client, p: Project, what: string, detail: string, throttle = false) {
  if (throttle && p.last_owner_mail_at && Date.now() - new Date(p.last_owner_mail_at).getTime() < 10 * 60000) return;
  try {
    await sendMail({ email: ownerEmail(), name: 'bydattu.' }, `${c.name} ${what} · ${p.name}`,
      activityEmail(c.name, p.name, what, detail, `${siteUrl()}/studio/project/${p.id}`), c.email ? { email: c.email, name: c.name } : undefined);
    await db().from('projects').update({ last_owner_mail_at: new Date().toISOString() }).eq('id', p.id);
  } catch (e) { console.error('[portal] owner mail', e); }
}

const done = async (token: string, id: string) => { revalidatePath(`/p/${token}`); await ping(id); };
const msg = (e: unknown) => (e as Error).message;

export async function approveItem(token: string, itemId: string) {
  const { p, c, item } = await guard(token, itemId);
  await db().from('items').update({ status: 'approved', decided_at: new Date().toISOString() }).eq('id', itemId);
  await log(p.id, 'client', 'approved', item.title);
  await done(token, p.id);
  await tellOwner(c, p, `approved “${item.title}”`, '');
}

/** comment on an item; with `changes` set it also moves the item to "changes requested" */
export async function clientComment(token: string, fd: FormData) {
  try {
    const itemId = String(fd.get('item_id') || ''), body = String(fd.get('body') || '').trim().slice(0, 5000);
    const changes = fd.get('changes') === '1';
    const { p, c, item } = await guard(token, itemId);
    const att = await uploadImages(p.id, files(fd).slice(0, 6));
    if (!body && !att.length) return { ok: false, error: 'Write a comment or attach an image.' };
    await db().from('comments').insert({ item_id: itemId, author: 'client', body, attachments: att });
    if (changes) await db().from('items').update({ status: 'changes', decided_at: new Date().toISOString() }).eq('id', itemId);
    await log(p.id, 'client', changes ? 'changes' : 'commented', item.title);
    await done(token, p.id);
    await tellOwner(c, p, changes ? `asked for changes on “${item.title}”` : `commented on “${item.title}”`, body + (att.length ? `\n\n+ ${att.length} attachment${att.length > 1 ? 's' : ''}` : ''));
    return { ok: true };
  } catch (e) { return { ok: false, error: msg(e) }; }
}

export async function clientMessage(token: string, fd: FormData) {
  try {
    const body = String(fd.get('body') || '').trim().slice(0, 5000);
    const { p, c } = await project(token);
    const att = await uploadImages(p.id, files(fd).slice(0, 6));
    if (!body && !att.length) return { ok: false, error: 'Write a message.' };
    // @mentions: only refs that belong to this project survive
    const want = fd.getAll('ref').map(String).slice(0, 10);
    const ids = (k: string) => want.filter(r => r.startsWith(k + ':')).map(r => r.slice(k.length + 1));
    const [{ data: its }, { data: rqs }] = await Promise.all([
      ids('item').length ? db().from('items').select('id,title').eq('project_id', p.id).in('id', ids('item')) : Promise.resolve({ data: [] as { id: string; title: string }[] }),
      ids('req').length ? db().from('requests').select('id,title').eq('project_id', p.id).in('id', ids('req')) : Promise.resolve({ data: [] as { id: string; title: string }[] }),
    ]);
    const refs = [...(its || []).map(i => `item:${i.id}`), ...(rqs || []).map(r => `req:${r.id}`), ...(want.includes('brief') ? ['brief'] : [])];
    const titles = [...(its || []).map(i => i.title), ...(rqs || []).map(r => r.title), ...(want.includes('brief') ? ['Brief'] : [])];
    await db().from('messages').insert({ project_id: p.id, author: 'client', body, attachments: att, refs });
    await log(p.id, 'client', titles.length ? 'mention' : 'message', titles.length ? titles.join(', ') + ' (chat)' : body.slice(0, 80));
    await done(token, p.id);
    if (titles.length) await tellOwner(c, p, `mentioned ${titles.map(t => `“${t}”`).join(', ')} in chat`, body);
    else await tellOwner(c, p, 'sent you a message', body, true);
    return { ok: true };
  } catch (e) { return { ok: false, error: msg(e) }; }
}

export async function answerRequest(token: string, fd: FormData) {
  try {
    const id = String(fd.get('request_id') || ''), body = String(fd.get('body') || '').trim().slice(0, 5000);
    const { p, c, r } = await ownRequest(token, id);
    if (!body && !r.attachments.length) return { ok: false, error: 'Add a note or upload a file.' };
    const { data: full } = await db().from('requests').select('response').eq('id', id).single();
    const response = [full?.response, body].filter(Boolean).join('\n\n') || null;
    await db().from('requests').update({ status: 'submitted', response, submitted_at: new Date().toISOString() }).eq('id', id);
    await log(p.id, 'client', 'delivered', r.title);
    await done(token, p.id);
    await tellOwner(c, p, `sent “${r.title}”`, body + (r.attachments.length ? `

${r.attachments.length} file${r.attachments.length > 1 ? 's' : ''} attached` : ''));
    return { ok: true };
  } catch (e) { return { ok: false, error: msg(e) }; }
}

/** called when the portal opens: last-seen time for the studio, plus an "opened" log entry at most every 30 min */
export async function recordVisit(token: string) {
  const { data: p } = await db().from('projects').select('id,client_last_seen,token_active,support_until').eq('token', token).maybeSingle();
  if (!p || !linkOpen(p)) return;
  const fresh = !p.client_last_seen || Date.now() - new Date(p.client_last_seen).getTime() > 30 * 60000;
  await db().from('projects').update({ client_last_seen: new Date().toISOString() }).eq('id', p.id);
  if (fresh) { await log(p.id, 'client', 'opened'); await ping(p.id); }
}

export async function markChatSeen(token: string) {
  const { data: p } = await db().from('projects').select('id,token_active,support_until').eq('token', token).maybeSingle();
  if (!p || !linkOpen(p)) return;
  const { count } = await db().from('messages').update({ seen: true }, { count: 'exact' }).eq('project_id', p.id).eq('author', 'admin').eq('seen', false);
  if (count) await ping(p.id);
}

/* ── brief ── */

function cleanBrief(raw: unknown): BriefData {
  const out: BriefData = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const k of BRIEF_KEYS) {
    const v = (raw as Record<string, unknown>)[k];
    if (typeof v === 'string') out[k] = v.slice(0, 3000);
    else if (Array.isArray(v)) out[k] = v.filter((x): x is string => typeof x === 'string').slice(0, 40).map(x => x.slice(0, 600));
  }
  return out;
}

/** autosave (submit=false) or final submit */
export async function saveBrief(token: string, raw: BriefData, submit: boolean) {
  try {
    const { p, c } = await project(token);
    const prev = (p.brief as BriefData) || {};
    const brief = cleanBrief(raw);
    brief.files = Array.isArray(prev.files) ? prev.files : []; // files are only changed by the upload actions
    const status = submit ? 'submitted' : (p.brief_status === 'submitted' ? 'submitted' : 'draft');
    await db().from('projects').update({ brief, brief_status: status, ...(submit ? { brief_at: new Date().toISOString() } : {}) }).eq('id', p.id);
    if (submit) {
      await log(p.id, 'client', 'brief');
      await ping(p.id);
      await tellOwner(c, p, 'filled in the project brief', String(brief.about || ''));
    }
    return { ok: true };
  } catch (e) { return { ok: false, error: msg(e) }; }
}

export async function briefFiles(token: string, fd: FormData) {
  try {
    const { p } = await project(token);
    const prev = ((p.brief as BriefData) || {}) as BriefData;
    const have = Array.isArray(prev.files) ? prev.files : [];
    const remove = String(fd.get('remove') || '');
    let next = have.filter(f => f !== remove);
    if (remove && have.includes(remove)) await db().storage.from('portal').remove([remove]);
    const added = await uploadImages(p.id, files(fd).slice(0, 10));
    next = [...next, ...added].slice(0, 20);
    await db().from('projects').update({ brief: { ...prev, files: next } }).eq('id', p.id);
    const { data } = await db().storage.from('portal').createSignedUrls(next.length ? next : ['_'], 3600);
    return { ok: true, files: next.map(path => ({ path, url: data?.find(d => d.path === path)?.signedUrl || '' })) };
  } catch (e) { return { ok: false, error: msg(e), files: [] }; }
}

export async function briefCall(token: string) {
  try {
    const { p, c } = await project(token);
    await db().from('projects').update({ brief_status: 'call', brief_at: new Date().toISOString() }).eq('id', p.id);
    await log(p.id, 'client', 'call');
    await ping(p.id);
    await tellOwner(c, p, 'wants to discuss the brief in person', c.phone ? `Call them: ${c.phone}` : '');
    return { ok: true };
  } catch (e) { return { ok: false, error: msg(e) }; }
}

/** client's bell: mark everything Dattu did as read */
export async function readClientNotifs(token: string) {
  const { data: p } = await db().from('projects').select('id,token_active,support_until').eq('token', token).maybeSingle();
  if (!p || !linkOpen(p)) return;
  await db().from('activity').update({ seen: true }).eq('project_id', p.id).eq('actor', 'admin').eq('seen', false);
}

/* ── files for "Needed from you": straight from the browser to storage ── */

async function ownRequest(token: string, requestId: string) {
  const { p, c } = await project(token);
  const { data: r } = await db().from('requests').select('id,title,status,attachments').eq('id', requestId).eq('project_id', p.id).maybeSingle();
  if (!r) throw new Error('Request not found.');
  return { p, c, r };
}

export async function requestTargets(token: string, requestId: string, list: { name: string; size: number }[]) {
  try {
    const { p, r } = await ownRequest(token, requestId);
    if (r.status === 'done') return { ok: false, error: 'This request is already closed.', targets: [] };
    const targets: { path: string; token: string }[] = [];
    for (const f of list.slice(0, 30)) {
      if (BLOCKED.test(f.name)) return { ok: false, error: `${f.name}: this file type isn’t allowed.`, targets: [] };
      if (f.size > MAX_FILE) return { ok: false, error: `${f.name} is over 50 MB. Share a Drive link instead.`, targets: [] };
      const path = `${p.id}/r/${crypto.randomUUID()}/${safeName(f.name)}`;
      const { data, error } = await db().storage.from('portal').createSignedUploadUrl(path);
      if (error) return { ok: false, error: error.message, targets: [] };
      targets.push({ path, token: data.token });
    }
    return { ok: true, targets };
  } catch (e) { return { ok: false, error: msg(e), targets: [] }; }
}

export async function attachRequestFiles(token: string, requestId: string, paths: string[]) {
  const { p, r } = await ownRequest(token, requestId);
  const ok = paths.filter(x => x.startsWith(`${p.id}/r/`));
  await db().from('requests').update({ attachments: [...r.attachments, ...ok].slice(0, 60) }).eq('id', requestId);
  await done(token, p.id);
}

export async function removeRequestFile(token: string, requestId: string, path: string) {
  const { p, r } = await ownRequest(token, requestId);
  if (r.status === 'done' || !r.attachments.includes(path)) return;
  await db().from('requests').update({ attachments: r.attachments.filter((a: string) => a !== path) }).eq('id', requestId);
  await db().storage.from('portal').remove([path]);
  await done(token, p.id);
}

/** client taps "I've paid": you're notified to check and confirm */
export async function claimPaid(token: string) {
  const { p, c } = await project(token);
  if (p.status !== 'completed' || p.pay_claimed_at) return;
  await db().from('projects').update({ pay_claimed_at: new Date().toISOString() }).eq('id', p.id);
  await log(p.id, 'client', 'paying', p.name);
  await tellOwner(c, p, 'says the balance is paid', 'Check your account, then press “Mark balance received” in the studio.');
  await ping(p.id);
  revalidatePath(`/p/${token}`);
}
