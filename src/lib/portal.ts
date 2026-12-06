import 'server-only';
import { db } from '@/lib/supabase/admin';

export type Item = { id: string; project_id: string; title: string; kind: 'page' | 'feature'; description: string | null; preview_url: string | null; image_path: string | null; status: 'planned' | 'building' | 'review' | 'changes' | 'approved'; submitted_at: string | null; decided_at: string | null; client_notified_at: string | null; sort: number; created_at: string };
export type Comment = { id: string; item_id: string; author: 'admin' | 'client'; body: string; attachments: string[]; seen: boolean; created_at: string };
export type Project = { id: string; client_id: string; name: string; live_url: string | null; status: 'active' | 'completed' | 'paid' | 'archived'; currency: string; total_amount: number; advance_paid: number; payment_note: string | null; token: string; token_active: boolean; created_at: string; completed_at: string | null; paid_at: string | null };
export type Client = { id: string; name: string; email: string | null; phone: string | null; company: string | null; notes: string | null; created_at: string };
export type Update = { id: string; project_id: string; title: string; body: string | null; created_at: string };

const IMG = /^image\/(png|jpe?g|webp|gif|avif)$/;
const MAX = 4 * 1024 * 1024;

/** upload images from a form to the private bucket; returns storage paths */
export async function uploadImages(projectId: string, files: File[]) {
  const out: string[] = [];
  for (const f of files) {
    if (!f || !f.size) continue;
    if (!IMG.test(f.type)) throw new Error('Only images (png, jpg, webp, gif) can be attached.');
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
export async function signAll(paths: string[]) {
  const uniq = [...new Set(paths.filter(Boolean))];
  if (!uniq.length) return {} as Record<string, string>;
  const { data } = await db().storage.from('portal').createSignedUrls(uniq, 60 * 60);
  return Object.fromEntries((data || []).filter(d => d.signedUrl).map(d => [d.path!, d.signedUrl])) as Record<string, string>;
}

/** everything one project page needs */
export async function loadProject(where: { id?: string; token?: string }) {
  const q = db().from('projects').select('*');
  const { data: project } = await (where.id ? q.eq('id', where.id) : q.eq('token', where.token!).eq('token_active', true)).maybeSingle<Project>();
  if (!project) return null;
  const [{ data: client }, { data: items }, { data: updates }] = await Promise.all([
    db().from('clients').select('*').eq('id', project.client_id).single<Client>(),
    db().from('items').select('*').eq('project_id', project.id).order('sort').order('created_at').returns<Item[]>(),
    db().from('updates').select('*').eq('project_id', project.id).order('created_at', { ascending: false }).returns<Update[]>(),
  ]);
  const ids = (items || []).map(i => i.id);
  const { data: comments } = ids.length
    ? await db().from('comments').select('*').in('item_id', ids).order('created_at').returns<Comment[]>()
    : { data: [] as Comment[] };
  const urls = await signAll([...(items || []).map(i => i.image_path || ''), ...(comments || []).flatMap(c => c.attachments)]);
  return { project, client: client!, items: items || [], updates: updates || [], comments: comments || [], urls };
}

export const money = (n: number, cur = 'INR') =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(Number(n) || 0);

export const files = (fd: FormData, key = 'files') => fd.getAll(key).filter((f): f is File => f instanceof File && f.size > 0);
