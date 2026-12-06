'use client';
import { useRef, useState, useTransition } from 'react';
import { btn, input } from '@/app/studio/ui';

export type Opt = { ref: string; label: string; kind: string };
export type ReplyTarget = { id: string; who: string; body: string } | null;
type Result = { ok: boolean; error?: string } | void;

/** chat box shared by the studio and the client portal:
 *  type @ to point at a page, feature, request or the brief; optional reply-to quote; Enter sends */
export default function ChatComposer({ options, send, placeholder, reply, clearReply }: {
  options: Opt[]; send: (fd: FormData) => Promise<Result>; placeholder: string; reply: ReplyTarget; clearReply: () => void;
}) {
  const [text, setText] = useState(''), [refs, setRefs] = useState<Opt[]>([]);
  const [q, setQ] = useState<string | null>(null), [hi, setHi] = useState(0);
  const [names, setNames] = useState<string[]>([]), [err, setErr] = useState('');
  const [pending, start] = useTransition();
  const ta = useRef<HTMLTextAreaElement>(null), form = useRef<HTMLFormElement>(null);
  const list = q === null ? [] : options.filter(o => !refs.some(r => r.ref === o.ref) && o.label.toLowerCase().includes(q.toLowerCase())).slice(0, 6);

  const onChange = (v: string) => {
    setText(v);
    const pos = ta.current?.selectionStart ?? v.length;
    const m = /(?:^|\s)@([^@\n]{0,30})$/.exec(v.slice(0, pos));
    setQ(m ? m[1] : null); setHi(0);
  };
  const pick = (o: Opt) => {
    const pos = ta.current?.selectionStart ?? text.length;
    const before = text.slice(0, pos).replace(/@([^@\n]{0,30})$/, `@${o.label} `);
    setText(before + text.slice(pos)); setRefs(r => [...r, o]); setQ(null);
    setTimeout(() => ta.current?.focus(), 0);
  };
  const submit = (fd: FormData) => start(async () => {
    setErr('');
    refs.forEach(r => fd.append('ref', r.ref));
    if (reply) fd.set('reply_to', reply.id);
    try {
      const r = await send(fd);
      if (r && !r.ok) { setErr(r.error || 'Could not send.'); return; }
      setText(''); setRefs([]); setNames([]); form.current?.reset(); clearReply();
    } catch (e) { setErr((e as Error).message || 'Could not send. Please try again.'); }
  });

  return (
    <form ref={form} action={submit} className="relative">
      {list.length > 0 && (
        <div className="absolute bottom-full left-0 z-20 mb-2 w-full max-w-[380px] border-2 border-[#141414] bg-white py-1 shadow-[5px_5px_0_#5377b6]">
          <p className="px-3 pb-1 pt-1.5 font-mono text-[10px] uppercase tracking-[.16em] text-[#999]">Mention</p>
          {list.map((o, i) => (
            <button key={o.ref} type="button" onMouseDown={e => { e.preventDefault(); pick(o); }} onMouseEnter={() => setHi(i)}
              className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[14px] ${i === hi ? 'bg-[#eef2f9]' : ''}`}>
              <span className="truncate">{o.label}</span><span className="shrink-0 font-mono text-[10px] uppercase tracking-[.12em] text-[#999]">{o.kind}</span>
            </button>
          ))}
        </div>
      )}
      {reply && (
        <div className="mb-2 flex items-start gap-2 border-l-[3px] border-[#5377b6] bg-[#f2f5fb] px-3 py-2">
          <div className="min-w-0 flex-1"><p className="font-mono text-[10px] uppercase tracking-[.14em] text-[#5377b6]">Replying to {reply.who}</p><p className="truncate text-[13px] text-[#555]">{reply.body || 'Attachment'}</p></div>
          <button type="button" onClick={clearReply} className="text-[16px] leading-none text-[#999] hover:text-[#141414]" aria-label="Cancel reply">×</button>
        </div>
      )}
      {refs.length > 0 && <div className="mb-2 flex flex-wrap gap-1.5">{refs.map(r => (
        <span key={r.ref} className="inline-flex items-center gap-1 rounded-full bg-[#dfe6f3] px-2.5 py-1 text-[12px] font-medium text-[#33558f]">@ {r.label}
          <button type="button" onClick={() => setRefs(x => x.filter(y => y.ref !== r.ref))} className="ml-0.5 text-[#33558f]/60 hover:text-[#33558f]" aria-label="Remove">×</button></span>
      ))}</div>}
      <textarea ref={ta} name="body" rows={2} value={text} onChange={e => onChange(e.target.value)} placeholder={placeholder} className={input}
        onKeyDown={e => {
          if (list.length) {
            if (e.key === 'ArrowDown') { e.preventDefault(); setHi(h => (h + 1) % list.length); return; }
            if (e.key === 'ArrowUp') { e.preventDefault(); setHi(h => (h - 1 + list.length) % list.length); return; }
            if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); pick(list[hi]); return; }
            if (e.key === 'Escape') { setQ(null); return; }
          }
          if (e.key === 'Escape' && reply) { clearReply(); return; }
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); form.current?.requestSubmit(); }
        }} />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        {options.length > 0 && <button type="button" onClick={() => { const v = text + (text && !/\s$/.test(text) ? ' @' : '@'); setText(v); setQ(''); ta.current?.focus(); }}
          className="font-mono text-[11px] uppercase tracking-[.14em] text-[#6b6b6b] hover:text-[#141414]">@ Mention</button>}
        <label className="cursor-pointer font-mono text-[11px] uppercase tracking-[.14em] text-[#6b6b6b] hover:text-[#141414]">
          + Attach<input type="file" name="files" accept="image/*,application/pdf" multiple className="hidden" onChange={e => setNames([...(e.target.files || [])].map(f => f.name))} />
        </label>
        {names.length > 0 && <span className="text-[12px] text-[#5377b6]">{names.length} file{names.length > 1 ? 's' : ''}</span>}
        <button disabled={pending} className={`${btn} ml-auto`}>{pending ? 'Sending…' : 'Send'}</button>
      </div>
      {err && <p className="mt-2 text-[14px] text-[#e5322d]">{err}</p>}
    </form>
  );
}

/** quote shown above a reply; tapping it scrolls to the original */
export function Quote({ who, body, dark, onClick }: { who: string; body: string; dark: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`mb-1.5 block w-full border-l-2 px-2 py-1 text-left text-[12px] ${dark ? 'border-white/50 bg-white/10 text-white/80' : 'border-[#5377b6] bg-white/70 text-[#555]'}`}>
      <span className="block font-mono text-[9px] uppercase tracking-[.14em] opacity-80">{who}</span>
      <span className="line-clamp-2">{body || 'Attachment'}</span>
    </button>
  );
}

/** small reply arrow that appears on hover (always visible on touch screens) */
export function ReplyBtn({ onClick, side }: { onClick: () => void; side: 'left' | 'right' }) {
  return (
    <button type="button" onClick={onClick} aria-label="Reply" title="Reply"
      className={`absolute top-1/2 -translate-y-1/2 ${side === 'left' ? '-left-8' : '-right-8'} grid h-7 w-7 place-items-center rounded-full text-[14px] text-[#6b6b6b] opacity-0 transition hover:bg-[#eeebe4] hover:text-[#141414] group-hover:opacity-100 [@media(hover:none)]:opacity-60`}>↩</button>
  );
}

/** highlight the original message briefly */
export const flash = (id: string) => {
  const el = document.getElementById(`msg-${id}`);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.animate([{ outline: '3px solid #5377b6', outlineOffset: '3px' }, { outline: '3px solid transparent', outlineOffset: '3px' }], { duration: 1400 });
};
