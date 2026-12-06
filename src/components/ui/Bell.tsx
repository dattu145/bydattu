'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { browserClient } from '@/lib/supabase/browser';

export type Notif = { id: string; text: string; sub?: string; href?: string; unread: boolean };

/** In-app notifications: bell with unread count, dropdown, and a toast when something new arrives live.
 *  `topic` (optional) subscribes to realtime pings and refreshes the page. */
export default function Bell({ items, unread, onRead, onPick, topic }: {
  items: Notif[]; unread: number; onRead: () => Promise<unknown>; onPick?: (n: Notif) => void; topic?: string;
}) {
  const [open, setOpen] = useState(false), [toast, setToast] = useState<Notif | null>(null);
  const router = useRouter();
  const seen = useRef<Set<string> | null>(null), box = useRef<HTMLDivElement>(null);

  // toast for items that arrive after the page loaded
  useEffect(() => {
    if (!seen.current) { seen.current = new Set(items.map(i => i.id)); return; }
    const fresh = items.find(i => i.unread && !seen.current!.has(i.id));
    items.forEach(i => seen.current!.add(i.id));
    if (fresh) { setToast(fresh); const t = setTimeout(() => setToast(null), 6000); return () => clearTimeout(t); }
  }, [items]);

  useEffect(() => {
    if (!topic) return;
    const sb = browserClient();
    const ch = sb.channel(topic).on('broadcast', { event: 'refresh' }, () => router.refresh()).subscribe();
    return () => { sb.removeChannel(ch); };
  }, [topic, router]);

  useEffect(() => {
    const off = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', off);
    return () => document.removeEventListener('mousedown', off);
  }, []);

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
          <p className="border-b border-[#eeebe4] px-4 py-2.5 font-mono text-[10px] uppercase tracking-[.18em] text-[#6b6b6b]">Notifications</p>
          <div className="max-h-[60vh] overflow-y-auto">
            {!items.length && <p className="px-4 py-6 text-center text-[14px] text-[#999]">Nothing yet.</p>}
            {items.map(n => (
              <button key={n.id} onClick={() => pick(n)} className={`flex w-full gap-3 border-b border-[#f3f1ec] px-4 py-3 text-left hover:bg-[#f7f5f0] ${n.unread ? 'bg-[#f2f5fb]' : ''}`}>
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.unread ? 'bg-[#e5322d]' : 'bg-transparent'}`} />
                <span className="min-w-0"><span className="block text-[14px] leading-snug">{n.text}</span>{n.sub && <span className="mt-0.5 block font-mono text-[10px] text-[#999]">{n.sub}</span>}</span>
              </button>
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
