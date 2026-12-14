'use client';
import { browserClient } from '@/lib/supabase/browser';
import type { Res, Upload } from '@/lib/brands';

type Targets = (list: Upload[]) => Promise<Res<{ targets: { path: string; token: string }[] }>>;

/** send files straight from the browser to storage; returns their paths */
export async function uploadFiles(files: File[], targets: Targets, onStep?: (n: number, total: number) => void) {
  if (!files.length) return [];
  const r = await targets(files.map(f => ({ name: f.name, size: f.size })));
  if (!r.ok) throw new Error(r.error);
  const sb = browserClient();
  for (const [i, f] of files.entries()) {
    onStep?.(i + 1, files.length);
    const { error } = await sb.storage.from('portal').uploadToSignedUrl(r.targets[i].path, r.targets[i].token, f, { contentType: f.type.split(';')[0] || 'application/octet-stream' });
    if (error) throw new Error(`${f.name}: ${error.message}`);
  }
  return r.targets.map(t => t.path);
}
