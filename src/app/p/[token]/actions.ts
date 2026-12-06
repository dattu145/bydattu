'use server';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/supabase/admin';
import { uploadImages, files, type Project, type Client } from '@/lib/portal';
import { sendMail, ownerEmail, siteUrl } from '@/lib/brevo';
import { activityEmail } from '@/lib/contactEmails';

/** the token is the client's key: every action re-checks it and that the item belongs to that project */
async function guard(token: string, itemId: string) {
  const { data: p } = await db().from('projects').select('*').eq('token', token).eq('token_active', true).maybeSingle<Project>();
  if (!p) throw new Error('This link is no longer active.');
  const { data: item } = await db().from('items').select('id,title,project_id,status').eq('id', itemId).eq('project_id', p.id).maybeSingle();
  if (!item) throw new Error('Item not found.');
  const { data: c } = await db().from('clients').select('*').eq('id', p.client_id).single<Client>();
  return { p, c: c!, item };
}

async function tellOwner(c: Client, p: Project, what: string, detail: string) {
  try {
    await sendMail({ email: ownerEmail(), name: 'bydattu.' }, `${c.name} ${what} · ${p.name}`,
      activityEmail(c.name, p.name, what, detail, `${siteUrl()}/studio/project/${p.id}`), c.email ? { email: c.email, name: c.name } : undefined);
  } catch (e) { console.error('[portal] owner mail', e); }
}

export async function approveItem(token: string, itemId: string) {
  const { p, c, item } = await guard(token, itemId);
  await db().from('items').update({ status: 'approved', decided_at: new Date().toISOString() }).eq('id', itemId);
  await tellOwner(c, p, `approved “${item.title}”`, '');
  revalidatePath(`/p/${token}`);
}

/** comment; with `changes` set it also moves the item back to "changes requested" */
export async function clientComment(token: string, fd: FormData) {
  const itemId = String(fd.get('item_id') || ''), body = String(fd.get('body') || '').trim().slice(0, 5000);
  const changes = fd.get('changes') === '1';
  const { p, c, item } = await guard(token, itemId);
  const att = await uploadImages(p.id, files(fd).slice(0, 6));
  if (!body && !att.length) return { ok: false, error: 'Write a comment or attach an image.' };
  await db().from('comments').insert({ item_id: itemId, author: 'client', body, attachments: att });
  if (changes) await db().from('items').update({ status: 'changes', decided_at: new Date().toISOString() }).eq('id', itemId);
  await tellOwner(c, p, changes ? `asked for changes on “${item.title}”` : `commented on “${item.title}”`, body + (att.length ? `\n\n+ ${att.length} image${att.length > 1 ? 's' : ''}` : ''));
  revalidatePath(`/p/${token}`);
  return { ok: true };
}
