'use client';
/* Studio-only controls. Loaded on demand, so the client link never downloads them; every action also checks the admin session. */
import { useEffect, useRef, useState, useTransition, type ReactNode } from 'react';
import { btn, btnGhost, input, label } from '@/app/studio/ui';
import * as A from '@/app/studio/brands/actions';
import { KINDS, TYPES, defaultType, fmt, type Brand, type Entry, type EntryStatus, type EntryType, type F, type Kind, type Res, type Service, type Unit } from '@/lib/brands';
import { fileName, isImg } from '@/lib/files';
import { uploadFiles } from '@/lib/upload';

const quiet = 'text-[14px] text-[#555] hover:text-[#141414] hover:underline disabled:opacity-40';
const danger = 'text-[14px] text-[#b4261f] hover:underline disabled:opacity-40';

/** run an action, show its error, and do something on success */
function useAct() {
  const [pending, start] = useTransition();
  const [err, setErr] = useState('');
  const act = <T,>(fn: () => Promise<Res<T> | undefined>, then?: (r: T) => void) => start(async () => {
    setErr('');
    try { const r = await fn(); if (r && !r.ok) setErr(r.error); else if (r) then?.(r as T); }
    catch (e) {
      if (String((e as { digest?: string }).digest || '').startsWith('NEXT_REDIRECT')) throw e;
      setErr((e as Error).message || 'Could not save. Please try again.');
    }
  });
  return { pending, act, err: err ? <p role="alert" className="text-[14px] text-[#b4261f]">{err}</p> : null };
}

function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={close} aria-label={title} className="m-auto max-h-[92svh] w-[min(94vw,600px)] overflow-y-auto border-2 border-[#141414] bg-white p-5 text-[#141414] backdrop:bg-[#141414]/40 md:p-6">
      <div className="mb-4 flex items-center justify-between"><h2 className="text-[22px] font-medium tracking-[-.02em]">{title}</h2><button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="px-2 text-[24px] leading-none">×</button></div>
      {children}
    </dialog>
  );
}

/* ── brand ── */

export function BrandEditor({ spaceId, brand, close, saved }: { spaceId: string; brand?: Brand; close: () => void; saved?: (id: string) => void }) {
  const { pending, act, err } = useAct();
  const [name, setName] = useState(brand?.name || ''), [about, setAbout] = useState(brand?.about || ''), [website, setWebsite] = useState(brand?.website || '');
  const [logo, setLogo] = useState<File | null>(null), [drop, setDrop] = useState(false);
  const [kinds, setKinds] = useState<(keyof typeof KINDS)[]>(['posting', 'marketing']);
  const save = () => act(async () => {
    const path = logo ? (await uploadFiles([logo], l => A.workTargets(spaceId, l)))[0] : drop ? null : undefined;
    return A.saveBrand(spaceId, { id: brand?.id, name, about, website, logo: path, kinds });
  }, r => { saved?.(r.id); close(); });
  return (
    <Modal title={brand ? 'Edit brand' : 'Add a brand'} close={close}>
      <form onSubmit={e => { e.preventDefault(); save(); }} className="space-y-4">
        <div><label className={label} htmlFor="b-name">Brand name</label><input id="b-name" required maxLength={80} value={name} onChange={e => setName(e.target.value)} className={input} /></div>
        {!brand && <fieldset><legend className={label}>What you do for this brand</legend><div className="grid gap-2 sm:grid-cols-2">{(Object.keys(KINDS) as (keyof typeof KINDS)[]).map(k => (
          <label key={k} className={`flex cursor-pointer gap-3 border p-3 ${kinds.includes(k) ? 'border-[#141414] bg-[#eef2f9]' : 'border-[#d9d4c9]'}`}><input type="checkbox" checked={kinds.includes(k)} onChange={() => setKinds(kinds.includes(k) ? kinds.filter(x => x !== k) : [...kinds, k])} className="mt-1 accent-[#141414]" /><span><span className="block text-[15px] font-medium">{KINDS[k].name}</span><span className="text-[13px] text-[#6b6b6b]">{KINDS[k].hint}</span></span></label>
        ))}</div><p className="mt-2 text-[13px] text-[#6b6b6b]">You can add or remove these at any time.</p></fieldset>}
        <div><label className={label} htmlFor="b-site">Website</label><input id="b-site" value={website} onChange={e => setWebsite(e.target.value)} placeholder="brand.com" className={input} /></div>
        <div><label className={label} htmlFor="b-about">About</label><textarea id="b-about" rows={2} maxLength={500} value={about} onChange={e => setAbout(e.target.value)} className={input} /></div>
        <div><label className={label} htmlFor="b-logo">Logo</label><input id="b-logo" type="file" accept="image/png,image/jpeg,image/webp,image/avif" onChange={e => setLogo(e.target.files?.[0] || null)} className="text-[14px]" />
          {brand?.logo && !logo && <label className="mt-2 flex gap-2 text-[14px]"><input type="checkbox" checked={drop} onChange={e => setDrop(e.target.checked)} />Remove current logo</label>}</div>
        {err}
        <button disabled={pending} className={btn}>{pending ? 'Saving…' : brand ? 'Save brand' : 'Add brand'}</button>
      </form>
    </Modal>
  );
}

/** edit, remove and restore a brand; add, remove and restore its services */
export function BrandTools({ spaceId, brand, gone }: { spaceId: string; brand: Brand; gone: () => void }) {
  const { pending, act, err } = useAct();
  const [edit, setEdit] = useState(false), [manage, setManage] = useState(false), [custom, setCustom] = useState('');
  const free = (Object.keys(KINDS) as (keyof typeof KINDS)[]).filter(k => !brand.services.some(s => s.name === KINDS[k].name));
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <button onClick={() => setManage(true)} className={btnGhost}>Manage services</button>
        <button onClick={() => setEdit(true)} className={quiet}>Edit brand</button>
        {brand.archived ? (<>
          <button disabled={pending} onClick={() => act(() => A.archiveBrand(spaceId, brand.id, false))} className={quiet}>Restore brand</button>
          <button disabled={pending} onClick={() => confirm(`Delete ${brand.name} for good, with all its work, files and numbers? This can’t be undone.`) && act(() => A.deleteBrand(spaceId, brand.id), gone)} className={danger}>Delete for good</button>
        </>) : <button disabled={pending} onClick={() => confirm(`Remove ${brand.name}? The client stops seeing it. You can restore it later.`) && act(() => A.archiveBrand(spaceId, brand.id, true))} className={quiet}>Remove brand</button>}
      </div>
      {!manage && err}
      {edit && <BrandEditor spaceId={spaceId} brand={brand} close={() => setEdit(false)} />}
      {manage && (
        <Modal title={`Services for ${brand.name}`} close={() => setManage(false)}>
          <ul className="mb-5 border-t border-[#eeebe4]">{brand.services.map(s => (
            <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-[#eeebe4] py-3">
              <span className={`flex-1 text-[16px] ${s.active ? 'font-medium' : 'text-[#6b6b6b]'}`}>{s.name}{!s.active && <span className="text-[13px]"> (removed, client can’t see it)</span>}</span>
              <button disabled={pending} onClick={() => act(() => A.setService(spaceId, s.id, !s.active))} className={quiet}>{s.active ? 'Remove' : 'Bring back'}</button>
              {!s.active && <button disabled={pending} onClick={() => confirm(`Delete ${s.name} for good, with its ${s.entries.length} items and all its numbers?`) && act(() => A.deleteService(spaceId, s.id))} className={danger}>Delete</button>}
            </li>
          ))}{!brand.services.length && <li className="py-3 text-[15px] text-[#6b6b6b]">No services yet. Add the first one below.</li>}</ul>
          <p className={label}>Add a service</p>
          <div className="flex flex-wrap gap-2">{free.map(k => <button key={k} disabled={pending} onClick={() => act(() => A.addService(spaceId, brand.id, k, ''))} className={btnGhost}>+ {KINDS[k].name}</button>)}</div>
          <form onSubmit={e => { e.preventDefault(); act(() => A.addService(spaceId, brand.id, 'custom' as Kind, custom), () => setCustom('')); }} className="mt-3 flex gap-2">
            <input value={custom} onChange={e => setCustom(e.target.value)} maxLength={40} placeholder="Something else, e.g. Photography" aria-label="Custom service name" className={input} /><button disabled={pending || !custom.trim()} className={btn}>Add</button>
          </form>
          <div className="mt-3">{err}</div>
        </Modal>
      )}
    </>
  );
}

/* ── work ── */

export function EntryEditor({ spaceId, service, entry, today, close }: { spaceId: string; service: Service; entry?: Entry; today: string; close: () => void }) {
  const { pending, act, err } = useAct();
  const [v, setV] = useState({
    type: entry?.type || defaultType(service.kind), title: entry?.title || '', body: entry?.body || '', link: entry?.link || '', platform: entry?.platform || '',
    rating: entry?.rating || 5, status: (entry?.status || 'shared') as EntryStatus, date: entry?.date || today, email: false,
  });
  const set = (p: Partial<typeof v>) => setV(o => ({ ...o, ...p }));
  const [kept, setKept] = useState<F[]>(entry?.media || []), [files, setFiles] = useState<File[]>([]), [step, setStep] = useState('');
  const save = () => act(async () => {
    const paths = await uploadFiles(files, l => A.workTargets(spaceId, l), (n, t) => setStep(`Uploading ${n} of ${t}…`));
    setStep('');
    return A.saveEntry(spaceId, { ...v, id: entry?.id, serviceId: service.id, rating: v.type === 'review' ? v.rating : null, add: paths, drop: (entry?.media || []).filter(f => !kept.includes(f)).map(f => f.path) });
  }, close);
  return (
    <Modal title={entry ? 'Edit' : `Add to ${service.name}`} close={close}>
      <form onSubmit={e => { e.preventDefault(); save(); }} className="grid grid-cols-2 gap-4">
        <div><label className={label} htmlFor="e-type">Type</label><select id="e-type" value={v.type} onChange={e => set({ type: e.target.value as EntryType })} className={input}>{Object.entries(TYPES).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></div>
        <div><label className={label} htmlFor="e-date">Date</label><input id="e-date" type="date" required value={v.date} onChange={e => set({ date: e.target.value })} className={input} /></div>
        <div className="col-span-2"><label className={label} htmlFor="e-title">{v.type === 'review' ? 'Customer name' : 'Title'}</label><input id="e-title" required maxLength={200} value={v.title} onChange={e => set({ title: e.target.value })} className={input} /></div>
        {v.type === 'review' && <div><label className={label} htmlFor="e-rate">Stars</label><select id="e-rate" value={v.rating} onChange={e => set({ rating: Number(e.target.value) })} className={input}>{[5, 4, 3, 2, 1].map(n => <option key={n}>{n}</option>)}</select></div>}
        <div className={v.type === 'review' ? '' : 'col-span-2 sm:col-span-1'}><label className={label} htmlFor="e-plat">Platform</label><input id="e-plat" list="platforms" value={v.platform} onChange={e => set({ platform: e.target.value })} placeholder="Instagram" className={input} /><datalist id="platforms">{['Instagram', 'Facebook', 'YouTube', 'LinkedIn', 'Google', 'WhatsApp', 'X', 'Print', 'Website'].map(p => <option key={p} value={p} />)}</datalist></div>
        <div className="col-span-2"><label className={label} htmlFor="e-body">{v.type === 'review' ? 'What they said' : 'Caption, summary or notes'}</label><textarea id="e-body" rows={4} maxLength={5000} value={v.body} onChange={e => set({ body: e.target.value })} className={input} /></div>
        <div className="col-span-2"><label className={label} htmlFor="e-link">Link</label><input id="e-link" value={v.link} onChange={e => set({ link: e.target.value })} placeholder="Post, live page or report URL" className={input} /></div>
        <div className="col-span-2"><label className={label} htmlFor="e-files">Files (images, videos, PDFs, any document up to 50 MB)</label>
          {kept.length > 0 && <ul className="mb-2 flex flex-wrap gap-2">{kept.map(f => <li key={f.path} className="flex items-center gap-2 border border-[#d9d4c9] p-1.5 text-[13px]">{/* eslint-disable-next-line @next/next/no-img-element */}{isImg(f.path) && <img src={f.url} alt="" className="h-9 w-9 object-cover" />}<span className="max-w-[160px] truncate">{fileName(f.path)}</span><button type="button" onClick={() => setKept(kept.filter(k => k !== f))} aria-label={`Remove ${fileName(f.path)}`} className="px-1 text-[16px]">×</button></li>)}</ul>}
          <input id="e-files" type="file" multiple onChange={e => setFiles([...(e.target.files || [])])} className="max-w-full text-[14px]" /></div>
        <div className="col-span-2"><label className={label} htmlFor="e-status">Client sees it as</label><select id="e-status" value={v.status} onChange={e => set({ status: e.target.value as EntryStatus })} className={input}>
          <option value="shared">Done, for their information</option><option value="review">Waiting for their approval</option><option value="draft">Hidden draft</option>
          {(entry?.status === 'approved' || entry?.status === 'changes') && <option value={entry.status}>{entry.status === 'approved' ? 'Approved by client' : 'Changes requested'}</option>}</select></div>
        {v.status !== 'draft' && <label className="col-span-2 flex gap-2 text-[15px]"><input type="checkbox" checked={v.email} onChange={e => set({ email: e.target.checked })} className="accent-[#141414]" />Also email the client about this</label>}
        <div className="col-span-2 space-y-3">{err}<button disabled={pending} className={btn}>{pending ? step || 'Saving…' : entry ? 'Save changes' : 'Add'}</button></div>
      </form>
    </Modal>
  );
}

export function EntryTools({ spaceId, service, entry, today }: { spaceId: string; service: Service; entry: Entry; today: string }) {
  const { pending, act, err } = useAct();
  const [edit, setEdit] = useState(false);
  return (<>
    <button onClick={() => setEdit(true)} className={quiet}>Edit</button>
    <button disabled={pending} onClick={() => confirm(`Delete “${entry.title}” and its files?`) && act(() => A.deleteEntry(spaceId, service.id, entry.id))} className={danger}>Delete</button>{err}
    {edit && <EntryEditor spaceId={spaceId} service={service} entry={entry} today={today} close={() => setEdit(false)} />}
  </>);
}

/* ── numbers ── */

function NumbersEditor({ spaceId, service, today, close }: { spaceId: string; service: Service; today: string; close: () => void }) {
  const { pending, act, err } = useAct();
  const [month, setMonth] = useState(today.slice(0, 7)), [draft, setDraft] = useState<Record<string, string>>({}), [saved, setSaved] = useState(false);
  const [name, setName] = useState(''), [unit, setUnit] = useState<Unit>('number');
  const value = (id: string) => draft[id] ?? String(service.metrics.find(m => m.id === id)?.points[month] ?? '');
  return (
    <Modal title={`${service.name} numbers`} close={close}>
      <form onSubmit={e => { e.preventDefault(); act(() => A.saveNumbers(spaceId, service.id, month, Object.fromEntries(service.metrics.map(m => [m.id, value(m.id)]))), () => { setDraft({}); setSaved(true); }); }}>
        <label className={label} htmlFor="n-month">Month</label><input id="n-month" type="month" required value={month} onChange={e => { setMonth(e.target.value); setDraft({}); setSaved(false); }} className={`${input} mb-4 max-w-[220px]`} />
        {service.metrics.map(m => {
          const past = Object.keys(m.points).filter(k => k < month).sort().pop();
          return (
            <div key={m.id} className="grid grid-cols-[1fr_140px_auto] items-center gap-3 border-t border-[#eeebe4] py-2.5">
              <label htmlFor={m.id} className="min-w-0 text-[15px]">{m.name}{m.unit === 'inr' ? ' (₹)' : m.unit === 'percent' ? ' (%)' : ''}{past && <span className="block text-[12px] text-[#6b6b6b]">Last: {fmt(m.points[past], m.unit)}</span>}</label>
              <input id={m.id} inputMode="decimal" value={value(m.id)} onChange={e => { setDraft({ ...draft, [m.id]: e.target.value }); setSaved(false); }} className={`${input} text-right`} />
              <button type="button" disabled={pending} onClick={() => confirm(`Stop tracking ${m.name} and delete its history?`) && act(() => A.deleteMetric(spaceId, service.id, m.id))} aria-label={`Delete ${m.name}`} className="px-1 text-[18px] text-[#6b6b6b] hover:text-[#b4261f]">×</button>
            </div>
          );
        })}
        {service.metrics.length > 0 ? <div className="mt-3 flex items-center gap-3"><button disabled={pending} className={btn}>{pending ? 'Saving…' : 'Save month'}</button>{saved && <span role="status" className="text-[14px] text-[#555]">Saved. The charts are updated.</span>}</div>
          : <p className="text-[15px] text-[#6b6b6b]">Nothing tracked here yet. Add a number below.</p>}
      </form>
      <form onSubmit={e => { e.preventDefault(); act(() => A.addMetric(spaceId, service.id, name, unit), () => setName('')); }} className="mt-6 border-t border-[#d9d4c9] pt-4">
        <p className={label}>Track another number</p>
        <div className="flex flex-wrap gap-2"><input value={name} onChange={e => setName(e.target.value)} maxLength={40} placeholder="e.g. Store visits" aria-label="Name" className={`${input} !w-auto flex-1`} />
          <select value={unit} onChange={e => setUnit(e.target.value as Unit)} aria-label="Unit" className={`${input} !w-auto`}><option value="number">Number</option><option value="inr">Rupees</option><option value="percent">Percent</option></select><button disabled={pending || !name.trim()} className={btnGhost}>Add</button></div>
      </form>
      <div className="mt-3">{err}</div>
    </Modal>
  );
}

export function ServiceTools({ spaceId, service, today }: { spaceId: string; service: Service; today: string }) {
  const [show, setShow] = useState<'' | 'entry' | 'numbers'>('');
  return (
    <div className="flex flex-wrap gap-2">
      <button onClick={() => setShow('entry')} className={btn}>+ Add {TYPES[defaultType(service.kind)].toLowerCase()}</button>
      <button onClick={() => setShow('numbers')} className={btnGhost}>Update numbers</button>
      {show === 'entry' && <EntryEditor spaceId={spaceId} service={service} today={today} close={() => setShow('')} />}
      {show === 'numbers' && <NumbersEditor spaceId={spaceId} service={service} today={today} close={() => setShow('')} />}
    </div>
  );
}

export function AddBrand({ spaceId, added }: { spaceId: string; added: (id: string) => void }) {
  const [show, setShow] = useState(false);
  return <><button onClick={() => setShow(true)} className={btn}>+ Add brand</button>{show && <BrandEditor spaceId={spaceId} close={() => setShow(false)} saved={added} />}</>;
}
