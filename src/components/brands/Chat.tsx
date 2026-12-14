'use client';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { btn } from '@/app/studio/ui';
import { Quote, ReplyBtn, flash, type Opt } from '@/components/ui/ChatComposer';
import { isImg, isVid, fileName, extOf } from '@/lib/files';
import { isAudio, type F, type HubApi, type HubData, type Msg } from '@/lib/brands';
import { uploadFiles } from '@/lib/upload';

/** one shared file: photo, video, voice note or document */
export function FileView({ f, dark }: { f: F; dark?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (isImg(f.path)) return <a href={f.url} target="_blank" rel="noreferrer"><img src={f.url} alt={fileName(f.path)} loading="lazy" className="max-h-64 max-w-full object-contain" /></a>;
  if (isVid(f.path)) return <video src={f.url} controls playsInline preload="metadata" className="max-h-64 max-w-full bg-black" />;
  if (isAudio(f.path)) return <audio src={f.url} controls preload="metadata" className="h-10 w-[240px] max-w-full" />;
  return (
    <a href={f.dl} className={`flex max-w-full items-center gap-3 border px-3 py-2 ${dark ? 'border-white/25 hover:bg-white/10' : 'border-[#cfd8e8] bg-white hover:border-[#141414]'}`}>
      <span className="grid h-9 w-9 shrink-0 place-items-center bg-[#5377b6] font-mono text-[10px] text-white">{extOf(f.path)}</span>
      <span className="min-w-0"><span className="block truncate text-[14px]">{fileName(f.path)}</span><span className="block text-[12px] opacity-70">Download</span></span>
    </a>
  );
}

/** plain text with web links made tappable */
const Text = ({ body }: { body: string }) => (
  <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{body.split(/(https?:\/\/[^\s<>"]+[^\s<>".,!?)\]])/g).map((t, i) => (i % 2 ? <a key={i} href={t} target="_blank" rel="noreferrer" className="underline underline-offset-2">{t}</a> : t))}</p>
);

/** voice note: tap to record, tap to stop. m4a first, because iPhones play it */
function useRecorder(done: (f: File) => void, fail: (m: string) => void) {
  const rec = useRef<MediaRecorder | null>(null), keep = useRef(true);
  const [secs, setSecs] = useState<number | null>(null);
  useEffect(() => {
    if (secs === null) return;
    const t = setTimeout(() => setSecs(secs + 1), 1000);
    return () => clearTimeout(t);
  }, [secs]);
  useEffect(() => () => { keep.current = false; if (rec.current?.state === 'recording') rec.current.stop(); }, []);
  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm'].find(t => MediaRecorder.isTypeSupported(t));
      const r = new MediaRecorder(stream, type ? { mimeType: type } : undefined), parts: Blob[] = [];
      r.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
      r.onstop = () => {
        stream.getTracks().forEach(t => t.stop()); setSecs(null);
        if (!keep.current || !parts.length) return;
        const mime = r.mimeType.split(';')[0], ext = mime === 'audio/mp4' ? 'm4a' : mime === 'audio/ogg' ? 'ogg' : 'weba';
        done(new File(parts, `voice-note-${new Date().toTimeString().slice(0, 5).replace(':', '')}.${ext}`, { type: mime }));
      };
      keep.current = true; rec.current = r; r.start(); setSecs(0);
    } catch { fail('The microphone isn’t available. Allow it in your browser settings and try again.'); }
  };
  const stop = (save: boolean) => { keep.current = save; rec.current?.stop(); };
  return { secs, start, stop };
}

export default function Chat({ d, api, them, height, options, about, setAbout, open }: {
  d: HubData; api: HubApi; them: string; height: string; options: Opt[]; about: Opt[]; setAbout: (o: Opt[]) => void; open: (ref: string) => void;
}) {
  const [all, setAll] = useState(d.messages), [more, setMore] = useState(d.more);
  const [found, setFound] = useState<{ q: string; messages: Msg[] } | null>(null), [term, setTerm] = useState('');
  const [text, setText] = useState(''), [files, setFiles] = useState<File[]>([]), [reply, setReply] = useState<Msg | null>(null);
  const [busy, setBusy] = useState(''), [err, setErr] = useState(''), [pick, setPick] = useState<string | null>(null), [drag, setDrag] = useState(false);
  const scroll = useRef<HTMLDivElement>(null), ta = useRef<HTMLTextAreaElement>(null), keepAt = useRef<number | null>(null), stick = useRef(true);
  const fail = (e: unknown) => setErr((e as Error).message || 'Could not send. Please try again.');

  // the server sends the newest page; keep everything already loaded and let newer copies win
  useEffect(() => {
    setAll(prev => [...new Map([...prev, ...d.messages].map(m => [m.id, m])).values()].sort((a, b) => a.at.localeCompare(b.at)));
  }, [d.messages]);
  useEffect(() => {
    const read = () => { if (d.unread && document.visibilityState === 'visible') api.seen(); };
    read(); document.addEventListener('visibilitychange', read);
    return () => document.removeEventListener('visibilitychange', read);
  }, [d.unread, api]);
  // open at the newest message and stay there, unless the reader has scrolled up
  useLayoutEffect(() => {
    const el = scroll.current; if (!el || found) return;
    if (keepAt.current !== null) { el.scrollTop = el.scrollHeight - keepAt.current; keepAt.current = null; }
    else if (stick.current) el.scrollTop = el.scrollHeight;
  }, [all, found]);

  const older = async () => {
    setErr('');
    const r = await api.history({ before: all[0]?.at });
    if (!r.ok) return setErr(r.error);
    keepAt.current = scroll.current ? scroll.current.scrollHeight - scroll.current.scrollTop : null;
    setMore(r.more); setAll(prev => [...r.messages.filter(m => !prev.some(p => p.id === m.id)), ...prev]);
  };
  const search = async () => {
    const q = term.trim(); if (!q) return setFound(null);
    const r = await api.history({ search: q });
    if (r.ok) setFound({ q, messages: r.messages }); else setErr(r.error);
  };
  const send = async (extra: File[] = []) => {
    const list = [...files, ...extra];
    if (busy || (!text.trim() && !list.length)) return;
    setErr(''); setBusy('Sending…');
    try {
      const paths = await uploadFiles(list, api.targets, (n, t) => setBusy(`Uploading ${n} of ${t}…`));
      setBusy('Sending…');
      const r = await api.send({ body: text, files: paths, refs: about.map(o => o.ref), replyTo: reply?.id || null });
      if (!r.ok) throw new Error(r.error);
      stick.current = true; setText(''); setFiles([]); setReply(null); setAbout([]); setFound(null); setTerm('');
    } catch (e) { fail(e); setFiles(list); }
    setBusy('');
  };
  const remove = async (id: string) => {
    if (!confirm('Delete this message for everyone?')) return;
    const r = await api.remove(id);
    if (!r.ok) return setErr(r.error);
    setAll(p => p.map(m => (m.id === id ? { ...m, deleted: true, body: '', files: [], refs: [] } : m)));
  };
  const rec = useRecorder(f => send([f]), setErr);
  // copy first: a FileList empties itself as soon as its input is reset
  const add = (l: FileList | null) => { const fresh = [...(l || [])]; if (fresh.length) setFiles(p => [...p, ...fresh].slice(0, 20)); };
  const choices = useMemo(() => (pick === null ? [] : options.filter(o => !about.some(a => a.ref === o.ref) && o.label.toLowerCase().includes(pick.toLowerCase())).slice(0, 30)), [pick, options, about]);
  const lastMine = [...all].reverse().find(m => m.mine && !m.deleted)?.id;
  const shown = found ? found.messages : all;
  const tool = 'grid h-10 w-10 shrink-0 place-items-center rounded-full text-[#555] transition hover:bg-[#eeebe4] hover:text-[#141414] disabled:opacity-40';

  return (
    <div className={`relative mx-auto flex min-h-[420px] max-w-[860px] flex-col border-2 border-[#141414] bg-white shadow-[6px_6px_0_#5377b6] ${height}`}
      onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDrag(false); }}
      onDrop={e => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files); }}>
      {drag && <div className="pointer-events-none absolute inset-0 z-30 grid place-items-center bg-[#eef2f9]/95 text-[18px] font-medium">Drop files to attach them</div>}
      <form onSubmit={e => { e.preventDefault(); search(); }} className="flex items-center gap-3 border-b border-[#eeebe4] px-4 py-2.5">
        <p className="min-w-0 flex-1 truncate font-medium">{them}</p>
        <input value={term} onChange={e => { setTerm(e.target.value); if (!e.target.value) setFound(null); }} type="search" placeholder="Search messages" aria-label="Search messages"
          className="w-[46%] max-w-[240px] border border-[#d9d4c9] bg-[#faf9f6] px-3 py-1.5 text-[16px] outline-none focus:border-[#141414] md:text-[14px]" />
      </form>

      <div ref={scroll} onScroll={e => { const t = e.currentTarget; stick.current = t.scrollHeight - t.scrollTop - t.clientHeight < 80; }} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-4 md:px-10">
        {found && <p className="mb-3 text-center text-[13px] text-[#6b6b6b]">{found.messages.length ? `Messages with “${found.q}”` : `Nothing found for “${found.q}”`}. <button onClick={() => { setFound(null); setTerm(''); }} className="text-[#33558f] underline">Back to chat</button></p>}
        {!found && more && <p className="mb-3 text-center"><button onClick={older} className="rounded-full border border-[#d9d4c9] px-4 py-1.5 text-[13px] hover:border-[#141414]">Show older messages</button></p>}
        {!shown.length && !found && <p className="mt-16 text-center text-[15px] text-[#6b6b6b]">No messages yet. Say hello, send a file, or record a voice note.</p>}
        {shown.map((m, i) => (
          <div key={m.id}>
            {(i === 0 || shown[i - 1].day !== m.day) && <p className="my-4 text-center text-[12px] text-[#6b6b6b]">{m.day}</p>}
            <div className={`mb-2 flex max-w-[84%] ${m.mine ? 'ml-auto justify-end' : ''}`}>
              <div id={`msg-${m.id}`} className={`group relative min-w-0 px-3.5 py-2 text-[15px] leading-relaxed ${m.deleted ? 'border border-dashed border-[#cfc9bd] text-[#6b6b6b]' : m.mine ? 'bg-[#141414] text-white' : 'bg-[#eef2f9]'}`}>
                {m.deleted ? <p className="text-[14px] italic">Message deleted</p> : (<>
                  <ReplyBtn side={m.mine ? 'left' : 'right'} onClick={() => { setReply(m); ta.current?.focus(); }} />
                  {m.reply && <Quote who={m.reply.mine ? 'You' : them} body={m.reply.body} dark={m.mine} onClick={() => flash(m.reply!.id)} />}
                  {m.body && <Text body={m.body} />}
                  {m.files.length > 0 && <div className="my-1 flex flex-col gap-2">{m.files.map(f => <FileView key={f.path} f={f} dark={m.mine} />)}</div>}
                  <Refs refs={m.refs} options={options} dark={m.mine} open={open} />
                </>)}
                <p className={`mt-0.5 flex items-center justify-end gap-2 text-[11px] ${m.mine && !m.deleted ? 'text-white/65' : 'text-[#6b6b6b]'}`}>
                  {m.mine && !m.deleted && <button onClick={() => remove(m.id)} className="opacity-0 hover:underline focus:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">Delete</button>}
                  {m.time}{m.id === lastMine && <span>{m.seen ? 'Seen' : 'Sent'}</span>}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="relative border-t border-[#eeebe4] p-3">
        {pick !== null && (
          <div className="absolute bottom-full left-3 z-20 mb-2 flex max-h-[320px] w-[min(360px,calc(100%-24px))] flex-col border-2 border-[#141414] bg-white shadow-[5px_5px_0_#5377b6]">
            <input autoFocus value={pick} onChange={e => setPick(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') setPick(null); }} placeholder="Which brand, post or report?" className="border-b border-[#eeebe4] px-3 py-2.5 text-[16px] outline-none md:text-[14px]" />
            <div className="overflow-y-auto">{choices.map(o => <button key={o.ref} type="button" onClick={() => { setAbout([...about, o]); setPick(null); ta.current?.focus(); }} className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-[14px] hover:bg-[#eef2f9]"><span className="truncate">{o.label}</span><span className="shrink-0 text-[12px] text-[#6b6b6b]">{o.kind}</span></button>)}
              {!choices.length && <p className="px-3 py-4 text-[14px] text-[#6b6b6b]">Nothing matches.</p>}</div>
          </div>
        )}
        {reply && <div className="mb-2 flex items-start gap-2 border-l-[3px] border-[#5377b6] bg-[#f2f5fb] px-3 py-2"><div className="min-w-0 flex-1"><p className="text-[12px] text-[#33558f]">Replying to {reply.mine ? 'yourself' : them}</p><p className="truncate text-[13px] text-[#555]">{reply.body || 'Attachment'}</p></div><button onClick={() => setReply(null)} aria-label="Cancel reply" className="px-1 text-[18px] leading-none text-[#6b6b6b]">×</button></div>}
        {(about.length > 0 || files.length > 0) && <div className="mb-2 flex flex-wrap gap-1.5">
          {about.map(o => <Chip key={o.ref} onRemove={() => setAbout(about.filter(a => a.ref !== o.ref))}>About {o.label}</Chip>)}
          {files.map((f, i) => <Chip key={i} onRemove={() => setFiles(files.filter((_, k) => k !== i))}>{f.name}</Chip>)}
        </div>}
        {rec.secs !== null ? (
          <div className="flex items-center gap-3 py-1" role="status"><span className="h-3 w-3 animate-pulse rounded-full bg-[#e5322d]" /><span className="flex-1 text-[15px]">Recording {Math.floor(rec.secs / 60)}:{String(rec.secs % 60).padStart(2, '0')}</span>
            <button onClick={() => rec.stop(false)} className="px-3 py-2 text-[14px] text-[#6b6b6b] hover:text-[#141414]">Cancel</button><button onClick={() => rec.stop(true)} className={btn}>Send voice note</button></div>
        ) : (
          <div className="flex items-end gap-1">
            <label className={`${tool} cursor-pointer focus-within:ring-2 focus-within:ring-[#5377b6]`} title="Attach files"><Icon d="M21 11.5l-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8l8.9-8.9a3.7 3.7 0 0 1 5.2 5.2l-8.9 8.9a1.8 1.8 0 0 1-2.6-2.6l8-8" /><input type="file" multiple aria-label="Attach files" className="sr-only" onChange={e => { add(e.target.files); e.target.value = ''; }} /></label>
            <button type="button" onClick={() => setPick(pick === null ? '' : null)} className={tool} title="Link a brand or a piece of work" aria-label="Link a brand or a piece of work"><span className="text-[19px] leading-none">@</span></button>
            <textarea ref={ta} value={text} rows={Math.min(5, text.split('\n').length)} onChange={e => setText(e.target.value)} placeholder="Message" aria-label="Message" maxLength={5000}
              onPaste={e => { if (e.clipboardData.files.length) { e.preventDefault(); add(e.clipboardData.files); } }}
              // on phones Enter makes a new line, as in any chat app
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia('(hover: hover)').matches) { e.preventDefault(); send(); } }}
              className="min-w-0 flex-1 resize-none border border-[#d9d4c9] bg-[#faf9f6] px-3 py-2 text-[16px] leading-snug outline-none focus:border-[#141414] focus:bg-white" />
            {text.trim() || files.length || busy ? <button onClick={() => send()} disabled={!!busy} className={`${btn} ml-1 whitespace-nowrap`}>{busy || 'Send'}</button>
              : <button type="button" onClick={rec.start} className={tool} title="Record a voice note" aria-label="Record a voice note"><Icon d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3" /></button>}
          </div>
        )}
        {err && <p role="alert" className="mt-2 text-[14px] text-[#b4261f]">{err}</p>}
      </div>
    </div>
  );
}

const Icon = ({ d }: { d: string }) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const Chip = ({ children, onRemove }: { children: ReactNode; onRemove: () => void }) => (
  <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-[#dfe6f3] px-3 py-1 text-[13px] text-[#33558f]"><span className="truncate">{children}</span><button type="button" onClick={onRemove} aria-label="Remove" className="pl-1 text-[16px] leading-none">×</button></span>
);
const Refs = ({ refs, options, dark, open }: { refs: string[]; options: Opt[]; dark: boolean; open: (r: string) => void }) => {
  const known = refs.map(r => options.find(o => o.ref === r)).filter((o): o is Opt => !!o);
  return known.length ? <div className="mt-1.5 flex flex-wrap gap-1.5">{known.map(o => <button key={o.ref} onClick={() => open(o.ref)} className={`max-w-full truncate rounded-full px-2.5 py-1 text-[12px] font-medium ${dark ? 'bg-white/15 hover:bg-white/25' : 'bg-white text-[#33558f] hover:bg-[#dfe6f3]'}`}>{o.label} →</button>)}</div> : null;
};
