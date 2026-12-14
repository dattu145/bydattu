'use server';
import { after } from 'next/server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/supabase/server';
import { db } from '@/lib/supabase/admin';
import { ping, type Client } from '@/lib/portal';
import { sendMail, siteUrl } from '@/lib/brevo';
import { noticeEmail } from '@/lib/contactEmails';
import { KINDS, TYPES, monthLabel, type EntryStatus, type EntryType, type Kind, type Unit, type Upload } from '@/lib/brands';
import { all, attempt, deleteMessage, history, isId, logSpace, must, newToken, ownPaths, postMessage, removeFiles, seeMessages, uploadTargets, type NewMessage, type Space } from '@/lib/spaces';

const str = (v: unknown, max = 200) => String(v ?? '').trim().slice(0, max);
const s = (fd: FormData, k: string) => str(fd.get(k));
/** web links only: anything else (javascript:, data:) is refused */
const webUrl = (v: unknown) => {
  const t = str(v, 1000);
  if (!t) return null;
  const u = /^https?:\/\//i.test(t) ? t : `https://${t}`;
  if (/^(javascript|data|vbscript|file):/i.test(t) || !URL.canParse(u)) throw new Error(`“${t}” isn’t a valid web address.`);
  return u;
};
const changed = async (spaceId: string) => { revalidatePath(`/studio/brands/${spaceId}`); await ping(spaceId); };

async function spaceAndClient(id: string) {
  if (!isId(id)) throw new Error('Workspace not found.');
  const space = must(await db().from('spaces').select('*').eq('id', id).single<Space>());
  return { space, client: must(await db().from('clients').select('*').eq('id', space.client_id).single<Client>()) };
}
/* every id coming from the browser is checked against its workspace */
async function brandIn(spaceId: string, id: string) {
  const b = isId(id) && must(await db().from('brands').select('id,name,logo').eq('id', id).eq('space_id', spaceId))[0];
  if (!b) throw new Error('Brand not found.');
  return b as { id: string; name: string; logo: string | null };
}
async function serviceIn(spaceId: string, id: string) {
  const r = isId(id) && must(await db().from('brand_services').select('id,name,active,brands!inner(name,archived,space_id)').eq('id', id).eq('brands.space_id', spaceId)
    .returns<{ id: string; name: string; active: boolean; brands: { name: string; archived: boolean } }[]>())[0];
  if (!r) throw new Error('Service not found.');
  return { id: r.id, label: `${r.brands.name} · ${r.name}`, visible: r.active && !r.brands.archived };
}

/** one mail about new work or a message. `quiet` skips it while the client is around or was just mailed */
async function mailClient(spaceId: string, o: { eyebrow: string; title: string; text: string; open: string; cta: string }, quiet: boolean) {
  const { space, client } = await spaceAndClient(spaceId);
  const old = (t: string | null, min: number) => !t || Date.now() - new Date(t).getTime() > min * 60000;
  if (!client.email || !space.token_active || (quiet && !(old(space.client_last_seen, 15) && old(space.last_client_mail_at, 60)))) return;
  try {
    await sendMail({ email: client.email, name: client.name }, `${o.eyebrow} · ${space.title}`,
      noticeEmail({ ...o, sub: space.title, link: `${siteUrl()}/b/${space.token}?open=${encodeURIComponent(o.open)}`, footer: 'This link is private to you. Please don&rsquo;t forward it.' }));
    await db().from('spaces').update({ last_client_mail_at: new Date().toISOString() }).eq('id', spaceId);
  } catch (e) { console.error('[brands] client mail', e); }
}

/* ── workspaces ── */

export async function createSpace(_: unknown, fd: FormData) {
  await requireAdmin();
  const r = await attempt(async () => {
    let clientId = s(fd, 'client_id'), name = s(fd, 'name');
    if (isId(clientId)) name = must(await db().from('clients').select('name').eq('id', clientId).single()).name;
    else {
      if (!name) throw new Error('Choose a client or enter a name.');
      clientId = must(await db().from('clients').insert({ name, email: s(fd, 'email') || null, phone: s(fd, 'phone') || null }).select('id').single()).id;
    }
    return { id: must(await db().from('spaces').insert({ client_id: clientId, title: s(fd, 'title') || name, token: newToken() }).select('id').single()).id as string };
  });
  if (!r.ok) return r;
  redirect(`/studio/brands/${r.id}`);
}

export async function updateSpace(spaceId: string, v: { title: string; name: string; email: string; phone: string }) {
  await requireAdmin();
  return attempt(async () => {
    if (!str(v.title) || !str(v.name)) throw new Error('A title and client name are needed.');
    const { client } = await spaceAndClient(spaceId);
    must(await db().from('spaces').update({ title: str(v.title) }).eq('id', spaceId).select('id'));
    must(await db().from('clients').update({ name: str(v.name), email: str(v.email) || null, phone: str(v.phone) || null }).eq('id', client.id).select('id'));
    await changed(spaceId);
  });
}

export async function setSpaceLink(spaceId: string, what: 'on' | 'off' | 'new') {
  await requireAdmin();
  return attempt(async () => {
    await spaceAndClient(spaceId);
    must(await db().from('spaces').update(what === 'new' ? { token: newToken(), token_active: true } : { token_active: what === 'on' }).eq('id', spaceId).select('id'));
    await changed(spaceId);
  });
}

/** every stored file under a set of services */
const mediaOf = async (serviceIds: string[]) =>
  serviceIds.length ? (await all<{ media: string[] }>((a, b) => db().from('brand_entries').select('media').in('service_id', serviceIds).order('id').range(a, b))).flatMap(e => e.media) : [];
const servicesOf = async (brandIds: string[]) =>
  brandIds.length ? must(await db().from('brand_services').select('id').in('brand_id', brandIds)).map(x => x.id as string) : [];

export async function deleteSpace(spaceId: string) {
  await requireAdmin();
  const r = await attempt(async () => {
    await spaceAndClient(spaceId);
    const brands = must(await db().from('brands').select('id,logo').eq('space_id', spaceId));
    const chat = await all<{ attachments: string[] }>((a, b) => db().from('space_messages').select('attachments').eq('space_id', spaceId).neq('attachments', '{}').order('id').range(a, b));
    const files = [...await mediaOf(await servicesOf(brands.map(b => b.id))), ...brands.map(b => b.logo).filter(Boolean), ...chat.flatMap(m => m.attachments)];
    must(await db().from('spaces').delete().eq('id', spaceId).select('id'));
    await removeFiles(files);
  });
  if (!r.ok) return r;
  redirect('/studio/brands');
}

/* ── brands ── */

async function insertService(brandId: string, kind: Kind, customName: string, sort: number) {
  const preset = kind === 'custom' ? null : KINDS[kind];
  const name = preset?.name || str(customName, 40);
  if (!name) throw new Error('Give the service a name.');
  const same = must(await db().from('brand_services').select('id,name').eq('brand_id', brandId)).find(x => x.name.toLowerCase() === name.toLowerCase());
  // adding something that was removed brings it back with its history
  if (same) { must(await db().from('brand_services').update({ active: true }).eq('id', same.id).select('id')); return; }
  const id = must(await db().from('brand_services').insert({ brand_id: brandId, kind, name, sort }).select('id').single()).id;
  if (preset?.metrics.length) must(await db().from('brand_metrics').insert(preset.metrics.map((m, i) => ({ service_id: id, ...m, sort: i }))).select('id'));
}

export type BrandInput = { id?: string; name: string; about: string; website: string; logo?: string | null; kinds?: Exclude<Kind, 'custom'>[] };
export async function saveBrand(spaceId: string, v: BrandInput) {
  await requireAdmin();
  return attempt(async () => {
    await spaceAndClient(spaceId);
    const row: Record<string, unknown> = { name: str(v.name, 80), about: str(v.about, 500) || null, website: webUrl(v.website) };
    if (!row.name) throw new Error('Give the brand a name.');
    if (v.logo !== undefined) row.logo = v.logo ? ownPaths(spaceId, 'work', [v.logo])[0] || null : null;
    let id = v.id;
    if (id) {
      const old = await brandIn(spaceId, id);
      must(await db().from('brands').update(row).eq('id', id).select('id'));
      if (old.logo && v.logo !== undefined && old.logo !== row.logo) await removeFiles([old.logo]);
    } else {
      // first free colour; brands beyond the palette share the neutral one
      const used = must(await db().from('brands').select('slot').eq('space_id', spaceId)).map(b => b.slot as number);
      let slot = 0;
      while (used.includes(slot)) slot++;
      id = must(await db().from('brands').insert({ ...row, space_id: spaceId, slot }).select('id').single()).id as string;
      for (const [i, k] of (v.kinds || []).filter(k => Object.hasOwn(KINDS, k)).entries()) await insertService(id, k, '', i);
    }
    await changed(spaceId);
    return { id };
  });
}

export async function archiveBrand(spaceId: string, id: string, archived: boolean) {
  await requireAdmin();
  return attempt(async () => {
    await brandIn(spaceId, id);
    must(await db().from('brands').update({ archived }).eq('id', id).select('id'));
    await changed(spaceId);
  });
}

export async function deleteBrand(spaceId: string, id: string) {
  await requireAdmin();
  return attempt(async () => {
    const b = await brandIn(spaceId, id);
    const files = [...await mediaOf(await servicesOf([id])), ...(b.logo ? [b.logo] : [])];
    must(await db().from('brands').delete().eq('id', id).select('id'));
    await removeFiles(files);
    await changed(spaceId);
  });
}

/* ── services under a brand ── */

export async function addService(spaceId: string, brandId: string, kind: Kind, name: string) {
  await requireAdmin();
  return attempt(async () => {
    await brandIn(spaceId, brandId);
    if (kind !== 'custom' && !Object.hasOwn(KINDS, kind)) throw new Error('Unknown service.');
    const { count } = await db().from('brand_services').select('id', { count: 'exact', head: true }).eq('brand_id', brandId);
    await insertService(brandId, kind, name, count || 0);
    await changed(spaceId);
  });
}

export async function setService(spaceId: string, id: string, active: boolean) {
  await requireAdmin();
  return attempt(async () => {
    await serviceIn(spaceId, id);
    must(await db().from('brand_services').update({ active }).eq('id', id).select('id'));
    await changed(spaceId);
  });
}

export async function deleteService(spaceId: string, id: string) {
  await requireAdmin();
  return attempt(async () => {
    await serviceIn(spaceId, id);
    const files = await mediaOf([id]);
    must(await db().from('brand_services').delete().eq('id', id).select('id'));
    await removeFiles(files);
    await changed(spaceId);
  });
}

/* ── work: posts, designs, reports, reviews, pages ── */

export type EntryInput = { id?: string; serviceId: string; type: EntryType; title: string; body: string; link: string; platform: string; rating: number | null; add: string[]; drop: string[]; status: EntryStatus; date: string; email: boolean };
export async function saveEntry(spaceId: string, v: EntryInput) {
  await requireAdmin();
  return attempt(async () => {
    const svc = await serviceIn(spaceId, v.serviceId);
    const title = str(v.title);
    if (!title) throw new Error('Give it a title.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date)) throw new Error('Choose a date.');
    const row = {
      service_id: svc.id, type: v.type, title, body: str(v.body, 5000) || null, link: webUrl(v.link), platform: str(v.platform, 60) || null,
      rating: v.type === 'review' && v.rating ? Math.min(5, Math.max(1, Math.round(v.rating))) : null,
      media: ownPaths(spaceId, 'work', v.add), status: v.status, entry_date: v.date,
    };
    let id = v.id, before: EntryStatus | null = null;
    if (id) {
      const old = isId(id) && must(await db().from('brand_entries').select('status,media').eq('id', id).eq('service_id', svc.id))[0];
      if (!old) throw new Error('This item no longer exists.');
      before = old.status;
      // only files explicitly removed go; anything the editor couldn't show stays
      row.media = [...(old.media as string[]).filter(m => !v.drop.includes(m)), ...row.media];
      must(await db().from('brand_entries').update(row).eq('id', id).select('id'));
      await removeFiles((old.media as string[]).filter(m => !row.media.includes(m)));
    } else id = must(await db().from('brand_entries').insert(row).select('id').single()).id as string;

    // tell the client when it first becomes visible, or when it is (back) up for approval
    const visible = svc.visible && v.status !== 'draft';
    if (visible && (before === null || before === 'draft' || (v.status === 'review' && before !== 'review')))
      await logSpace(spaceId, 'admin', v.status === 'review' ? 'review' : 'shared', `${title} (${svc.label})`, `entry:${id}`);
    if (v.email && visible) after(() => mailClient(spaceId, {
      eyebrow: v.status === 'review' ? 'Ready for your review' : `New ${(TYPES[v.type] || 'update').toLowerCase()}`, title,
      text: [svc.label, row.body].filter(Boolean).join('\n\n'), open: `entry:${id}`, cta: 'Open it ↗',
    }, false));
    await changed(spaceId);
  });
}

export async function deleteEntry(spaceId: string, serviceId: string, id: string) {
  await requireAdmin();
  return attempt(async () => {
    await serviceIn(spaceId, serviceId);
    const row = isId(id) && must(await db().from('brand_entries').delete().eq('id', id).eq('service_id', serviceId).select('media'))[0];
    if (!row) throw new Error('This item no longer exists.');
    await removeFiles(row.media);
    await db().from('space_activity').delete().eq('space_id', spaceId).eq('target', `entry:${id}`);
    await changed(spaceId);
  });
}

/* ── numbers behind the charts ── */

export async function addMetric(spaceId: string, serviceId: string, name: string, unit: Unit) {
  await requireAdmin();
  return attempt(async () => {
    await serviceIn(spaceId, serviceId);
    const title = str(name, 40);
    if (!title) throw new Error('Give the number a name.');
    const rows = must(await db().from('brand_metrics').select('name').eq('service_id', serviceId));
    if (rows.some(r => r.name.toLowerCase() === title.toLowerCase())) throw new Error('That number is already tracked here.');
    must(await db().from('brand_metrics').insert({ service_id: serviceId, name: title, unit, sort: rows.length }).select('id'));
    await changed(spaceId);
  });
}

export async function deleteMetric(spaceId: string, serviceId: string, id: string) {
  await requireAdmin();
  return attempt(async () => {
    await serviceIn(spaceId, serviceId);
    must(await db().from('brand_metrics').delete().eq('id', id).eq('service_id', serviceId).select('id'));
    await changed(spaceId);
  });
}

/** one month of numbers for a service; an empty box clears that month */
export async function saveNumbers(spaceId: string, serviceId: string, month: string, values: Record<string, string>) {
  await requireAdmin();
  return attempt(async () => {
    const svc = await serviceIn(spaceId, serviceId);
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error('Choose a month.');
    const own = must(await db().from('brand_metrics').select('id,name').eq('service_id', serviceId));
    const set: { metric_id: string; month: string; value: number }[] = [], clear: string[] = [];
    for (const m of own) {
      if (!(m.id in values)) continue;
      const raw = str(values[m.id]).replace(/[,\s₹%]/g, '');
      if (!raw) { clear.push(m.id); continue; }
      const value = Number(raw);
      if (!Number.isFinite(value)) throw new Error(`${m.name}: “${values[m.id]}” isn’t a number.`);
      set.push({ metric_id: m.id, month: `${month}-01`, value });
    }
    if (set.length) must(await db().from('brand_points').upsert(set).select('metric_id'));
    if (clear.length) must(await db().from('brand_points').delete().in('metric_id', clear).eq('month', `${month}-01`).select('metric_id'));
    if (set.length && svc.visible) {
      const target = `service:${serviceId}`, detail = `${svc.label}, ${monthLabel(month, true)}`;
      // correcting the same month again shouldn't notify twice
      const told = must(await db().from('space_activity').select('id').eq('space_id', spaceId).eq('kind', 'numbers').eq('target', target).eq('detail', detail).limit(1));
      if (!told.length) await logSpace(spaceId, 'admin', 'numbers', detail, target);
    }
    await changed(spaceId);
  });
}

export async function workTargets(spaceId: string, files: Upload[]) {
  await requireAdmin();
  return attempt(() => uploadTargets(spaceId, 'work', files));
}

/* ── chat, your side ── */

export async function sendToSpace(spaceId: string, m: NewMessage) {
  await requireAdmin();
  return attempt(async () => {
    await spaceAndClient(spaceId);
    const text = await postMessage(spaceId, 'admin', m);
    after(() => mailClient(spaceId, { eyebrow: 'New message', title: 'You have a new message from Dattu.', text, open: 'chat', cta: 'Reply ↗' }, true));
    revalidatePath(`/studio/brands/${spaceId}`);
  });
}
export async function chatTargets(spaceId: string, files: Upload[]) {
  await requireAdmin();
  return attempt(() => uploadTargets(spaceId, 'admin', files));
}
export async function chatHistory(spaceId: string, q: { before?: string; search?: string }) {
  await requireAdmin();
  return attempt(() => history(spaceId, 'admin', q));
}
export async function chatRemove(spaceId: string, id: string) {
  await requireAdmin();
  return attempt(async () => { await deleteMessage(spaceId, 'admin', id); revalidatePath(`/studio/brands/${spaceId}`); });
}
export async function chatSeen(spaceId: string) {
  await requireAdmin();
  return attempt(async () => { await seeMessages(spaceId, 'admin'); revalidatePath(`/studio/brands/${spaceId}`); });
}
