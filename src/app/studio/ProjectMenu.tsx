'use client';
import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { goLive, toggleLink, deleteProject, extendSupport } from './actions';

/** ⋯ menu on each project card in the studio */
export default function ProjectMenu({ id, name, link, active, live, open }: { id: string; name: string; link: string; active: boolean; live: boolean; open: boolean }) {
  const [show, setShow] = useState(false), [msg, setMsg] = useState('');
  const [pending, start] = useTransition();
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const off = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setShow(false); };
    document.addEventListener('mousedown', off);
    return () => document.removeEventListener('mousedown', off);
  }, []);
  const run = (fn: () => Promise<unknown>, ask?: string) => {
    if (ask && !confirm(ask)) return;
    start(async () => { await fn(); setShow(false); router.refresh(); });
  };
  const item = 'block w-full px-4 py-2.5 text-left text-[14px] hover:bg-[#f3f1ec] disabled:opacity-40';
  return (
    <div ref={ref} className="relative">
      <button onClick={e => { e.preventDefault(); setShow(!show); }} aria-label="Project options"
        className="grid h-8 w-8 place-items-center rounded-full text-[18px] leading-none text-[#6b6b6b] hover:bg-[#eeebe4] hover:text-[#141414]">⋯</button>
      {show && (
        <div className="absolute right-0 top-9 z-30 w-56 border-2 border-[#141414] bg-white py-1 shadow-[5px_5px_0_#5377b6]">
          <a href={`/studio/project/${id}`} className={item}>Open project</a>
          <button className={item} onClick={() => { navigator.clipboard.writeText(link); setMsg('Copied ✓'); setTimeout(() => setMsg(''), 1200); }}>{msg || 'Copy client link'}</button>
          <a href={link} target="_blank" rel="noreferrer" className={item}>View as client ↗</a>
          <div className="my-1 border-t border-[#eeebe4]" />
          {!live
            ? <button disabled={pending} className={item} onClick={() => run(() => goLive(id), `Mark “${name}” live and start the support period? The client gets an email.`)}>Site is live · start support</button>
            : <button disabled={pending} className={item} onClick={() => run(() => extendSupport(id, 15))}>{open ? 'Extend support +15 days' : 'Reopen link +15 days'}</button>}
          <button disabled={pending} className={item} onClick={() => run(() => toggleLink(id, !active))}>{active ? 'Deactivate link' : 'Activate link'}</button>
          <div className="my-1 border-t border-[#eeebe4]" />
          <button disabled={pending} className={`${item} text-[#e5322d]`} onClick={() => run(() => deleteProject(id), `Delete “${name}” with all its pages, chat and files permanently? This cannot be undone.`)}>Delete project</button>
        </div>
      )}
    </div>
  );
}
