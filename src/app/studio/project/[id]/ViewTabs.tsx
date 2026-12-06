'use client';
import { useEffect, useState, type ReactNode } from 'react';

/** Project / Chat switch: both views are already on the page, so switching is instant (no server round-trip).
 *  The URL keeps ?view=chat so refresh and notification links land on the right tab. */
export default function ViewTabs({ initial, unread, work, chat }: { initial: 'work' | 'chat'; unread: number; work: ReactNode; chat: ReactNode }) {
  const [view, setView] = useState(initial);
  const go = (v: 'work' | 'chat') => {
    setView(v);
    const u = new URL(location.href);
    if (v === 'chat') u.searchParams.set('view', 'chat'); else u.searchParams.delete('view');
    u.hash = '';
    history.replaceState(null, '', u);
  };
  // @mention chips link to #item-… / #requests / #brief: jump back to the project view and scroll there
  useEffect(() => {
    const onHash = () => {
      const id = location.hash.slice(1);
      if (!id || id === 'chat') return;
      setView('work');
      setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  return (
    <>
      <nav className="mb-8 flex gap-1 border-b border-[#d9d4c9]">
        {([['work', 'Project'], ['chat', 'Chat']] as const).map(([v, name]) => (
          <button key={v} type="button" onClick={() => go(v)}
            className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-[15px] ${view === v ? 'border-[#141414] font-medium' : 'border-transparent text-[#6b6b6b] hover:text-[#141414]'}`}>
            {name}{v === 'chat' && unread > 0 && view !== 'chat' && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#e5322d] px-1 text-[11px] text-white">{unread}</span>}
          </button>
        ))}
      </nav>
      <div hidden={view !== 'work'}>{work}</div>
      <div hidden={view !== 'chat'}>{chat}</div>
    </>
  );
}
