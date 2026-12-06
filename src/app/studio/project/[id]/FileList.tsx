'use client';
import { isImg, isVid, fileName, extOf } from '@/lib/files';

/** client files with preview + download, and a "download all" */
export default function FileList({ files }: { files: { path: string; view: string; dl: string }[] }) {
  if (!files.length) return null;
  const all = () => files.forEach((f, i) => setTimeout(() => { const a = document.createElement('a'); a.href = f.dl; a.download = ''; document.body.appendChild(a); a.click(); a.remove(); }, i * 400));
  return (
    <div className="mt-2">
      <div className="space-y-1.5">
        {files.map(f => (
          <div key={f.path} className="flex items-center gap-2.5">
            <a href={f.view} target="_blank" rel="noreferrer" className="block h-10 w-12 shrink-0 overflow-hidden border border-[#e2ded5] bg-[#faf9f6]">
              {isImg(f.path) ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={f.view} alt="" className="h-full w-full object-cover" />
                : isVid(f.path) ? <video src={f.view} muted preload="metadata" className="h-full w-full bg-black object-cover" />
                : <span className="grid h-full place-items-center font-mono text-[9px] text-[#5377b6]">{extOf(f.path)}</span>}
            </a>
            <span className="min-w-0 flex-1 truncate text-[12px]" title={fileName(f.path)}>{fileName(f.path)}</span>
            <a href={f.dl} className="shrink-0 font-mono text-[10px] uppercase tracking-[.12em] text-[#5377b6] hover:text-[#141414]">↓ Download</a>
          </div>
        ))}
      </div>
      {files.length > 1 && <button type="button" onClick={all} className="mt-2 font-mono text-[10px] uppercase tracking-[.12em] text-[#141414] underline-offset-2 hover:underline">↓ Download all ({files.length})</button>}
    </div>
  );
}
