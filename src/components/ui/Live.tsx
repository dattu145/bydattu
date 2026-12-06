'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { browserClient } from '@/lib/supabase/browser';

/** Listens on a Supabase Realtime broadcast topic and re-renders the page when the server pings it.
 *  Payloads are empty; data is always re-read on the server. Falls back to polling every 30s. */
export default function Live({ topic }: { topic: string }) {
  const router = useRouter();
  const [on, setOn] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    const sb = browserClient();
    const refresh = () => { clearTimeout(t.current); t.current = setTimeout(() => router.refresh(), 150); };
    const ch = sb.channel(topic).on('broadcast', { event: 'refresh' }, refresh).subscribe(s => setOn(s === 'SUBSCRIBED'));
    const poll = setInterval(() => { if (document.visibilityState === 'visible') router.refresh(); }, 30000);
    const vis = () => { if (document.visibilityState === 'visible') router.refresh(); };
    document.addEventListener('visibilitychange', vis);
    return () => { sb.removeChannel(ch); clearInterval(poll); document.removeEventListener('visibilitychange', vis); };
  }, [topic, router]);
  return (
    <span title={on ? 'Live: updates appear instantly' : 'Connecting…'} className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[.18em] text-[#6b6b6b]">
      <span className={`h-[7px] w-[7px] rounded-full ${on ? 'animate-pulse bg-[#2fa24d]' : 'bg-[#bbb]'}`} />{on ? 'Live' : '…'}
    </span>
  );
}
