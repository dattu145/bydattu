'use client';
import { useState, useTransition } from 'react';
import { btn, input, label } from '../../ui';
import { CopyLink } from '../../client-bits';
import { deleteSpace, setSpaceLink, updateSpace } from '../actions';
import type { Res } from '@/lib/brands';

/** the client's single link, their contact details, and closing the workspace */
export default function SpaceSettings({ id, title, link, on, client }: { id: string; title: string; link: string; on: boolean; client: { name: string; email: string; phone: string } }) {
  const [v, setV] = useState({ title, ...client }), [msg, setMsg] = useState('');
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<Res | undefined>, ok = '') => start(async () => { const r = await fn(); setMsg(r && !r.ok ? r.error : ok); });
  const field = (k: keyof typeof v, name: string, type = 'text') => <div><label className={label} htmlFor={`s-${k}`}>{name}</label><input id={`s-${k}`} type={type} value={v[k]} onChange={e => setV({ ...v, [k]: e.target.value })} className={input} /></div>;
  const quiet = 'text-[14px] text-[#555] hover:text-[#141414] hover:underline disabled:opacity-40';
  return (
    <details className="mt-3 border border-[#d9d4c9] bg-white">
      <summary className="cursor-pointer px-4 py-3 text-[15px] font-medium">Client link and settings{!on && <span className="font-normal text-[#b4261f]"> (link is off)</span>}</summary>
      <div className="space-y-5 border-t border-[#eeebe4] p-4">
        <div className={on ? '' : 'opacity-50'}><CopyLink url={link} phone={client.phone} name={client.name} text="here is your private page. All your brands, reports and our chat are in this one link:" /></div>
        <div className="flex flex-wrap gap-5">
          <button disabled={pending} onClick={() => run(() => setSpaceLink(id, on ? 'off' : 'on'))} className={quiet}>{on ? 'Turn link off' : 'Turn link on'}</button>
          <button disabled={pending} onClick={() => confirm('Make a new link? The old one stops working.') && run(() => setSpaceLink(id, 'new'), 'New link ready.')} className={quiet}>Make a new link</button>
        </div>
        <form onSubmit={e => { e.preventDefault(); run(() => updateSpace(id, v), 'Saved.'); }} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {field('title', 'Page title')}{field('name', 'Client name')}{field('email', 'Email', 'email')}{field('phone', 'Phone')}
          <div className="flex flex-wrap items-center gap-4 sm:col-span-2 lg:col-span-4"><button disabled={pending} className={btn}>Save details</button>{msg && <span role="status" className="text-[14px]">{msg}</span>}
            <button type="button" disabled={pending} onClick={() => confirm(`Delete “${title}” with every brand, file, number and message? This can’t be undone.`) && run(() => deleteSpace(id))} className="ml-auto text-[14px] text-[#b4261f] hover:underline">Delete workspace</button></div>
        </form>
        {!client.email && <p className="text-[14px] text-[#6b6b6b]">Add an email so the client hears about messages while they’re away.</p>}
      </div>
    </details>
  );
}
