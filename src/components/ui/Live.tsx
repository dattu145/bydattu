'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { browserClient } from '@/lib/supabase/browser';
import { scheduleRefresh } from '@/lib/refresh';

/** Listens on a Supabase Realtime broadcast topic and re-renders the page when the server pings it.
 *  Payloads are empty; data is always re-read on the server.
 *  Polls (every 30s) only while the realtime connection is down, and refreshes on return to the tab
 *  only if it was hidden long enough to have missed something. */
export default function Live({ topic }: { topic: string }) {
  const router = useRouter();
  const [on, setOn] = useState(false);
  const live = useRef(false), hiddenAt = useRef(0);
  useEffect(() => {
    const sb = browserClient();
    const refresh = () => scheduleRefresh(() => router.refresh());
    const ch = sb.channel(topic).on('broadcast', { event: 'refresh' }, refresh)
      .subscribe(s => { const ok = s === 'SUBSCRIBED'; if (ok && !live.current && hiddenAt.current) refresh(); live.current = ok; setOn(ok); });
    const poll = setInterval(() => { if (!live.current && document.visibilityState === 'visible') refresh(); }, 30000);
    const vis = () => {
      if (document.visibilityState === 'hidden') { hiddenAt.current = Date.now(); return; }
      // background tabs can drop the socket; catch up if we were away a while or the connection is down
      if (!live.current || Date.now() - hiddenAt.current > 60000) refresh();
    };
    document.addEventListener('visibilitychange', vis);
    return () => { sb.removeChannel(ch); clearInterval(poll); document.removeEventListener('visibilitychange', vis); };
  }, [topic, router]);
  return (
    <span title={on ? 'Live: updates appear instantly' : 'Connecting…'} className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[.18em] text-[#6b6b6b]">
      <span className={`h-[7px] w-[7px] rounded-full ${on ? 'animate-pulse bg-[#2fa24d]' : 'bg-[#bbb]'}`} />{on ? 'Live' : '…'}
    </span>
  );
}
