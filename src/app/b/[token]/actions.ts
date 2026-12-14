'use server';
import { after } from 'next/server';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/supabase/admin';
import { ping, type Client } from '@/lib/portal';
import { sendMail, ownerEmail, siteUrl } from '@/lib/brevo';
import { activityEmail } from '@/lib/contactEmails';
import { attempt, deleteMessage, history, isId, loadSpace, logSpace, must, postMessage, seeMessages, uploadTargets, type NewMessage, type Space } from '@/lib/spaces';
import type { Upload } from '@/lib/brands';

/** the token is the client's key: every action re-checks it */
async function open(token: string) {
  const d = /^[a-f0-9]{48}$/.test(token) ? await loadSpace({ token }) : null;
  if (!d || !d.space.token_active) throw new Error('This link is no longer active.');
  return d;
}

/** owner mail; `throttle` skips it if one went out in the last 10 minutes (chat bursts) */
async function tellOwner(space: Space, client: Client, what: string, detail: string, target: string, throttle = false) {
  if (throttle && space.last_owner_mail_at && Date.now() - new Date(space.last_owner_mail_at).getTime() < 10 * 60000) return;
  try {
    await sendMail({ email: ownerEmail(), name: 'bydattu.' }, `${client.name} ${what} · ${space.title}`,
      activityEmail(client.name, space.title, what, detail, `${siteUrl()}/studio/brands/${space.id}?open=${encodeURIComponent(target)}`),
      client.email ? { email: client.email, name: client.name } : undefined);
    await db().from('spaces').update({ last_owner_mail_at: new Date().toISOString() }).eq('id', space.id);
  } catch (e) { console.error('[brands] owner mail', e); }
}

export async function clientSend(token: string, m: NewMessage) {
  return attempt(async () => {
    const { space, client } = await open(token);
    const text = await postMessage(space.id, 'client', m);
    after(() => tellOwner(space, client, 'sent you a message', text, 'chat', true));
    revalidatePath(`/b/${token}`);
  });
}

/** approve, or ask for changes: a note goes into the chat, pointing at the work */
export async function clientDecide(token: string, entryId: string, approve: boolean, note: string) {
  return attempt(async () => {
    const { space, client } = await open(token);
    const text = String(note || '').trim();
    if (!approve && !text) throw new Error('Tell me what should change.');
    const e = isId(entryId) && must(await db().from('brand_entries').select('id,title,brand_services!inner(active,brands!inner(space_id,archived))')
      .eq('id', entryId).eq('status', 'review').eq('brand_services.active', true)
      .eq('brand_services.brands.space_id', space.id).eq('brand_services.brands.archived', false))[0];
    if (!e) throw new Error('This is no longer waiting for approval.');
    // the status check makes a double tap harmless
    const done = must(await db().from('brand_entries').update({ status: approve ? 'approved' : 'changes' }).eq('id', entryId).eq('status', 'review').select('id'));
    if (!done.length) return;
    await logSpace(space.id, 'client', approve ? 'approved' : 'changes', e.title, `entry:${entryId}`);
    if (text) await postMessage(space.id, 'client', { body: text, files: [], refs: [`entry:${entryId}`], replyTo: null });
    else await ping(space.id);
    after(() => tellOwner(space, client, `${approve ? 'approved' : 'asked for changes on'} “${e.title}”`, text, `entry:${entryId}`));
    revalidatePath(`/b/${token}`);
  });
}

export async function clientTargets(token: string, files: Upload[]) {
  return attempt(async () => uploadTargets((await open(token)).space.id, 'client', files));
}
export async function clientHistory(token: string, q: { before?: string; search?: string }) {
  return attempt(async () => history((await open(token)).space.id, 'client', q));
}
export async function clientRemove(token: string, id: string) {
  return attempt(async () => { await deleteMessage((await open(token)).space.id, 'client', id); revalidatePath(`/b/${token}`); });
}
export async function clientSeen(token: string) {
  return attempt(async () => { await seeMessages((await open(token)).space.id, 'client'); revalidatePath(`/b/${token}`); });
}

export async function clientVisit(token: string) {
  return attempt(async () => {
    const { space } = await open(token);
    await db().from('spaces').update({ client_last_seen: new Date().toISOString() }).eq('id', space.id);
  });
}
export async function clientReadNotifs(token: string) {
  return attempt(async () => {
    const { space } = await open(token);
    await db().from('space_activity').update({ seen: true }).eq('space_id', space.id).eq('actor', 'admin').eq('seen', false);
  });
}
