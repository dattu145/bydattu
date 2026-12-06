'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin, authClient } from '@/lib/supabase/server';
import { db } from '@/lib/supabase/admin';
import { uploadImages, files, money, type Project, type Client } from '@/lib/portal';
import { sendMail, siteUrl } from '@/lib/brevo';
import { reviewEmail, completionEmail } from '@/lib/contactEmails';

const s = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
const n = (fd: FormData, k: string) => Math.max(0, Number(s(fd, k).replace(/[^\d.]/g, '')) || 0);
const url = (v: string) => (!v ? null : /^https?:\/\//i.test(v) ? v : `https://${v}`);
const back = (id: string) => revalidatePath(`/studio/project/${id}`);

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
  await db().from('projects').update({
    name: s(fd, 'name'), live_url: url(s(fd, 'live_url')), total_amount: n(fd, 'total'), advance_paid: n(fd, 'advance'), payment_note: s(fd, 'payment_note') || null,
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

export async function completeProject(id: string) {
  await requireAdmin();
  const { p, c } = await projectWithClient(id);
  await db().from('projects').update({ status: 'completed', completed_at: new Date().toISOString() }).eq('id', id);
  const balance = Number(p.total_amount) - Number(p.advance_paid);
  if (c.email) {
    await sendMail({ email: c.email, name: c.name }, `${p.name} is complete · bydattu.`,
      completionEmail(c.name, p.name, money(balance, p.currency), p.payment_note || '', `${siteUrl()}/p/${p.token}`, p.live_url));
  }
  back(id);
}

export async function markPaid(id: string) {
  await requireAdmin();
  const { p } = await projectWithClient(id);
  await db().from('projects').update({ status: 'paid', paid_at: new Date().toISOString(), advance_paid: p.total_amount }).eq('id', id);
  back(id);
}

export async function reopenProject(id: string) {
  await requireAdmin();
  await db().from('projects').update({ status: 'active', completed_at: null, paid_at: null }).eq('id', id);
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
  if (title) await db().from('updates').insert({ project_id: s(fd, 'project_id'), title, body: s(fd, 'body') || null });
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
  const [img] = await uploadImages(projectId, files(fd, 'image'));
  const row: Record<string, unknown> = {
    title: s(fd, 'title'), kind: s(fd, 'kind') || 'page', description: s(fd, 'description') || null, preview_url: url(s(fd, 'preview_url')),
  };
  if (s(fd, 'status')) row.status = s(fd, 'status');
  if (img) row.image_path = img;
  if (!row.title) return;
  if (id) await db().from('items').update(row).eq('id', id);
  else {
    const { count } = await db().from('items').select('id', { count: 'exact', head: true }).eq('project_id', projectId);
    await db().from('items').insert({ ...row, project_id: projectId, sort: count || 0 });
  }
  back(projectId);
}

export async function deleteItem(id: string, projectId: string) {
  await requireAdmin();
  await db().from('items').delete().eq('id', id);
  back(projectId);
}

export async function submitForReview(id: string, projectId: string) {
  await requireAdmin();
  await db().from('items').update({ status: 'review', submitted_at: new Date().toISOString(), client_notified_at: null, decided_at: null }).eq('id', id);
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
  back(projectId);
}

/* ── conversation ── */

export async function adminComment(fd: FormData) {
  await requireAdmin();
  const projectId = s(fd, 'project_id'), body = s(fd, 'body');
  const att = await uploadImages(projectId, files(fd));
  if (!body && !att.length) return;
  await db().from('comments').insert({ item_id: s(fd, 'item_id'), author: 'admin', body, attachments: att, seen: false });
  back(projectId);
}

export async function markSeen(projectId: string) {
  await requireAdmin();
  const { data: items } = await db().from('items').select('id').eq('project_id', projectId);
  if (items?.length) await db().from('comments').update({ seen: true }).eq('author', 'client').eq('seen', false).in('item_id', items.map(i => i.id));
}
