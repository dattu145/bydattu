'use client';
import { useActionState, useState } from 'react';
import { btn, input, label } from '../ui';
import { createSpace } from './actions';

export default function NewSpace({ clients }: { clients: { id: string; name: string; company: string | null }[] }) {
  const [state, action, pending] = useActionState(createSpace, undefined);
  const [who, setWho] = useState('');
  return (
    <form action={action} className="grid gap-4 border border-[#d9d4c9] bg-white p-5 sm:grid-cols-2">
      <div className="sm:col-span-2"><label className={label} htmlFor="c-who">Client</label><select id="c-who" name="client_id" value={who} onChange={e => setWho(e.target.value)} className={input}><option value="">New client</option>{clients.map(c => <option key={c.id} value={c.id}>{c.name}{c.company ? ` (${c.company})` : ''}</option>)}</select></div>
      {!who && (<>
        <div className="sm:col-span-2"><label className={label} htmlFor="c-name">Name</label><input id="c-name" name="name" required className={input} /></div>
        <div><label className={label} htmlFor="c-email">Email</label><input id="c-email" name="email" type="email" className={input} /></div>
        <div><label className={label} htmlFor="c-phone">Phone</label><input id="c-phone" name="phone" type="tel" className={input} /></div>
      </>)}
      <div className="sm:col-span-2"><label className={label} htmlFor="c-title">Page title (optional)</label><input id="c-title" name="title" placeholder="Shown to the client. Uses their name if empty" className={input} /></div>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2"><button disabled={pending} className={btn}>{pending ? 'Creating…' : 'Create and open'}</button>{state && !state.ok && <p role="alert" className="text-[14px] text-[#b4261f]">{state.error}</p>}</div>
    </form>
  );
}
