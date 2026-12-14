import 'server-only';
import { db } from '@/lib/supabase/admin';
import { signAll, ping, type Client } from '@/lib/portal';
import { BLOCKED, MAX_FILE, fileName, safeName } from '@/lib/files';
import { SITE } from '@/content/site';
import { colorOf, type Entry, type EntryStatus, type EntryType, type F, type HubData, type Kind, type Msg, type Res, type Unit, type Upload } from '@/lib/brands';

export type Space = { id: string; client_id: string; title: string; token: string; token_active: boolean; client_last_seen: string | null; last_client_mail_at: string | null; last_owner_mail_at: string | null; created_at: string };
export type Side = 'admin' | 'client';
type BrandRow = { id: string; space_id: string; name: string; about: string | null; website: string | null; logo: string | null; slot: number; archived: boolean };
type ServiceRow = { id: string; brand_id: string; kind: Kind; name: string; active: boolean };
type EntryRow = { id: string; service_id: string; type: EntryType; title: string; body: string | null; link: string | null; platform: string | null; rating: number | null; media: string[]; status: EntryStatus; entry_date: string };
type MetricRow = { id: string; service_id: string; name: string; unit: Unit };
type MsgRow = { id: string; author: Side; body: string; attachments: string[]; refs: string[]; reply_to: string | null; seen: boolean; deleted: boolean; created_at: string };

export const isId = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v);
export const newToken = () => Buffer.from(crypto.getRandomValues(new Uint8Array(24))).toString('hex');
/** the tables don't exist until supabase/brand-workspaces.sql has been run */
export const notSetUp = (e: { code?: string } | null) => e?.code === 'PGRST205' || e?.code === '42P01';

/** unwrap a Supabase result, or throw its error */
export function must<T>(r: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (r.error) throw new Error(r.error.message);
  return r.data as NonNullable<T>;
}
/** run an action and hand the interface a readable error instead of a crash */
export async function attempt<T extends object = object>(fn: () => Promise<T | void>): Promise<Res<T>> {
  try { return { ok: true, ...((await fn()) || {}) } as Res<T>; }
  catch (e) { console.error('[brands]', e); return { ok: false, error: (e as Error).message || 'Something went wrong.' }; }
}

const ist = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', ...o });
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
const dayOf = (iso: string) => ist(iso, { day: 'numeric', month: 'short', year: 'numeric' });

/** Supabase returns at most 1000 rows per request, so read page by page */
export async function all<T>(q: (from: number, to: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>) {
  const out: T[] = [];
  for (let i = 0; ; i += 1000) {
    const page = must(await q(i, i + 999)) as T[];
    out.push(...page);
    if (page.length < 1000) return out;
  }
}

async function sign(paths: string[]) {
  const v: Record<string, string> = {};
  for (let i = 0; i < paths.length; i += 500) Object.assign(v, await signAll(paths.slice(i, i + 500)));
  // the same signed link downloads when it carries a file name, so there is no second request per file
  return (p: string): F | null => (v[p] ? { path: p, url: v[p], dl: `${v[p]}&download=${encodeURIComponent(fileName(p))}` } : null);
}
const list = (paths: string[], f: (p: string) => F | null) => paths.map(f).filter((x): x is F => !!x);

export async function logSpace(spaceId: string, actor: Side, kind: string, detail: string, target: string) {
  const { error } = await db().from('space_activity').insert({ space_id: spaceId, actor, kind, detail, target });
  if (error) console.error('[brands] activity', error);
}

/* ── loading ── */

export async function loadSpace(where: { id: string } | { token: string }) {
  const q = db().from('spaces').select('*');
  const { data: space } = await ('id' in where ? q.eq('id', where.id) : q.eq('token', where.token)).maybeSingle<Space>();
  if (!space) return null;
  return { space, client: must(await db().from('clients').select('*').eq('id', space.client_id).single<Client>()) };
}

export async function loadHub(space: Space, client: Client, side: Side): Promise<HubData> {
  const admin = side === 'admin';
  let brandQ = db().from('brands').select('*').eq('space_id', space.id);
  if (!admin) brandQ = brandQ.eq('archived', false);
  const brands = must(await brandQ.order('created_at').returns<BrandRow[]>());
  let svcQ = db().from('brand_services').select('*').in('brand_id', brands.map(b => b.id));
  if (!admin) svcQ = svcQ.eq('active', true);
  const services = brands.length ? must(await svcQ.order('sort').order('created_at').returns<ServiceRow[]>()) : [];
  const sids = services.map(s => s.id);

  const [entries, metrics, chat, filesQ, unreadQ] = await Promise.all([
    sids.length ? all<EntryRow>((a, b) => {
      const e = db().from('brand_entries').select('*').in('service_id', sids);
      return (admin ? e : e.neq('status', 'draft')).order('entry_date', { ascending: false }).order('created_at', { ascending: false }).order('id').range(a, b);
    }) : [],
    sids.length ? db().from('brand_metrics').select('*').in('service_id', sids).order('sort').order('name').returns<MetricRow[]>().then(must) : [],
    history(space.id, side, {}),
    db().from('space_messages').select('author,attachments,created_at').eq('space_id', space.id).neq('attachments', '{}').order('created_at', { ascending: false }).limit(300).returns<Pick<MsgRow, 'author' | 'attachments' | 'created_at'>[]>(),
    db().from('space_messages').select('id', { count: 'exact', head: true }).eq('space_id', space.id).eq('author', admin ? 'client' : 'admin').eq('seen', false).eq('deleted', false),
  ]);
  const points = metrics.length ? await all<{ metric_id: string; month: string; value: number }>((a, b) =>
    db().from('brand_points').select('*').in('metric_id', metrics.map(m => m.id)).order('metric_id').order('month').range(a, b)) : [];
  const shared = must(filesQ);
  const f = await sign([...brands.map(b => b.logo || ''), ...entries.flatMap(e => e.media), ...shared.flatMap(m => m.attachments)].filter(Boolean));
  const now = today();

  const entry = (e: EntryRow): Entry => ({
    id: e.id, serviceId: e.service_id, type: e.type, title: e.title, body: e.body, link: e.link, platform: e.platform, rating: e.rating,
    media: list(e.media, f), status: e.status, date: e.entry_date, dateLabel: dayOf(`${e.entry_date}T06:00:00Z`), upcoming: e.entry_date > now,
  });
  return {
    spaceId: space.id, title: space.title, client: client.name, today: now, email: SITE.email,
    brands: brands.map(b => ({
      id: b.id, name: b.name, about: b.about, website: b.website, logo: b.logo ? f(b.logo) : null, color: colorOf(b.slot), slot: b.slot, archived: b.archived,
      services: services.filter(s => s.brand_id === b.id).map(s => ({
        id: s.id, kind: s.kind, name: s.name, active: s.active,
        entries: entries.filter(e => e.service_id === s.id).map(entry),
        metrics: metrics.filter(m => m.service_id === s.id).map(m => ({
          id: m.id, name: m.name, unit: m.unit,
          points: Object.fromEntries(points.filter(p => p.metric_id === m.id).map(p => [p.month.slice(0, 7), Number(p.value)])),
        })).filter(m => admin || Object.keys(m.points).length),
      })),
    })),
    messages: chat.messages, more: chat.more, unread: unreadQ.count || 0,
    files: shared.flatMap(m => list(m.attachments, f).map(x => ({ ...x, mine: m.author === side, day: dayOf(m.created_at) }))),
  };
}

/* ── chat: the same rules for both sides ── */

const PAGE = 60;
export async function history(spaceId: string, side: Side, { before, search }: { before?: string; search?: string }) {
  let q = db().from('space_messages').select('*').eq('space_id', spaceId);
  if (before && !Number.isNaN(Date.parse(before))) q = q.lt('created_at', before);
  const term = String(search || '').trim().slice(0, 80);
  if (term) q = q.ilike('body', `%${term.replace(/[\\%_]/g, '\\$&')}%`);
  const rows = must(await q.order('created_at', { ascending: false }).limit(PAGE + 1).returns<MsgRow[]>());
  const page = rows.slice(0, PAGE).reverse();
  const want = [...new Set(page.map(m => m.reply_to).filter(isId))];
  const quoted = want.length ? must(await db().from('space_messages').select('id,author,body,deleted').eq('space_id', spaceId).in('id', want)) : [];
  const f = await sign(page.flatMap(m => m.attachments));
  const messages: Msg[] = page.map(m => {
    const r = quoted.find(x => x.id === m.reply_to);
    return {
      id: m.id, mine: m.author === side, body: m.body, files: list(m.attachments, f), refs: m.refs, seen: m.seen, deleted: m.deleted, at: m.created_at,
      reply: r ? { id: r.id, mine: r.author === side, body: r.deleted ? 'Message deleted' : r.body } : null,
      day: dayOf(m.created_at), time: ist(m.created_at, { hour: 'numeric', minute: '2-digit' }),
    };
  });
  return { messages, more: rows.length > PAGE };
}

/** where each side's files live; also the only place each side may attach from */
const folder = (spaceId: string, what: Side | 'work') => `${spaceId}/${what}/`;

/** signed upload slots, so files go straight from the browser to storage */
export async function uploadTargets(spaceId: string, what: Side | 'work', files: Upload[]) {
  if (!Array.isArray(files) || !files.length) throw new Error('Choose a file first.');
  if (files.length > 20) throw new Error('Send up to 20 files at a time.');
  for (const f of files) {
    if (BLOCKED.test(f.name)) throw new Error(`${f.name}: this file type isn’t allowed.`);
    if (!(f.size <= MAX_FILE)) throw new Error(`${f.name} is over 50 MB. Share a Drive link instead.`);
  }
  const targets = await Promise.all(files.map(async f => {
    const path = `${folder(spaceId, what)}${crypto.randomUUID()}/${safeName(f.name)}`;
    return { path, token: must(await db().storage.from('portal').createSignedUploadUrl(path)).token };
  }));
  return { targets };
}
export const ownPaths = (spaceId: string, what: Side | 'work', paths: unknown) =>
  (Array.isArray(paths) ? paths : []).filter((p): p is string => typeof p === 'string' && p.startsWith(folder(spaceId, what)) && !p.includes('..')).slice(0, 40);
export const removeFiles = async (paths: string[]) => { for (let i = 0; i < paths.length; i += 500) await db().storage.from('portal').remove(paths.slice(i, i + 500)); };

/** keep only mentions of brands and work in this space that the sender can see */
async function cleanRefs(spaceId: string, side: Side, refs: unknown) {
  const want = [...new Set((Array.isArray(refs) ? refs : []).filter((r): r is string => typeof r === 'string'))].slice(0, 6);
  if (!want.length) return [];
  let q = db().from('brands').select('id').eq('space_id', spaceId);
  if (side === 'client') q = q.eq('archived', false);
  const brandIds = must(await q).map(b => b.id as string);
  const eids = want.filter(r => r.startsWith('entry:')).map(r => r.slice(6)).filter(isId);
  let ok: string[] = [];
  if (eids.length && brandIds.length) {
    // drafts never go into the chat, whoever sends them
    let e = db().from('brand_entries').select('id,brand_services!inner(brand_id,active)').in('id', eids).neq('status', 'draft').in('brand_services.brand_id', brandIds);
    if (side === 'client') e = e.eq('brand_services.active', true);
    ok = must(await e).map(x => x.id as string);
  }
  return want.filter(r => (r.startsWith('brand:') && brandIds.includes(r.slice(6))) || (r.startsWith('entry:') && ok.includes(r.slice(6))));
}

export type NewMessage = { body: string; files: string[]; refs: string[]; replyTo: string | null };
export async function postMessage(spaceId: string, side: Side, m: NewMessage) {
  const body = String(m.body || '').trim().slice(0, 5000), attachments = ownPaths(spaceId, side, m.files);
  if (!body && !attachments.length) throw new Error('Write a message or attach a file.');
  const refs = await cleanRefs(spaceId, side, m.refs);
  let reply_to: string | null = null;
  if (isId(m.replyTo)) reply_to = must(await db().from('space_messages').select('id').eq('space_id', spaceId).eq('id', m.replyTo))[0]?.id || null;
  const row = must(await db().from('space_messages').insert({ space_id: spaceId, author: side, body, attachments, refs, reply_to }).select('id').single());
  const text = body ? (body.length > 160 ? body.slice(0, 157) + '…' : body) : `sent ${attachments.length === 1 ? 'a file' : `${attachments.length} files`}`;
  await logSpace(spaceId, side, 'message', text, `chat:${row.id}`);
  await ping(spaceId);
  return text;
}

/** delete for everyone: only your own messages, and their files go too */
export async function deleteMessage(spaceId: string, side: Side, id: string) {
  const row = isId(id) && must(await db().from('space_messages').select('attachments').eq('space_id', spaceId).eq('author', side).eq('id', id))[0];
  if (!row) throw new Error('Message not found.');
  must(await db().from('space_messages').update({ body: '', attachments: [], refs: [], deleted: true }).eq('id', id).select('id'));
  await removeFiles(row.attachments);
  // the notification quotes the message, so it goes too
  await db().from('space_activity').delete().eq('space_id', spaceId).eq('target', `chat:${id}`);
  await ping(spaceId);
}

export async function seeMessages(spaceId: string, side: Side) {
  const rows = must(await db().from('space_messages').update({ seen: true }).eq('space_id', spaceId).eq('author', side === 'admin' ? 'client' : 'admin').eq('seen', false).select('id'));
  if (rows.length) await ping(spaceId);
}
