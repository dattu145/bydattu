'use client';
import { useRef, useState, useTransition } from 'react';
import confetti from 'canvas-confetti';
import { Pill, ago, btn, btnGhost, input } from '@/app/studio/ui';
import { approveItem, clientComment } from './actions';

type C = { id: string; author: 'admin' | 'client'; body: string; created_at: string; files: string[] };
type I = { id: string; title: string; kind: string; status: string; description: string | null; preview_url: string | null; image: string | null; thread: C[] };

export default function ReviewItem({ token, item, highlight }: { token: string; item: I; highlight?: boolean }) {
  const [open, setOpen] = useState(!!highlight || item.status === 'changes');
  const [mode, setMode] = useState<'comment' | 'changes'>('comment');
  const [err, setErr] = useState(''), [names, setNames] = useState<string[]>([]);
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);

  const approve = () => start(async () => {
    try { await approveItem(token, item.id); confetti({ particleCount: 90, spread: 70, origin: { y: .7 }, colors: ['#5377b6', '#141414', '#e5322d', '#f3f1ec'] }); }
    catch (e) { setErr((e as Error).message); }
  });
  const send = (fd: FormData) => start(async () => {
    setErr('');
    if (mode === 'changes') fd.set('changes', '1');
    try {
      const r = await clientComment(token, fd);
      if (!r?.ok) { setErr(r?.error || 'Could not send.'); return; }
      form.current?.reset(); setNames([]); setMode('comment');
    } catch (e) { setErr((e as Error).message.includes('Body exceeded') ? 'Images are too large. Keep the total under 4 MB.' : (e as Error).message); }
  });

  return (
    <div className={`bg-white ${highlight ? 'border-2 border-[#141414] shadow-[6px_6px_0_#5377b6]' : 'border border-[#d9d4c9]'}`}>
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 p-5 text-left">
        <Pill s={item.status} />
        <span className="min-w-0 flex-1 truncate text-[18px] font-medium tracking-[-.02em]">{item.title}</span>
        {item.thread.length > 0 && <span className="font-mono text-[11px] text-[#6b6b6b]">💬 {item.thread.length}</span>}
        <span className={`text-[#6b6b6b] transition ${open ? 'rotate-180' : ''}`}>⌄</span>
      </button>
      {open && (
        <div className="border-t border-[#eeebe4] p-5">
          {item.image && <a href={item.image} target="_blank" rel="noreferrer">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={item.image} alt={item.title} className="mb-4 max-h-[460px] w-full border border-[#eeebe4] object-cover object-top" /></a>}
          {item.description && <p className="mb-3 whitespace-pre-wrap text-[15px] leading-relaxed text-[#444]">{item.description}</p>}
          {item.preview_url && <a href={item.preview_url} target="_blank" rel="noreferrer" className={`${btnGhost} mb-4`}>Open this {item.kind} ↗</a>}

          {item.status === 'review' && (
            <div className="mb-5 flex flex-wrap gap-3 border-y border-[#eeebe4] py-4">
              <button onClick={approve} disabled={pending} className={btn}>✓ Approve</button>
              <button onClick={() => { setMode('changes'); form.current?.querySelector('textarea')?.focus(); }} disabled={pending} className={`${btnGhost} ${mode === 'changes' ? 'border-[#e5322d] text-[#e5322d]' : ''}`}>Request changes</button>
            </div>
          )}

          {item.thread.map(c => (
            <div key={c.id} className={`mb-3 max-w-[88%] ${c.author === 'client' ? 'ml-auto text-right' : ''}`}>
              <div className={`inline-block px-4 py-2.5 text-left text-[15px] leading-relaxed ${c.author === 'client' ? 'bg-[#141414] text-white' : 'bg-[#eef2f9]'}`}>
                {c.body && <p className="whitespace-pre-wrap">{c.body}</p>}
                {c.files.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{c.files.map(f => <a key={f} href={f} target="_blank" rel="noreferrer">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={f} alt="" className="h-20 w-20 object-cover" /></a>)}</div>}
              </div>
              <p className="mt-1 font-mono text-[10px] text-[#999]">{c.author === 'client' ? 'You' : 'Dattu'} · {ago(c.created_at)}</p>
            </div>
          ))}

          <form ref={form} action={send} className="mt-3">
            <input type="hidden" name="item_id" value={item.id} />
            <textarea name="body" rows={2} placeholder={mode === 'changes' ? 'What should change? Be as specific as you like…' : 'Write a comment…'} className={`${input} ${mode === 'changes' ? 'border-[#e5322d]' : ''}`} />
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <label className="cursor-pointer font-mono text-[11px] uppercase tracking-[.14em] text-[#6b6b6b] hover:text-[#141414]">
                📎 Add reference images
                <input type="file" name="files" accept="image/*" multiple className="hidden" onChange={e => setNames([...(e.target.files || [])].map(f => f.name))} />
              </label>
              {names.length > 0 && <span className="truncate text-[12px] text-[#5377b6]">{names.length} image{names.length > 1 ? 's' : ''} attached</span>}
              <button disabled={pending} className={`${btn} ml-auto`}>{pending ? 'Sending…' : mode === 'changes' ? 'Send change request' : 'Send'}</button>
            </div>
            {err && <p className="mt-2 text-[14px] text-[#e5322d]">{err}</p>}
          </form>
        </div>
      )}
    </div>
  );
}
