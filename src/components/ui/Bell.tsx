'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { browserClient } from '@/lib/supabase/browser';
import { scheduleRefresh } from '@/lib/refresh';

/** soft two-note chime, made in the browser (no audio file) */
function chime() {
  try {
    const ac = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    [[880, 0], [1320, 0.12]].forEach(([f, at]) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(ac.destination);
      const s = ac.currentTime + at;
      g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.18, s + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.45);
      o.start(s); o.stop(s + 0.5);
    });
    setTimeout(() => ac.close(), 1000);
  } catch { /* audio unavailable */ }
}

export type Notif = { id: string; text: string; sub?: string; href?: string; unread: boolean; reply?: boolean };

/** In-app notifications: bell with unread count, dropdown, and a toast when something new arrives live.
 *  `topic` (optional) subscribes to realtime pings and refreshes the page. */
export default function Bell({ items, unread, onRead, onPick, topic, onReply }: {
  items: Notif[]; unread: number; onRead: () => Promise<unknown>; onPick?: (n: Notif) => void; topic?: string;
  onReply?: (text: string, id: string) => Promise<unknown>;
}) {
  const [replying, setReplying] = useState(''), [draft, setDraft] = useState(''), [sending, setSending] = useState(false), [sent, setSent] = useState('');
  const [open, setOpen] = useState(false), [toast, setToast] = useState<Notif | null>(null);
  const router = useRouter();
  const [sound, setSound] = useState(true);
  useEffect(() => { setSound(localStorage.getItem('notif-sound') !== 'off'); }, []);
  const toggleSound = () => { const v = !sound; setSound(v); localStorage.setItem('notif-sound', v ? 'on' : 'off'); if (v) chime(); };
  const seen = useRef<Set<string> | null>(null), box = useRef<HTMLDivElement>(null);

  // toast for items that arrive after the page loaded
  useEffect(() => {
    if (!seen.current) { seen.current = new Set(items.map(i => i.id)); return; }
    const fresh = items.find(i => i.unread && !seen.current!.has(i.id));
    items.forEach(i => seen.current!.add(i.id));
    if (fresh) { if (localStorage.getItem('notif-sound') !== 'off') chime(); setToast(fresh); const t = setTimeout(() => setToast(null), 6000); return () => clearTimeout(t); }
  }, [items]);

  useEffect(() => {
    if (!topic) return;
    const sb = browserClient();
    const ch = sb.channel(topic).on('broadcast', { event: 'refresh' }, () => scheduleRefresh(() => router.refresh())).subscribe();
    return () => { sb.removeChannel(ch); };
  }, [topic, router]);

  useEffect(() => {
    const off = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', off);
    return () => document.removeEventListener('mousedown', off);
  }, []);

  const send = async (id: string) => {
    const text = draft.trim(); if (!text || !onReply) return;
    setSending(true);
    const r = await onReply(text, id) as { ok?: boolean; error?: string } | undefined;
    setSending(false);
    if (r && r.ok === false) { alert(r.error || 'Could not send.'); return; }
    setDraft(''); setReplying(''); setSent(id); setTimeout(() => setSent(''), 2500); router.refresh();
  };

  const pick = (n: Notif) => { setOpen(false); setToast(null); onRead().then(() => router.refresh()); if (onPick) onPick(n); else if (n.href) router.push(n.href); };

  return (
    <div ref={box} className="relative">
      <button onClick={() => { setOpen(!open); if (!open && unread) onRead().then(() => router.refresh()); }} aria-label={`Notifications${unread ? `, ${unread} new` : ''}`}
        className="relative grid h-9 w-9 place-items-center rounded-full hover:bg-[#e8e4dc]">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#141414" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
        {unread > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#e5322d] px-1 text-[10px] font-medium text-white">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 top-11 z-40 w-[min(88vw,340px)] border-2 border-[#141414] bg-white shadow-[6px_6px_0_#5377b6]">
          <div className="flex items-center justify-between border-b border-[#eeebe4] px-4 py-2.5">
            <p className="font-mono text-[10px] uppercase tracking-[.18em] text-[#6b6b6b]">Notifications</p>
            <button onClick={toggleSound} aria-pressed={sound} className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[.14em] text-[#6b6b6b] hover:text-[#141414]">
              Sound <span className={`relative h-4 w-7 rounded-full transition ${sound ? 'bg-[#5377b6]' : 'bg-[#d9d4c9]'}`}><span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all ${sound ? 'left-3.5' : 'left-0.5'}`} /></span>
            </button>
          </div>
          <div className="max-h-[60vh] overflow-y-auto">
            {!items.length && <p className="px-4 py-6 text-center text-[14px] text-[#999]">Nothing yet.</p>}
            {items.map(n => (
              <div key={n.id} className={`border-b border-[#f3f1ec] ${n.unread ? 'bg-[#f2f5fb]' : ''}`}>
                <button onClick={() => pick(n)} className="flex w-full gap-3 px-4 py-3 text-left hover:bg-[#f7f5f0]">
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.unread ? 'bg-[#e5322d]' : 'bg-transparent'}`} />
                  <span className="min-w-0"><span className="block whitespace-pre-wrap break-words text-[14px] leading-snug">{n.text}</span>{n.sub && <span className="mt-0.5 block font-mono text-[10px] text-[#999]">{n.sub}</span>}</span>
                </button>
                {n.reply && onReply && (sent === n.id
                  ? <p className="px-9 pb-3 font-mono text-[10px] uppercase tracking-[.14em] text-[#5377b6]">Sent ✓</p>
                  : replying === n.id
                    ? <form onSubmit={e => { e.preventDefault(); send(n.id); }} className="flex gap-2 px-4 pb-3 pl-9">
                        <input autoFocus value={draft} onChange={e => setDraft(e.target.value)} placeholder="Reply…" className="min-w-0 flex-1 border border-[#d9d4c9] bg-white px-2.5 py-1.5 text-[14px] outline-none focus:border-[#141414]" />
                        <button disabled={sending || !draft.trim()} className="shrink-0 rounded-full bg-[#141414] px-3 text-[13px] text-white disabled:opacity-40">{sending ? '…' : 'Send'}</button>
                      </form>
                    : <button onClick={() => { setReplying(n.id); setDraft(''); }} className="px-9 pb-3 font-mono text-[10px] uppercase tracking-[.14em] text-[#5377b6]">↩ Reply</button>)}
              </div>
            ))}
          </div>
        </div>
      )}
      {toast && typeof document !== 'undefined' && createPortal(
        <button onClick={() => pick(toast)} className="fixed bottom-5 right-5 z-[100] flex w-[min(calc(100vw-40px),360px)] items-start gap-3 border-2 border-[#141414] bg-white p-4 text-left shadow-[6px_6px_0_#5377b6] [animation:fadeIn_.25s_ease]">
          <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#e5322d]" />
          <span><span className="block text-[14px] font-medium leading-snug">{toast.text}</span>{toast.sub && <span className="mt-0.5 block font-mono text-[10px] text-[#999]">{toast.sub}</span>}</span>
        </button>, document.body
      )}
    </div>
  );
}
