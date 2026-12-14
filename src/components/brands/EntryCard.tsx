'use client';
import { useEffect, useRef, useState, useTransition, type ReactNode } from 'react';
import { btn, btnGhost, input } from '@/app/studio/ui';
import { TYPES, type Entry, type HubApi } from '@/lib/brands';
import { FileView } from './Chat';

const STATE: Partial<Record<Entry['status'], [string, string]>> = {
  draft: ['Draft, only you see this', 'bg-[#e9e6df] text-[#555]'], review: ['Waiting for approval', 'bg-[#5377b6] text-white'],
  changes: ['Changes requested', 'bg-[#fbe3e1] text-[#b4261f]'], approved: ['Approved', 'bg-[#141414] text-white'],
};

/** one post, design, report, customer review, page or update */
export default function EntryCard({ e, where, focus, decide, discuss, tools }: {
  e: Entry; where?: string; focus?: boolean; decide?: HubApi['decide']; discuss?: () => void; tools?: ReactNode;
}) {
  const el = useRef<HTMLElement>(null);
  const [asking, setAsking] = useState(false), [note, setNote] = useState(''), [err, setErr] = useState('');
  const [pending, start] = useTransition();
  useEffect(() => { if (focus) el.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, [focus]);
  const answer = (ok: boolean) => start(async () => {
    setErr('');
    const r = await decide!(e.id, ok, ok ? '' : note);
    if (r.ok) { setAsking(false); setNote(''); } else setErr(r.error);
  });
  const state = STATE[e.status];
  return (
    <article ref={el} className={`min-w-0 border bg-white ${focus ? 'border-[#5377b6] ring-2 ring-[#5377b6]' : 'border-[#d9d4c9]'}`}>
      {e.media.length > 0 && <div className={`grid gap-2 bg-[#faf9f6] p-3 ${e.media.length > 1 ? 'sm:grid-cols-2' : ''}`}>{e.media.map(f => <FileView key={f.path} f={f} />)}</div>}
      <div className="p-4 md:p-5">
        <div className="mb-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#6b6b6b]">
          <span>{[TYPES[e.type], e.platform, where].filter(Boolean).join(', ')}</span><span>{e.upcoming ? `Planned for ${e.dateLabel}` : e.dateLabel}</span>
          {state && <span className={`rounded-full px-2.5 py-0.5 text-[12px] ${state[1]}`}>{state[0]}</span>}
        </div>
        <h3 className="text-[18px] font-medium leading-snug tracking-[-.01em] [overflow-wrap:anywhere]">{e.title}</h3>
        {e.rating && <p className="mt-1 text-[16px] tracking-[.1em] text-[#b8860b]" role="img" aria-label={`${e.rating} out of 5 stars`}>{'★'.repeat(e.rating)}<span className="text-[#d9d4c9]">{'★'.repeat(5 - e.rating)}</span></p>}
        {e.body && <p className="mt-2 max-w-[68ch] whitespace-pre-wrap text-[15px] leading-relaxed text-[#444] [overflow-wrap:anywhere]">{e.body}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px]">
          {e.link && <a href={e.link} target="_blank" rel="noreferrer" className="font-medium text-[#33558f] hover:underline">Open link ↗</a>}
          {discuss && e.status !== 'draft' && <button onClick={discuss} className="text-[#555] hover:text-[#141414] hover:underline">Discuss in chat</button>}
          {tools}
        </div>
        {decide && e.status === 'review' && (
          <div className="mt-4 border-t border-[#eeebe4] pt-4">
            {asking ? (<>
              <textarea autoFocus rows={3} value={note} onChange={x => setNote(x.target.value)} placeholder="What should change?" aria-label="What should change?" className={input} />
              <div className="mt-2 flex flex-wrap gap-2"><button disabled={pending || !note.trim()} onClick={() => answer(false)} className={btn}>{pending ? 'Sending…' : 'Send request'}</button><button onClick={() => setAsking(false)} className="px-3 py-2 text-[14px] text-[#6b6b6b]">Cancel</button></div>
            </>) : <div className="flex flex-wrap gap-2"><button disabled={pending} onClick={() => answer(true)} className={btn}>{pending ? 'Saving…' : 'Approve'}</button><button onClick={() => setAsking(true)} className={btnGhost}>Request changes</button></div>}
            {err && <p role="alert" className="mt-2 text-[14px] text-[#b4261f]">{err}</p>}
          </div>
        )}
      </div>
    </article>
  );
}
