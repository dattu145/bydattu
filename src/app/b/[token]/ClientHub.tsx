'use client';
import { useEffect, useRef } from 'react';
import Hub from '@/components/brands/Hub';
import Bell, { type Notif } from '@/components/ui/Bell';
import Live from '@/components/ui/Live';
import { Logo } from '@/app/studio/ui';
import type { HubApi, HubData } from '@/lib/brands';
import { clientReadNotifs, clientSend, clientVisit } from './actions';

/** the shared interface with the client's header around it */
export default function ClientHub({ d, api, token, initial, notifs }: { d: HubData; api: HubApi; token: string; initial: string; notifs: Notif[] }) {
  const go = useRef<(ref: string) => void>(() => {});
  useEffect(() => {
    // refresh "last opened" while they are here, so chat emails pause
    const ping = () => { if (document.visibilityState === 'visible') clientVisit(token); };
    ping();
    const t = setInterval(ping, 5 * 60000);
    return () => clearInterval(t);
  }, [token]);
  return (
    <div className="min-h-[100svh] bg-[#f3f1ec] text-[#141414]">
      <Hub d={d} api={api} initial={initial} goRef={f => { go.current = f; }} bar={
        <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-4 px-4 md:px-8">
          <div className="flex min-w-0 items-center gap-4"><Logo /><span className="hidden truncate text-[15px] text-[#555] sm:block">{d.title}</span></div>
          <div className="flex items-center gap-3"><Live topic={`p-${d.spaceId}`} />
            <Bell items={notifs} unread={notifs.filter(n => n.unread).length} onRead={() => clientReadNotifs(token)} onPick={n => go.current(n.href || 'overview')}
              onReply={text => clientSend(token, { body: text, files: [], refs: [], replyTo: null })} /></div>
        </div>
      } />
      <p className="print:hidden pb-10 text-center text-[13px] text-[#6b6b6b]">Private to you. Questions? <a className="text-[#33558f]" href={`mailto:${d.email}`}>{d.email}</a></p>
    </div>
  );
}
