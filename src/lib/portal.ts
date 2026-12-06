import 'server-only';
import { db } from '@/lib/supabase/admin';

export type Item = { id: string; project_id: string; title: string; kind: 'page' | 'feature'; due_date: string | null; description: string | null; preview_url: string | null; image_path: string | null; media: string[]; status: 'planned' | 'building' | 'review' | 'changes' | 'approved'; submitted_at: string | null; decided_at: string | null; client_notified_at: string | null; sort: number; created_at: string };
export type Comment = { id: string; item_id: string; author: 'admin' | 'client'; body: string; attachments: string[]; seen: boolean; created_at: string };
export type Project = { id: string; client_id: string; name: string; live_url: string | null; status: 'active' | 'completed' | 'paid' | 'archived'; currency: string; total_amount: number; advance_paid: number; payment_note: string | null; upi_id: string | null; pay_qr: string | null; pay_claimed_at: string | null; brief: Record<string, string | string[]>; brief_status: 'todo' | 'draft' | 'submitted' | 'call'; brief_at: string | null; hidden_tabs: string[]; support_days: number; live_at: string | null; support_until: string | null; phase: Phase; launch_date: string | null; client_last_seen: string | null; last_client_mail_at: string | null; last_owner_mail_at: string | null; token: string; token_active: boolean; created_at: string; completed_at: string | null; paid_at: string | null };
export type Client = { id: string; name: string; email: string | null; phone: string | null; company: string | null; notes: string | null; created_at: string };
export type Phase = 'discovery' | 'design' | 'build' | 'review' | 'launch';
export const PHASES: { id: Phase; label: string; hint: string }[] = [
  { id: 'discovery', label: 'Discovery', hint: 'Goals, content and references' },
  { id: 'design', label: 'Design', hint: 'Look and feel, layouts' },
  { id: 'build', label: 'Build', hint: 'Pages and features coming to life' },
  { id: 'review', label: 'Review', hint: 'Your feedback and final polish' },
  { id: 'launch', label: 'Launch', hint: 'Live on your domain' },
];
export type Message = { id: string; project_id: string; author: 'admin' | 'client'; body: string; attachments: string[]; refs: string[]; reply_to: string | null; seen: boolean; created_at: string };
export type Req = { id: string; project_id: string; title: string; description: string | null; due_date: string | null; status: 'open' | 'submitted' | 'done'; response: string | null; attachments: string[]; submitted_at: string | null; created_at: string };
export type Activity = { id: string; project_id: string; actor: 'admin' | 'client' | 'system'; kind: string; detail: string | null; created_at: string };
export type Update = { id: string; project_id: string; title: string; body: string | null; created_at: string };

const IMG = /^(image\/(png|jpe?g|webp|gif|avif)|application\/pdf)$/;
const MAX = 4 * 1024 * 1024;

/** upload images from a form to the private bucket; returns storage paths */
export async function uploadImages(projectId: string, files: File[]) {
  const out: string[] = [];
  for (const f of files) {
    if (!f || !f.size) continue;
    if (!IMG.test(f.type)) throw new Error('Only images or PDFs can be attached.');
    if (f.size > MAX) throw new Error('Each image must be under 4 MB.');
    const ext = f.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
    const path = `${projectId}/${crypto.randomUUID()}.${ext}`;
    const { error } = await db().storage.from('portal').upload(path, f, { contentType: f.type });
    if (error) throw new Error(error.message);
    out.push(path);
  }
  return out;
}

/** short-lived signed URLs for a set of storage paths */
/* Signed URLs are cached per server instance: the same file keeps the same URL across refreshes,
   so the browser can cache images/videos instead of downloading them again on every realtime update.
   Links are signed for 2 h and reused for up to 90 min, so a page never holds a link about to expire. */
const SIGN_TTL = 2 * 60 * 60, REUSE_MS = 90 * 60 * 1000;
const signCache = new Map<string, { url: string; at: number }>();
const cached = (key: string) => { const c = signCache.get(key); return c && Date.now() - c.at < REUSE_MS ? c.url : null; };
const remember = (key: string, url: string) => {
  if (signCache.size > 5000) for (const [k, v] of signCache) if (Date.now() - v.at >= REUSE_MS) signCache.delete(k);
  signCache.set(key, { url, at: Date.now() });
};

export async function signAll(paths: string[]) {
  const uniq = [...new Set(paths.filter(Boolean))];
  const out: Record<string, string> = {};
  const missing = uniq.filter(p => { const u = cached('v:' + p); if (u) out[p] = u; return !u; });
  if (missing.length) {
    const { data } = await db().storage.from('portal').createSignedUrls(missing, SIGN_TTL);
    for (const d of data || []) if (d.signedUrl && d.path) { out[d.path] = d.signedUrl; remember('v:' + d.path, d.signedUrl); }
  }
  return out;
}

/** the client link works while enabled and, once the site is live, until the support window ends */
export const linkOpen = (p: Pick<Project, 'token_active' | 'support_until'>) =>
  p.token_active && (!p.support_until || new Date(p.support_until).getTime() > Date.now());
export const daysLeft = (until: string) => Math.max(0, Math.ceil((new Date(until).getTime() - Date.now()) / 864e5));

/** preview link: full URLs stay as they are; a path like /about is joined to the project's live/staging URL */
export function previewHref(preview: string | null, live: string | null) {
  if (!preview) return null;
  if (/^https?:\/\//i.test(preview)) return preview;
  if (!live) return null;
  return live.replace(/\/+$/, '') + '/' + preview.replace(/^\/+/, '');
}

/** tell every open studio/portal tab for this project to refresh (Supabase Realtime broadcast, empty payload) */
export async function ping(projectId: string) {
  try {
    await Promise.all([db().channel(`p-${projectId}`).httpSend('refresh', {}), db().channel('studio-all').httpSend('refresh', {})]);
  } catch (e) { console.error('[realtime]', e); }
}

export async function log(projectId: string, actor: Activity['actor'], kind: string, detail?: string) {
  await db().from('activity').insert({ project_id: projectId, actor, kind, detail: detail || null });
}

/** everything one project page needs */
export async function loadProject(where: { id?: string; token?: string }, admin = false) {
  const q = db().from('projects').select('*');
  const { data: project } = await (where.id ? q.eq('id', where.id) : q.eq('token', where.token!)).maybeSingle<Project>();
  if (!project || (where.token && !linkOpen(project))) return null;
  const [{ data: client }, { data: items }, { data: updates }, { data: messages }, { data: requests }, { data: activity }] = await Promise.all([
    db().from('clients').select('*').eq('id', project.client_id).single<Client>(),
    db().from('items').select('*').eq('project_id', project.id).order('sort').order('created_at').returns<Item[]>(),
    db().from('updates').select('*').eq('project_id', project.id).order('created_at', { ascending: false }).returns<Update[]>(),
    db().from('messages').select('*').eq('project_id', project.id).order('created_at').limit(500).returns<Message[]>(),
    db().from('requests').select('*').eq('project_id', project.id).order('created_at').returns<Req[]>(),
    admin ? db().from('activity').select('*').eq('project_id', project.id).order('created_at', { ascending: false }).limit(60).returns<Activity[]>() : Promise.resolve({ data: [] as Activity[] }),
  ]);
  const ids = (items || []).map(i => i.id);
  const { data: comments } = ids.length
    ? await db().from('comments').select('*').in('item_id', ids).order('created_at').returns<Comment[]>()
    : { data: [] as Comment[] };
  const urls = await signAll([...(items || []).flatMap(i => i.media || []), ...(comments || []).flatMap(c => c.attachments), ...(messages || []).flatMap(m => m.attachments), ...(requests || []).flatMap(r => r.attachments), ...((Array.isArray(project.brief?.files) ? project.brief.files : []) as string[])]);
  return { project, client: client!, items: items || [], updates: updates || [], comments: comments || [], messages: messages || [], requests: requests || [], activity: activity || [], urls };
}

export const money = (n: number, cur = 'INR') =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(Number(n) || 0);

export const files = (fd: FormData, key = 'files') => fd.getAll(key).filter((f): f is File => f instanceof File && f.size > 0);

/** exact time for the studio (IST) */
export const stamp = (iso: string) => new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
export const day = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

/** signed URLs that force a download with the original file name */
export async function signDownloads(paths: string[]) {
  const uniq = [...new Set(paths.filter(Boolean))];
  const out: Record<string, string> = {};
  await Promise.all(uniq.map(async p => {
    const hit = cached('d:' + p);
    if (hit) { out[p] = hit; return; }
    const { data } = await db().storage.from('portal').createSignedUrl(p, SIGN_TTL, { download: decodeURIComponent(p.split('/').pop() || 'file') });
    if (data?.signedUrl) { out[p] = data.signedUrl; remember('d:' + p, data.signedUrl); }
  }));
  return out;
}

/** chat extras from a form: @mentions that belong to this project, and a reply_to message from the same project */
export async function chatExtras(projectId: string, fd: FormData) {
  const want = fd.getAll('ref').map(String).slice(0, 10);
  const ids = (k: string) => want.filter(r => r.startsWith(k + ':')).map(r => r.slice(k.length + 1));
  const none = Promise.resolve({ data: [] as { id: string; title: string }[] });
  const replyId = String(fd.get('reply_to') || '');
  const [{ data: its }, { data: rqs }, { data: rep }] = await Promise.all([
    ids('item').length ? db().from('items').select('id,title').eq('project_id', projectId).in('id', ids('item')) : none,
    ids('req').length ? db().from('requests').select('id,title').eq('project_id', projectId).in('id', ids('req')) : none,
    /^[0-9a-f-]{36}$/.test(replyId) ? db().from('messages').select('id').eq('project_id', projectId).eq('id', replyId).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const brief = want.includes('brief');
  return {
    refs: [...(its || []).map(i => `item:${i.id}`), ...(rqs || []).map(r => `req:${r.id}`), ...(brief ? ['brief'] : [])],
    titles: [...(its || []).map(i => i.title), ...(rqs || []).map(r => r.title), ...(brief ? ['Brief'] : [])],
    reply_to: (rep as { id: string } | null)?.id || null,
  };
}
