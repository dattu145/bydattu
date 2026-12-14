/* Brand workspaces: types, presets and number formatting shared by the server, the studio and the client link. */
export type Kind = 'branding' | 'marketing' | 'posting' | 'website' | 'custom';
export type EntryType = 'post' | 'design' | 'report' | 'review' | 'page' | 'update';
export type EntryStatus = 'draft' | 'shared' | 'review' | 'changes' | 'approved';
export type Unit = 'number' | 'inr' | 'percent';

export type F = { path: string; url: string; dl: string };
export type Metric = { id: string; name: string; unit: Unit; points: Record<string, number> }; // points keyed by YYYY-MM
export type Entry = {
  id: string; serviceId: string; type: EntryType; title: string; body: string | null; link: string | null; platform: string | null;
  rating: number | null; media: F[]; status: EntryStatus; date: string; dateLabel: string; upcoming: boolean;
};
export type Service = { id: string; kind: Kind; name: string; active: boolean; metrics: Metric[]; entries: Entry[] };
export type Brand = { id: string; name: string; about: string | null; website: string | null; logo: F | null; color: string; slot: number; archived: boolean; services: Service[] };
export type Msg = {
  id: string; mine: boolean; body: string; files: F[]; refs: string[]; reply: { id: string; mine: boolean; body: string } | null;
  seen: boolean; deleted: boolean; day: string; time: string; at: string;
};
export type SharedFile = F & { mine: boolean; day: string };
export type Upload = { name: string; size: number };
export type Res<T = object> = ({ ok: true } & T) | { ok: false; error: string };

/** what the shared interface needs; for the client, drafts, removed services and archived brands are stripped on the server */
export type HubData = {
  spaceId: string; title: string; client: string; today: string; brands: Brand[];
  messages: Msg[]; more: boolean; unread: number; files: SharedFile[]; email: string;
};

/** every chat and approval call the interface can make, already bound to a space (studio) or a token (client) */
export type HubApi = {
  send: (m: { body: string; files: string[]; refs: string[]; replyTo: string | null }) => Promise<Res>;
  targets: (list: Upload[]) => Promise<Res<{ targets: { path: string; token: string }[] }>>;
  history: (q: { before?: string; search?: string }) => Promise<Res<{ messages: Msg[]; more: boolean }>>;
  remove: (id: string) => Promise<Res>;
  seen: () => Promise<Res>;
  decide?: (entryId: string, approve: boolean, note: string) => Promise<Res>;
};

type Preset = { name: string; hint: string; entry: EntryType; metrics: { name: string; unit: Unit }[] };
export const KINDS: Record<Exclude<Kind, 'custom'>, Preset> = {
  branding: { name: 'Branding', hint: 'Logos, guidelines, packaging', entry: 'design', metrics: [] },
  marketing: { name: 'Marketing', hint: 'Campaigns, ads, reports', entry: 'report', metrics: [{ name: 'Leads', unit: 'number' }, { name: 'Ad spend', unit: 'inr' }, { name: 'Ad reach', unit: 'number' }] },
  posting: { name: 'Social posting', hint: 'Posts, reels, stories', entry: 'post', metrics: [{ name: 'Reach', unit: 'number' }, { name: 'Followers', unit: 'number' }, { name: 'Engagement rate', unit: 'percent' }] },
  website: { name: 'Website', hint: 'Pages, updates, traffic', entry: 'page', metrics: [{ name: 'Visitors', unit: 'number' }, { name: 'Enquiries', unit: 'number' }] },
};
export const defaultType = (k: Kind): EntryType => (k === 'custom' ? 'update' : KINDS[k].entry);
export const TYPES: Record<EntryType, string> = { post: 'Post', design: 'Design', report: 'Report', review: 'Customer review', page: 'Web page', update: 'Update' };

/* Chart colours in fixed order, checked for colour-blind separation on white. Brands past the sixth are grouped as "Other". */
export const PALETTE = ['#5377b6', '#eb6834', '#1baa7a', '#b8860b', '#d55181', '#4a3aa7'];
export const OTHER = '#8b867c';
export const colorOf = (slot: number) => PALETTE[slot] || OTHER;

/* ── months ── */
export const monthLabel = (m: string, year = false) =>
  new Date(`${m}-01T00:00:00Z`).toLocaleDateString('en-IN', { timeZone: 'UTC', month: 'short', ...(year ? { year: 'numeric' } : {}) });
export function lastMonths(current: string, n: number) {
  const [y, m] = current.split('-').map(Number);
  return Array.from({ length: n }, (_, i) => new Date(Date.UTC(y, m - n + i, 1)).toISOString().slice(0, 7));
}

/* ── numbers ── */
export function fmt(v: number, unit: Unit = 'number', compact = false) {
  if (unit === 'percent') return `${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 }).format(v)}%`;
  const big = compact && Math.abs(v) >= 10000;
  return new Intl.NumberFormat('en-IN', {
    ...(unit === 'inr' ? { style: 'currency', currency: 'INR' } : {}),
    ...(big ? { notation: 'compact' } : {}), minimumFractionDigits: 0, maximumFractionDigits: big || unit === 'number' ? 1 : 0,
  } as Intl.NumberFormatOptions).format(v);
}

/** latest recorded month, and the change from the recorded month before it */
export function latest(m: Metric) {
  const ks = Object.keys(m.points).sort();
  if (!ks.length) return null;
  const month = ks[ks.length - 1], prev = ks[ks.length - 2];
  const value = m.points[month], before = prev ? m.points[prev] : null;
  // percentages change in points, everything else in percent
  const change = before === null ? null : m.unit === 'percent' ? value - before : before ? ((value - before) / Math.abs(before)) * 100 : null;
  return { month, value, prev, change, pts: m.unit === 'percent' };
}

/** finished work the client has received (not drafts, not waiting, not planned for later) */
export const delivered = (e: Entry) => !e.upcoming && (e.status === 'shared' || e.status === 'approved');
export const perMonth = (entries: Entry[], months: string[]) => {
  const by: Record<string, number> = {};
  for (const e of entries) if (delivered(e)) by[e.date.slice(0, 7)] = (by[e.date.slice(0, 7)] || 0) + 1;
  return months.map(m => by[m] || 0);
};
export const isAudio = (p: string) => /\.(m4a|mp3|weba|ogg|oga|opus|wav|aac)$/i.test(p);
