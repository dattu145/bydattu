'use client';
import { useState, useTransition } from 'react';
import { browserClient } from '@/lib/supabase/browser';
import { mediaTargets, addItemMedia, removeItemMedia } from '../../actions';

export const isVideo = (p: string) => /\.(mp4|webm|mov|m4v)$/i.test(p);

/** screenshots + videos for one page/feature: add many at once, remove any */
export default function MediaManager({ itemId, projectId, media }: { itemId: string; projectId: string; media: { path: string; url: string }[] }) {
  const [busy, setBusy] = useState(''), [err, setErr] = useState('');
  const [, start] = useTransition();
  const upload = async (list: FileList | null) => {
    if (!list?.length) return;
    setErr('');
    const fs = [...list];
    try {
      const targets = await mediaTargets(projectId, fs.map(f => ({ name: f.name, size: f.size })));
      const sb = browserClient();
      const done: string[] = [];
      for (let i = 0; i < fs.length; i++) {
        setBusy(`Uploading ${i + 1}/${fs.length}…`);
        const { error } = await sb.storage.from('portal').uploadToSignedUrl(targets[i].path, targets[i].token, fs[i], { contentType: fs[i].type });
        if (error) throw new Error(`${fs[i].name}: ${error.message}`);
        done.push(targets[i].path);
      }
      await addItemMedia(itemId, projectId, done);
    } catch (e) { setErr((e as Error).message); }
    setBusy('');
  };
  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-2">
        {media.map(m => (
          <div key={m.path} className="group relative">
            {isVideo(m.path)
              ? <video src={m.url} className="h-20 w-28 border border-[#eeebe4] bg-black object-cover" muted preload="metadata" />
              : <a href={m.url} target="_blank" rel="noreferrer">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={m.url} alt="" className="h-20 w-28 border border-[#eeebe4] object-cover object-top" /></a>}
            {isVideo(m.path) && <span className="pointer-events-none absolute left-1 top-1 rounded bg-black/70 px-1 font-mono text-[9px] text-white">VIDEO</span>}
            <button type="button" onClick={() => confirm('Remove this file?') && start(() => removeItemMedia(itemId, projectId, m.path))}
              className="absolute -right-2 -top-2 hidden h-6 w-6 place-items-center rounded-full bg-[#141414] text-[12px] text-white group-hover:grid" aria-label="Remove">×</button>
          </div>
        ))}
        <label className={`grid h-20 w-28 cursor-pointer place-items-center border border-dashed border-[#bdb7ab] text-center text-[11px] text-[#6b6b6b] hover:border-[#141414] ${busy ? 'pointer-events-none opacity-60' : ''}`}>
          {busy || <span><span className="block text-[18px] leading-none">+</span>Screenshots / videos</span>}
          <input type="file" multiple accept="image/*,video/mp4,video/webm,video/quicktime" className="hidden" onChange={e => { upload(e.target.files); e.target.value = ''; }} />
        </label>
      </div>
      {err && <p className="mt-2 text-[13px] text-[#e5322d]">{err}</p>}
    </div>
  );
}
