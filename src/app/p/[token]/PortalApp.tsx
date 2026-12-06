'use client';
import { useEffect, useRef, useState, useTransition, type ReactNode } from 'react';
import confetti from 'canvas-confetti';
import Live from '@/components/ui/Live';
import Bell, { type Notif } from '@/components/ui/Bell';
import { Att, Card, Eyebrow, Logo, Pill, btn, btnGhost, input, label } from '@/app/studio/ui';
import BriefWizard from './BriefWizard';
import RequestCard from './RequestCard';
import type { BriefData } from '@/lib/brief';
import { readClientNotifs, approveItem, clientComment, clientMessage, answerRequest, recordVisit, markChatSeen, claimPaid } from './actions';

type F = { path: string; url: string };
type Item = { id: string; title: string; kind: string; status: string; description: string | null; preview_url: string | null; media: F[]; due: string | null; thread: { id: string; author: 'admin' | 'client'; body: string; files: F[] }[] };
export type PortalData = {
  token: string; projectId: string; notifs: Notif[]; tab: string; name: string; client: string; support: { until: string; left: number; days: number } | null; first: string; email: string; live: string | null; status: string;
  launch: string | null; hidden: string[];
  brief: BriefData; briefStatus: 'todo' | 'draft' | 'submitted' | 'call'; briefFiles: F[];
  pay: { total: string; paid: string; due: string; note: string | null };
  checkout: { due: string; upiId: string | null; upi: string | null; qr: string | null; svg: string | null; note: string | null; claimed: boolean } | null;
  items: Item[];
  messages: { id: string; author: 'admin' | 'client'; body: string; refs: string[]; date: string; files: F[]; unread: boolean }[];
  requests: { id: string; title: string; description: string | null; due: string | null; status: string; response: string | null; files: F[] }[];
  updates: { id: string; title: string; body: string | null; date: string }[];
};


/* ───────── composer: text + attachments → server action ───────── */
function Composer({ action, hidden, placeholder, cta = 'Send', danger, rows = 2, onSent, enter }: {
  action: (fd: FormData) => Promise<{ ok: boolean; error?: string } | undefined>; hidden?: Record<string, string>; placeholder: string; cta?: string; danger?: boolean; rows?: number; onSent?: () => void; enter?: boolean;
}) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState(''), [names, setNames] = useState<string[]>([]);
  const form = useRef<HTMLFormElement>(null);
  const submit = (fd: FormData) => start(async () => {
    setErr('');
    try {
      const r = await action(fd);
      if (r && !r.ok) { setErr(r.error || 'Could not send.'); return; }
      form.current?.reset(); setNames([]); onSent?.();
    } catch (e) { setErr(String((e as Error).message).includes('Body exceeded') ? 'Files are too large. Keep the total under 4 MB.' : 'Could not send. Please try again.'); }
  });
  return (
    <form ref={form} action={submit}>
      {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <textarea name="body" rows={rows} placeholder={placeholder} className={`${input} ${danger ? 'border-[#e5322d]' : ''}`}
        onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing && (enter ? !e.shiftKey : e.metaKey || e.ctrlKey)) { e.preventDefault(); form.current?.requestSubmit(); } }} />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <label className="cursor-pointer font-mono text-[11px] uppercase tracking-[.14em] text-[#6b6b6b] hover:text-[#141414]">
          + Attach images / PDF
          <input type="file" name="files" accept="image/*,application/pdf" multiple className="hidden" onChange={e => setNames([...(e.target.files || [])].map(f => f.name))} />
        </label>
        {names.length > 0 && <span className="text-[12px] text-[#5377b6]">{names.length} file{names.length > 1 ? 's' : ''} attached</span>}
        <button disabled={pending} className={`${btn} ml-auto`}>{pending ? 'Sending…' : cta}</button>
      </div>
      {err && <p className="mt-2 text-[14px] text-[#e5322d]">{err}</p>}
    </form>
  );
}

const Files = ({ files }: { files: F[] }) => files.length ? <div className="mt-2 flex flex-wrap gap-2">{files.map(f => <Att key={f.path} path={f.path} url={f.url} />)}</div> : null;

/* ───────── one page / feature ───────── */
function ItemCard({ token, item, highlight, focus }: { token: string; item: Item; highlight?: boolean; focus?: boolean }) {
  const [open, setOpen] = useState(!!highlight || !!focus);
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => { if (focus) { setOpen(true); setTimeout(() => el.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120); } }, [focus]);
  const [changes, setChanges] = useState(false);
  const [pending, start] = useTransition();
  const approve = () => start(async () => {
    await approveItem(token, item.id);
    confetti({ particleCount: 90, spread: 70, origin: { y: .7 }, colors: ['#5377b6', '#141414', '#e5322d', '#f3f1ec'] });
  });
  return (
    <div ref={el} className={`bg-white transition ${focus ? 'ring-[3px] ring-[#5377b6] ring-offset-2' : ''} ${highlight ? 'border-2 border-[#141414] shadow-[6px_6px_0_#5377b6]' : 'border border-[#d9d4c9]'}`}>
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 p-4 text-left md:p-5">
        <Pill s={item.status} />
        <span className="min-w-0 flex-1 break-words text-[17px] leading-snug font-medium tracking-[-.02em] md:text-[18px]">{item.title}</span>
        {item.due && item.status !== 'approved' && <span className="hidden font-mono text-[11px] text-[#6b6b6b] sm:inline">Target {item.due}</span>}
        {item.thread.length > 0 && <span className="font-mono text-[11px] text-[#6b6b6b]">{item.thread.length} ✉</span>}
        <span className={`text-[#6b6b6b] transition ${open ? 'rotate-180' : ''}`}>⌄</span>
      </button>
      {open && (
        <div className="border-t border-[#eeebe4] p-4 md:p-5">
          {item.media.length > 0 && (
            <div className={`mb-4 grid gap-3 ${item.media.length > 1 ? 'sm:grid-cols-2' : ''}`}>
              {item.media.map(m => /\.(mp4|webm|mov|m4v)$/i.test(m.path)
                ? <video key={m.path} src={m.url} controls playsInline preload="metadata" className="w-full border border-[#eeebe4] bg-black" />
                : <a key={m.path} href={m.url} target="_blank" rel="noreferrer">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={m.url} alt={item.title} className="max-h-[480px] w-full border border-[#eeebe4] object-cover object-top" /></a>)}
            </div>
          )}
          {item.description && <p className="mb-3 whitespace-pre-wrap text-[15px] leading-relaxed text-[#444]">{item.description}</p>}
          {item.preview_url && <a href={item.preview_url} target="_blank" rel="noreferrer" className={`${btnGhost} mb-4`}>Open this {item.kind} ↗</a>}
          {item.status === 'review' && (
            <div className="mb-5 flex flex-wrap gap-3 border-y border-[#eeebe4] py-4">
              <button onClick={approve} disabled={pending} className={btn}>{pending ? '…' : '✓ Approve'}</button>
              <button onClick={() => setChanges(!changes)} className={`${btnGhost} ${changes ? '!border-[#e5322d] text-[#e5322d]' : ''}`}>Request changes</button>
            </div>
          )}
          {item.thread.map(c => (
            <div key={c.id} className={`mb-3 max-w-[88%] ${c.author === 'client' ? 'ml-auto text-right' : ''}`}>
              <div className={`inline-block px-4 py-2.5 text-left text-[15px] leading-relaxed ${c.author === 'client' ? 'bg-[#141414] text-white' : 'bg-[#eef2f9]'}`}>
                {c.body && <p className="whitespace-pre-wrap">{c.body}</p>}<Files files={c.files} />
              </div>
              <p className="mt-1 font-mono text-[10px] text-[#999]">{c.author === 'client' ? 'You' : 'Dattu'}</p>
            </div>
          ))}
          <div className="mt-3">
            <Composer action={fd => { if (changes) fd.set('changes', '1'); return clientComment(token, fd); }} hidden={{ item_id: item.id }}
              danger={changes} cta={changes ? 'Send change request' : 'Send'} onSent={() => setChanges(false)}
              placeholder={changes ? 'What should change? Be as specific as you like, and attach references…' : 'Comment on this ' + item.kind + '…'} />
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────── chat ───────── */
type Opt = { ref: string; label: string; kind: string };
const mentionOptions = (d: PortalData): Opt[] => [
  ...d.items.map(i => ({ ref: `item:${i.id}`, label: i.title, kind: i.kind === 'feature' ? 'Feature' : 'Page' })),
  ...d.requests.map(r => ({ ref: `req:${r.id}`, label: r.title, kind: 'Needed' })),
  ...(d.hidden.includes('brief') ? [] : [{ ref: 'brief', label: 'Brief', kind: 'Brief' }]),
];

/** chat box with @mentions: type @ to point at a page, feature, request or the brief */
function ChatComposer({ token, options }: { token: string; options: Opt[] }) {
  const [text, setText] = useState(''), [refs, setRefs] = useState<Opt[]>([]);
  const [q, setQ] = useState<string | null>(null), [hi, setHi] = useState(0);
  const [names, setNames] = useState<string[]>([]), [err, setErr] = useState('');
  const [pending, start] = useTransition();
  const ta = useRef<HTMLTextAreaElement>(null), form = useRef<HTMLFormElement>(null);
  const list = q === null ? [] : options.filter(o => !refs.some(r => r.ref === o.ref) && o.label.toLowerCase().includes(q.toLowerCase())).slice(0, 6);

  const onChange = (v: string) => {
    setText(v);
    const pos = ta.current?.selectionStart ?? v.length;
    const m = /(?:^|\s)@([^@\n]{0,30})$/.exec(v.slice(0, pos));
    setQ(m ? m[1] : null); setHi(0);
  };
  const pick = (o: Opt) => {
    const pos = ta.current?.selectionStart ?? text.length;
    const before = text.slice(0, pos).replace(/@([^@\n]{0,30})$/, `@${o.label} `);
    setText(before + text.slice(pos)); setRefs(r => [...r, o]); setQ(null);
    setTimeout(() => ta.current?.focus(), 0);
  };
  const submit = (fd: FormData) => start(async () => {
    setErr('');
    refs.forEach(r => fd.append('ref', r.ref));
    try {
      const r = await clientMessage(token, fd);
      if (r && !r.ok) { setErr(r.error || 'Could not send.'); return; }
      setText(''); setRefs([]); setNames([]); form.current?.reset();
    } catch { setErr('Could not send. Please try again.'); }
  });

  return (
    <form ref={form} action={submit} className="relative">
      {list.length > 0 && (
        <div className="absolute bottom-full left-0 z-20 mb-2 w-full max-w-[380px] border-2 border-[#141414] bg-white py-1 shadow-[5px_5px_0_#5377b6]">
          <p className="px-3 pb-1 pt-1.5 font-mono text-[10px] uppercase tracking-[.16em] text-[#999]">Mention</p>
          {list.map((o, i) => (
            <button key={o.ref} type="button" onMouseDown={e => { e.preventDefault(); pick(o); }} onMouseEnter={() => setHi(i)}
              className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[14px] ${i === hi ? 'bg-[#eef2f9]' : ''}`}>
              <span className="truncate">{o.label}</span><span className="shrink-0 font-mono text-[10px] uppercase tracking-[.12em] text-[#999]">{o.kind}</span>
            </button>
          ))}
        </div>
      )}
      {refs.length > 0 && <div className="mb-2 flex flex-wrap gap-1.5">{refs.map(r => (
        <span key={r.ref} className="inline-flex items-center gap-1 rounded-full bg-[#dfe6f3] px-2.5 py-1 text-[12px] font-medium text-[#33558f]">@ {r.label}
          <button type="button" onClick={() => setRefs(x => x.filter(y => y.ref !== r.ref))} className="ml-0.5 text-[#33558f]/60 hover:text-[#33558f]" aria-label="Remove">×</button></span>
      ))}</div>}
      <textarea ref={ta} name="body" rows={2} value={text} onChange={e => onChange(e.target.value)}
        placeholder="Write a message…  Type @ to mention a page or request"
        className={input}
        onKeyDown={e => {
          if (list.length) {
            if (e.key === 'ArrowDown') { e.preventDefault(); setHi(h => (h + 1) % list.length); return; }
            if (e.key === 'ArrowUp') { e.preventDefault(); setHi(h => (h - 1 + list.length) % list.length); return; }
            if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); pick(list[hi]); return; }
            if (e.key === 'Escape') { setQ(null); return; }
          }
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); form.current?.requestSubmit(); }
        }} />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => { const v = text + (text && !/\s$/.test(text) ? ' @' : '@'); setText(v); setQ(''); ta.current?.focus(); }}
          className="font-mono text-[11px] uppercase tracking-[.14em] text-[#6b6b6b] hover:text-[#141414]">@ Mention</button>
        <label className="cursor-pointer font-mono text-[11px] uppercase tracking-[.14em] text-[#6b6b6b] hover:text-[#141414]">
          + Attach<input type="file" name="files" accept="image/*,application/pdf" multiple className="hidden" onChange={e => setNames([...(e.target.files || [])].map(f => f.name))} />
        </label>
        {names.length > 0 && <span className="text-[12px] text-[#5377b6]">{names.length} file{names.length > 1 ? 's' : ''}</span>}
        <button disabled={pending} className={`${btn} ml-auto`}>{pending ? 'Sending…' : 'Send'}</button>
      </div>
      {err && <p className="mt-2 text-[14px] text-[#e5322d]">{err}</p>}
    </form>
  );
}

function Chat({ d, open }: { d: PortalData; open: (ref: string) => void }) {
  const options = mentionOptions(d);
  const name = (r: string) => options.find(o => o.ref === r)?.label;
  const [day, setDay] = useState('all');
  useEffect(() => { if (d.messages.some(m => m.unread)) markChatSeen(d.token); }, [d.messages, d.token]);
  const dates = [...new Set(d.messages.map(m => m.date))];
  const list = day === 'all' ? d.messages : d.messages.filter(m => m.date === day);
  let last = '';
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eeebe4] px-5 py-3">
        <div><p className="font-medium">Chat with Dattu</p><p className="text-[13px] text-[#6b6b6b]">For anything general. For feedback on a specific page, comment on that page.</p></div>
        {dates.length > 1 && (
          <select value={day} onChange={e => setDay(e.target.value)} className="border border-[#d9d4c9] bg-[#faf9f6] px-3 py-2 text-[13px] outline-none focus:border-[#141414]" aria-label="Filter by date">
            <option value="all">All dates</option>{[...dates].reverse().map(x => <option key={x} value={x}>{x}</option>)}
          </select>
        )}
      </div>
      <div className="px-4 py-4 md:px-5">
        {!d.messages.length && <p className="my-10 text-center text-[#999]">Say hello, or ask anything about the project.</p>}
        {list.map(m => {
          const sep = m.date !== last; last = m.date;
          return (
            <div key={m.id}>
              {sep && <p className="my-4 text-center font-mono text-[10px] uppercase tracking-[.18em] text-[#999]">{m.date}</p>}
              <div className={`mb-2.5 max-w-[85%] ${m.author === 'client' ? 'ml-auto text-right' : ''}`}>
                <div className={`inline-block px-4 py-2.5 text-left text-[15px] leading-relaxed ${m.author === 'client' ? 'bg-[#141414] text-white' : 'bg-[#eef2f9]'}`}>
                  {m.body && <p className="whitespace-pre-wrap">{m.body}</p>}<Files files={m.files} />
                  {m.refs.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{m.refs.map(r => name(r) && (
                    <button key={r} type="button" onClick={() => open(r)} className={`rounded-full px-2.5 py-1 text-[12px] font-medium transition ${m.author === 'client' ? 'bg-white/15 text-white hover:bg-white/25' : 'bg-white text-[#33558f] hover:bg-[#dfe6f3]'}`}>@ {name(r)} →</button>
                  ))}</div>}
                </div>
              </div>
            </div>
          );
        })}
        {day !== 'all' && <button onClick={() => setDay('all')} className="mt-2 font-mono text-[11px] uppercase tracking-[.14em] text-[#5377b6]">Show all dates</button>}
      </div>
      {day === 'all' && <div className="border-t border-[#eeebe4] p-4"><ChatComposer token={d.token} options={options} /></div>}
    </Card>
  );
}

/* ───────── app shell ───────── */
const TABS = ['overview', 'brief', 'pages', 'chat'] as const;
type Tab = (typeof TABS)[number];

export default function PortalApp({ d }: { d: PortalData }) {
  const legacy: Record<string, Tab> = { review: 'pages', requests: 'overview', updates: 'overview' };
  const shown = TABS.filter(t => t === 'overview' || !d.hidden.includes(t));
  const [tab, setTab] = useState<Tab>((shown as readonly string[]).includes(d.tab) ? (d.tab as Tab) : (shown as readonly string[]).includes(legacy[d.tab]) ? legacy[d.tab] : 'overview');
  useEffect(() => { recordVisit(d.token); }, [d.token]);
  const [focus, setFocus] = useState('');
  const go = (t: Tab) => {
    setTab(t);
    const u = new URL(location.href); u.searchParams.set('tab', t); history.replaceState(null, '', u);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const review = d.items.filter(i => i.status === 'review');
  const openReq = d.requests.filter(r => r.status === 'open');
  const unread = d.messages.filter(m => m.unread).length;
  const approved = d.items.filter(i => i.status === 'approved').length;
  const pct = d.items.length ? Math.round((approved / d.items.length) * 100) : 0;
  const briefDue = !d.hidden.includes('brief') && (d.briefStatus === 'todo' || d.briefStatus === 'draft');
  const badge: Partial<Record<Tab, number>> = { overview: openReq.length, brief: briefDue ? 1 : 0, pages: review.length, chat: unread };
  const names: Record<Tab, string> = { overview: 'Overview', brief: 'Brief', pages: 'Pages', chat: 'Chat' };
  const scrollTo = (id: string) => setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);

  const Todo = ({ n, t, sub, to }: { n: number; t: string; sub: string; to: Tab }) => (
    <button onClick={() => go(to)} className="group flex items-center gap-4 border border-[#d9d4c9] bg-white p-4 text-left transition hover:border-[#141414] hover:shadow-[4px_4px_0_#5377b6]">
      <span className="grid h-10 min-w-10 place-items-center rounded-full bg-[#e5322d] px-2 text-[16px] font-medium text-white">{n}</span>
      <span className="min-w-0 flex-1"><span className="block font-medium">{t}</span><span className="block text-[13px] text-[#6b6b6b]">{sub}</span></span>
      <span className="text-[#6b6b6b] transition group-hover:translate-x-1">→</span>
    </button>
  );
  const Section = ({ title, children, sub }: { title: string; sub?: string; children: ReactNode }) => (
    <section><h2 className="text-[26px] font-medium tracking-[-.03em] md:text-[30px]">{title}</h2>{sub && <p className="mb-5 mt-1 text-[15px] text-[#6b6b6b]">{sub}</p>}{!sub && <div className="mb-5" />}{children}</section>
  );

  return (
    <div className="min-h-[100svh] bg-[#f3f1ec] text-[#141414]">
      <header className="sticky top-0 z-20 border-b border-[#e2ded5] bg-[#f3f1ec]/92 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1040px] items-center justify-between px-5 md:h-16 md:px-8">
          <Logo />
          <div className="flex items-center gap-3">
            <Live topic={`p-${d.projectId}`} />
            <Bell items={d.notifs} unread={d.notifs.filter(n => n.unread).length} onRead={() => readClientNotifs(d.token)}
              onPick={n => { if (n.href === 'needed') { go('overview'); setTimeout(() => document.getElementById('needed')?.scrollIntoView({ behavior: 'smooth' }), 150); } else go(n.href as Tab); }} />
          </div>
        </div>
        <nav className="mx-auto flex max-w-[1040px] gap-1 overflow-x-auto px-3 pb-2 md:px-6 [scrollbar-width:none]">
          {shown.map(t => (
            <button key={t} onClick={() => go(t)} className={`relative shrink-0 rounded-full px-4 py-2 text-[14px] transition ${tab === t ? 'bg-[#141414] text-white' : 'text-[#555] hover:bg-[#e8e4dc]'}`}>
              {names[t]}{!!badge[t] && <span className={`ml-1.5 inline-grid h-5 min-w-5 place-items-center rounded-full px-1 text-[11px] font-medium ${tab === t ? 'bg-white text-[#141414]' : 'bg-[#e5322d] text-white'}`}>{badge[t]}</span>}
            </button>
          ))}
        </nav>
      </header>

      <div className="mx-auto max-w-[1040px] px-5 py-8 md:px-8 md:py-12">
        {tab === 'overview' && (<div className="space-y-12">
          <div>
            <Eyebrow>Prepared for {d.client}</Eyebrow>
            <h1 className="text-[38px] font-medium leading-[1.02] tracking-[-.045em] md:text-[60px]">{d.name}<span className="font-light text-[#5377b6]">.</span></h1>
            {d.launch && d.status === 'active' && <p className="mt-3 font-mono text-[12px] uppercase tracking-[.16em] text-[#6b6b6b]">Target launch · {d.launch}</p>}
          </div>

          {d.support && (
            <Card className="p-6 md:p-8">
              <Eyebrow>Your site is live 🎉</Eyebrow>
              <p className="text-[24px] font-medium leading-[1.15] tracking-[-.03em] md:text-[28px]">Support until {d.support.until} <span className="font-light text-[#5377b6]">· {d.support.left} {d.support.left === 1 ? 'day' : 'days'} left</span></p>
              <p className="mt-2 text-[15px] leading-relaxed text-[#555]">For the {d.support.days}-day support period, report any issue or ask for small changes here{d.hidden.includes('chat') ? '' : ' in the chat'}. This link closes when the support period ends.</p>
            </Card>
          )}
          {d.status === 'completed' && (d.checkout ? <Checkout token={d.token} c={d.checkout} /> : <Card className="p-6 md:p-8"><Eyebrow>Project complete</Eyebrow><p className="text-[24px] font-medium tracking-[-.03em]">Everything is delivered. Thank you, {d.first}.</p></Card>)}
          {d.status === 'paid' && <Card className="p-6 md:p-8"><Eyebrow>Delivered</Eyebrow><p className="text-[24px] font-medium tracking-[-.03em]">All done and fully paid. Thank you, {d.first}.</p></Card>}


          {(briefDue || review.length > 0 || openReq.length > 0 || unread > 0) && (
            <div>
              <p className={label}>Waiting on you</p>
              <div className="grid gap-3 md:grid-cols-3">
                {briefDue && <Todo n={1} t={d.briefStatus === 'draft' ? 'Finish your brief' : 'Fill in your brief'} sub="3 minutes, or discuss in person" to="brief" />}
                {review.length > 0 && !d.hidden.includes('pages') && <Todo n={review.length} t={`${review.length === 1 ? 'Item' : 'Items'} to review`} sub="Approve or request changes" to="pages" />}
                {openReq.length > 0 && <button onClick={() => scrollTo('needed')} className="group flex items-center gap-4 border border-[#d9d4c9] bg-white p-4 text-left transition hover:border-[#141414] hover:shadow-[4px_4px_0_#5377b6]"><span className="grid h-10 min-w-10 place-items-center rounded-full bg-[#e5322d] px-2 text-[16px] font-medium text-white">{openReq.length}</span><span className="min-w-0 flex-1"><span className="block font-medium">Needed from you</span><span className="block truncate text-[13px] text-[#6b6b6b]">{openReq[0].title}</span></span><span className="text-[#6b6b6b]">↓</span></button>}
                {unread > 0 && !d.hidden.includes('chat') && <Todo n={unread} t={`New message${unread > 1 ? 's' : ''}`} sub="From Dattu" to="chat" />}
              </div>
            </div>
          )}
          {!briefDue && !review.length && !openReq.length && !unread && d.status === 'active' && !d.support && <p className="border border-dashed border-[#cfc9bd] p-5 text-[15px] text-[#555]">Nothing needs you right now. I&apos;m building, and you&apos;ll get an email when something is ready to review.</p>}

          <div className="grid gap-4 md:grid-cols-3">
            <div className="border border-[#d9d4c9] bg-white p-5 md:col-span-2">
              <div className="mb-2 flex justify-between"><p className={label}>Progress</p><p className="font-mono text-[11px] text-[#6b6b6b]">{approved}/{d.items.length} approved</p></div>
              <p className="mb-3 text-[40px] font-medium leading-none tracking-[-.04em]">{pct}%</p>
              <div className="h-2 bg-[#eeebe4]"><div className="h-full bg-[#5377b6] transition-all duration-700" style={{ width: `${pct}%` }} /></div>
              <button onClick={() => go('pages')} className="mt-4 font-mono text-[11px] uppercase tracking-[.14em] text-[#5377b6]">See all pages →</button>
            </div>
            <div className="flex flex-col gap-3">
              {d.live && <a href={d.live} target="_blank" rel="noreferrer" className={`${btn} w-full py-3.5`}>View live site ↗</a>}
              <div className="flex-1 border border-[#d9d4c9] bg-white p-5 text-[15px]">
                <p className={label}>Payment</p>
                <div className="flex justify-between"><span className="text-[#6b6b6b]">Total</span><span>{d.pay.total}</span></div>
                <div className="flex justify-between"><span className="text-[#6b6b6b]">Paid</span><span>{d.pay.paid}</span></div>
                <div className="mt-1 flex items-start justify-between gap-3 border-t border-[#eeebe4] pt-1 font-medium"><span>Remaining{d.status === 'active' && <span className="block text-[12px] font-normal text-[#888]">after going live</span>}</span><span className="shrink-0">{d.status === 'paid' ? 'Paid ✓' : d.pay.due}</span></div>
              </div>
            </div>
          </div>

          {d.requests.length > 0 && (
            <div id="needed" className="scroll-mt-32">
              <p className={label}>Needed from you</p>
              <p className="mb-4 text-[14px] text-[#6b6b6b]">Things I need from you to keep moving. Reply or upload files on each card and I’m notified right away. Please share passwords on a call, never here.</p>
              <div className="space-y-4">{d.requests.map(r => <RequestCard key={r.id} token={d.token} r={r} />)}</div>
            </div>
          )}
          <div>
            <p className={label}>Updates</p>
            {!d.updates.length ? <p className="text-[#6b6b6b]">No updates yet.</p> : (
            <ol className="border-l border-[#d9d4c9]">{d.updates.map(u => (
              <li key={u.id} className="relative mb-7 pl-5">
                <span className="absolute -left-[4px] top-2 h-[7px] w-[7px] rounded-full bg-[#5377b6]" />
                <p className="font-mono text-[10px] uppercase tracking-[.14em] text-[#999]">{u.date}</p>
                <p className="text-[17px] font-medium">{u.title}</p>
                {u.body && <p className="mt-1 whitespace-pre-wrap text-[15px] leading-relaxed text-[#555]">{u.body}</p>}
              </li>
            ))}</ol>
          )}
          </div>
          <p className="text-[14px] text-[#6b6b6b]">Questions? <button onClick={() => go('chat')} className="text-[#5377b6]">Message me</button> or write to <a className="text-[#5377b6]" href={`mailto:${d.email}`}>{d.email}</a>.</p>
        </div>)}


        {tab === 'pages' && <Section title="Pages & features" sub={`${approved} of ${d.items.length} approved`}>
          {review.length > 0 && <div className="mb-10"><p className={label}>Waiting for your review · {review.length}</p><div className="space-y-5">{review.map(i => <ItemCard key={i.id} token={d.token} item={i} highlight focus={focus === i.id} />)}</div></div>}
          <div className="mb-5 flex flex-wrap gap-2">{['planned', 'building', 'review', 'changes', 'approved'].map(s => { const n = d.items.filter(i => i.status === s).length; return n ? <span key={s} className="flex items-center gap-1.5"><Pill s={s} /><span className="font-mono text-[11px] text-[#6b6b6b]">{n}</span></span> : null; })}</div>
          {d.items.length ? <div className="space-y-3">{d.items.filter(i => i.status !== 'review').map(i => <ItemCard key={i.id} token={d.token} item={i} focus={focus === i.id} />)}</div>
            : <p className="border border-dashed border-[#cfc9bd] p-8 text-center text-[#6b6b6b]">The plan will appear here shortly.</p>}
        </Section>}

        {tab === 'chat' && <Chat d={d} open={ref => {
          if (ref.startsWith('item:')) { setFocus(ref.slice(5)); go('pages'); }
          else if (ref === 'brief') go('brief');
          else { go('overview'); setTimeout(() => document.getElementById('needed')?.scrollIntoView({ behavior: 'smooth' }), 150); }
        }} />}

        {tab === 'brief' && <BriefWizard token={d.token} first={d.first} initial={d.brief} status={d.briefStatus} files={d.briefFiles} />}



        <p className="mt-16 text-center font-mono text-[10px] uppercase tracking-[.2em] text-[#aaa]">Private to your project · bydattu.</p>
      </div>
    </div>
  );
}

/** balance due after closing: QR to scan, a pay button for phones, copy UPI ID, and "I've paid" */
function Checkout({ token, c }: { token: string; c: NonNullable<PortalData['checkout']> }) {
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const [claimed, setClaimed] = useState(c.claimed);
  const hasQr = !!(c.qr || c.svg);
  return (
    <Card className="p-5 sm:p-6 md:p-8">
      <Eyebrow>Project complete · balance due</Eyebrow>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <p className="text-[34px] font-medium leading-none tracking-[-.04em] sm:text-[40px]">{c.due}</p>
          <p className="mt-3 text-[15px] leading-relaxed text-[#555]">{hasQr ? 'Scan the QR with any UPI app (GPay, PhonePe, Paytm), or tap Pay on your phone.' : 'Details to pay the remaining balance are below.'}</p>
          {c.upiId && (
            <div className="mt-4 flex min-w-0 items-center gap-2 border border-[#d9d4c9] bg-[#faf9f6] px-3 py-2">
              <span className="min-w-0 flex-1 truncate font-mono text-[13px]">{c.upiId}</span>
              <button onClick={() => { navigator.clipboard?.writeText(c.upiId!); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="shrink-0 font-mono text-[11px] uppercase tracking-[.12em] text-[#5377b6]">{copied ? 'Copied' : 'Copy'}</button>
            </div>
          )}
          {c.note && <p className="mt-4 whitespace-pre-wrap break-words text-[15px] text-[#444]">{c.note}</p>}
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            {c.upi && <a href={c.upi} className={`${btn} py-3 sm:hidden`}>Pay {c.due} with UPI</a>}
            {claimed
              ? <p className="py-2 text-[14px] text-[#5377b6]">Thanks! I&apos;ll confirm once it reaches me.</p>
              : <button disabled={pending} onClick={() => start(async () => { await claimPaid(token); setClaimed(true); })} className={`${btnGhost} py-3`}>{pending ? 'Sending…' : 'I’ve paid'}</button>}
          </div>
        </div>
        {hasQr && (
          <div className="mx-auto w-full max-w-[220px] shrink-0 border border-[#d9d4c9] bg-white p-3 sm:mx-0 sm:w-[200px]">
            {c.qr ? <img src={c.qr} alt="Payment QR" className="block h-auto w-full" /> : <div className="[&>svg]:block [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: c.svg! }} />}
          </div>
        )}
      </div>
    </Card>
  );
}
