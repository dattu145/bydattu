'use client';
import { useRef, useState, useTransition } from 'react';
import { browserClient } from '@/lib/supabase/browser';
import { isImg, isVid, fileName, extOf } from '@/lib/files';
import { btn, input } from '@/app/studio/ui';
import { requestTargets, attachRequestFiles, removeRequestFile, answerRequest } from './actions';

type F = { path: string; url: string };
export type Req = { id: string; title: string; description: string | null; due: string | null; status: string; response: string | null; files: F[] };

/** one "Needed from you" card: upload any number of files (images, videos, PDFs, logos, docs), review, remove, then send */
export default function RequestCard({ token, r }: { token: string; r: Req }) {
  const [busy, setBusy] = useState(''), [err, setErr] = useState(''), [drag, setDrag] = useState(false);
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const closed = r.status === 'done';

  const upload = async (list: FileList | File[] | null) => {
    const fs = [...(list || [])]; if (!fs.length) return;
    setErr('');
    const t = await requestTargets(token, r.id, fs.map(f => ({ name: f.name, size: f.size })));
    if (!t.ok) { setErr(t.error || 'Upload failed.'); return; }
    const sb = browserClient(), done: string[] = [];
    try {
      for (let i = 0; i < fs.length; i++) {
        setBusy(`Uploading ${i + 1} of ${fs.length}…`);
        const { error } = await sb.storage.from('portal').uploadToSignedUrl(t.targets[i].path, t.targets[i].token, fs[i], { contentType: fs[i].type || 'application/octet-stream' });
        if (error) throw new Error(`${fs[i].name}: ${error.message}`);
        done.push(t.targets[i].path);
      }
    } catch (e) { setErr((e as Error).message); }
    if (done.length) await attachRequestFiles(token, r.id, done);
    setBusy('');
  };
  const send = (fd: FormData) => start(async () => {
    setErr('');
    const res = await answerRequest(token, fd);
    if (!res.ok) setErr(res.error || 'Could not send.'); else form.current?.reset();
  });

  return (
    <div className={`bg-white p-5 ${r.status === 'open' ? 'border-2 border-[#141414] shadow-[5px_5px_0_#5377b6]' : 'border border-[#d9d4c9]'}`}>
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-[.14em] ${r.status === 'open' ? 'bg-[#e5322d] text-white' : r.status === 'submitted' ? 'bg-[#dfe6f3] text-[#33558f]' : 'bg-[#141414] text-white'}`}>{r.status === 'open' ? 'Needed' : r.status === 'submitted' ? 'Sent ✓' : 'Done ✓'}</span>
        {r.due && r.status === 'open' && <span className="font-mono text-[11px] text-[#6b6b6b]">by {r.due}</span>}
      </div>
      <p className="text-[18px] font-medium tracking-[-.02em]">{r.title}</p>
      {r.description && <p className="mt-1 whitespace-pre-wrap text-[15px] text-[#555]">{r.description}</p>}
      {r.response && <p className="mt-3 whitespace-pre-wrap bg-[#faf9f6] p-3 text-[14px]">{r.response}</p>}

      {/* files: review + remove */}
      {(r.files.length > 0 || !closed) && (
        <div className={`mt-4 ${!closed ? `border border-dashed p-3 transition ${drag ? 'border-[#5377b6] bg-[#f2f5fb]' : 'border-[#cfc9bd]'}` : ''}`}
          onDragOver={e => { if (closed) return; e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
          onDrop={e => { if (closed) return; e.preventDefault(); setDrag(false); upload(e.dataTransfer.files); }}>
          <div className="flex flex-wrap gap-3">
            {r.files.map(f => (
              <div key={f.path} className="group relative w-[112px]">
                <a href={f.url} target="_blank" rel="noreferrer" className="block h-[84px] w-[112px] overflow-hidden border border-[#e2ded5] bg-[#faf9f6]">
                  {isImg(f.path) ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={f.url} alt="" className="h-full w-full object-cover" />
                    : isVid(f.path) ? <video src={f.url} muted preload="metadata" className="h-full w-full bg-black object-cover" />
                    : <span className="grid h-full place-items-center font-mono text-[13px] font-medium text-[#5377b6]">{extOf(f.path)}</span>}
                </a>
                <p className="mt-1 truncate text-[11px] text-[#6b6b6b]" title={fileName(f.path)}>{fileName(f.path)}</p>
                {!closed && <button type="button" onClick={() => confirm(`Remove ${fileName(f.path)}?`) && start(() => removeRequestFile(token, r.id, f.path))}
                  className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-[#141414] text-[12px] text-white shadow md:hidden md:group-hover:grid" aria-label="Remove file">×</button>}
              </div>
            ))}
            {!closed && (
              <label className={`grid h-[84px] w-[112px] cursor-pointer place-items-center border border-[#cfc9bd] bg-white text-center text-[12px] text-[#6b6b6b] hover:border-[#141414] ${busy ? 'pointer-events-none opacity-60' : ''}`}>
                {busy || <span><span className="block text-[22px] leading-none">+</span>Add files</span>}
                <input type="file" multiple className="hidden" onChange={e => { upload(e.target.files); e.target.value = ''; }} />
              </label>
            )}
          </div>
          {!closed && <p className="mt-2 text-[12px] text-[#999]">Images, videos, PDFs, logos, documents · up to 50 MB each · drag & drop works too</p>}
        </div>
      )}

      {!closed && (
        <form ref={form} action={send} className="mt-4">
          <input type="hidden" name="request_id" value={r.id} />
          <textarea name="body" rows={2} placeholder={r.status === 'open' ? 'Add a note or a link (Drive, Dropbox)… optional' : 'Add a note… optional'} className={input} />
          <div className="mt-2 flex items-center gap-3">
            {r.status === 'open' && r.files.length > 0 && <span className="text-[12px] text-[#5377b6]">{r.files.length} file{r.files.length > 1 ? 's' : ''} ready. Press Send when you&apos;re done.</span>}
            <button disabled={pending || !!busy} className={`${btn} ml-auto`}>{pending ? 'Sending…' : r.status === 'open' ? 'Send' : 'Update'}</button>
          </div>
        </form>
      )}
      {err && <p className="mt-2 text-[14px] text-[#e5322d]">{err}</p>}
    </div>
  );
}
