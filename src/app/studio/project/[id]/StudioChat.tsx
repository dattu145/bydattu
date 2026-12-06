'use client';
import { useRef, useState, useTransition } from 'react';
import { Att, btn, input } from '../../ui';
import { adminMessage } from '../../actions';

type M = { id: string; author: 'admin' | 'client'; body: string; date: string; refs: { href: string; label: string }[]; seen: boolean; files: { path: string; url: string }[] };

export default function StudioChat({ projectId, messages }: { projectId: string; messages: M[] }) {
  const form = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();
  const [n, setN] = useState(0), [err, setErr] = useState('');
  const send = (fd: FormData) => start(async () => {
    setErr('');
    try { await adminMessage(fd); form.current?.reset(); setN(0); } catch (e) { setErr((e as Error).message); }
  });
  const lastMine = [...messages].reverse().find(m => m.author === 'admin');
  return (
    <div className="border-2 border-[#141414] bg-white shadow-[6px_6px_0_#5377b6]">
      <div className="p-4">
        {!messages.length && <p className="mt-10 text-center text-[14px] text-[#999]">No messages yet. Say hello. The client gets an email if they&apos;re not on the portal.</p>}
        {messages.map((m, i) => (
          <div key={m.id}>{(i === 0 || messages[i - 1].date !== m.date) && <p className="my-4 text-center font-mono text-[10px] uppercase tracking-[.18em] text-[#999]">{m.date}</p>}<div className={`mb-2.5 max-w-[85%] ${m.author === 'admin' ? 'ml-auto text-right' : ''}`}>
            <div className={`inline-block px-4 py-2.5 text-left text-[14px] leading-relaxed ${m.author === 'admin' ? 'bg-[#141414] text-white' : 'bg-[#eef2f9]'}`}>
              {m.body && <p className="whitespace-pre-wrap">{m.body}</p>}
              {m.files.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{m.files.map(f => <Att key={f.path} path={f.path} url={f.url} />)}</div>}
              {m.refs.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{m.refs.map(r => <a key={r.href + r.label} href={r.href} className={`rounded-full px-2.5 py-1 text-[12px] font-medium ${m.author === 'admin' ? 'bg-white/15 text-white' : 'bg-white text-[#33558f] hover:bg-[#dfe6f3]'}`}>@ {r.label} →</a>)}</div>}
            </div>
            {m.id === lastMine?.id && <p className="mt-0.5 font-mono text-[10px] text-[#999]">{m.seen ? 'Seen' : 'Delivered'}</p>}
          </div></div>
        ))}
      </div>
      <form ref={form} action={send} className="border-t border-[#eeebe4] p-3">
        <input type="hidden" name="project_id" value={projectId} />
        <textarea name="body" rows={2} placeholder="Message the client…  (Shift+Enter for a new line)" className={input}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); form.current?.requestSubmit(); } }} />
        <div className="mt-2 flex items-center gap-3">
          <label className="cursor-pointer font-mono text-[11px] uppercase tracking-[.14em] text-[#6b6b6b] hover:text-[#141414]">
            + Attach<input type="file" name="files" accept="image/*,application/pdf" multiple className="hidden" onChange={e => setN(e.target.files?.length || 0)} />
          </label>
          {n > 0 && <span className="text-[12px] text-[#5377b6]">{n} file{n > 1 ? 's' : ''}</span>}
          {err && <span className="text-[12px] text-[#e5322d]">{err}</span>}
          <button disabled={pending} className={`${btn} ml-auto`}>{pending ? 'Sending…' : 'Send'}</button>
        </div>
      </form>
    </div>
  );
}
