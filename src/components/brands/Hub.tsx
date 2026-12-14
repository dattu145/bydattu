'use client';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { btnGhost } from '@/app/studio/ui';
import type { Opt } from '@/components/ui/ChatComposer';
import { isImg, isVid, fileName } from '@/lib/files';
import { KINDS, OTHER, PALETTE, TYPES, delivered, fmt, isAudio, lastMonths, latest, perMonth, type Brand, type Entry, type HubApi, type HubData, type Metric, type Service, type Unit } from '@/lib/brands';
import Chart, { Spark, Stat, change, type Series } from './Charts';
import Chat, { FileView } from './Chat';
import EntryCard from './EntryCard';
import Report from './Report';
import Calendar from './Calendar';

const AddBrand = dynamic(() => import('./Editors').then(m => m.AddBrand));
const BrandTools = dynamic(() => import('./Editors').then(m => m.BrandTools));
const ServiceTools = dynamic(() => import('./Editors').then(m => m.ServiceTools));
const EntryTools = dynamic(() => import('./Editors').then(m => m.EntryTools));

/** what is on screen; the same text is used in ?open=, notifications, emails and chat mentions */
type View = { tab: 'overview' | 'chat' | 'files' | 'report' | 'calendar' } | { tab: 'brand'; brand: string; service?: string; entry?: string };
export function readView(ref: string, brands: Brand[]): View {
  const [k, id] = ref.split(':');
  if (k === 'chat' || k === 'files' || k === 'report' || k === 'calendar') return { tab: k };
  for (const b of brands) {
    if (k === 'brand' && b.id === id) return { tab: 'brand', brand: id };
    for (const s of b.services) {
      if (k === 'service' && s.id === id) return { tab: 'brand', brand: b.id, service: id };
      if (k === 'entry' && s.entries.some(e => e.id === id)) return { tab: 'brand', brand: b.id, service: s.id, entry: id };
    }
  }
  return { tab: 'overview' };
}

type Found = { e: Entry; s: Service; b: Brand };
const active = (b: Brand) => b.services.filter(s => s.active);
const rowsOf = (bs: Brand[]): Found[] => bs.flatMap(b => active(b).flatMap(s => s.entries.map(e => ({ e, s, b }))));
const newest = (a: Found, b: Found) => b.e.date.localeCompare(a.e.date);

/** The one interface for both sides. Your client sees exactly this; `admin` adds the editing controls. */
export default function Hub({ d, api, admin, initial, bar, goRef }: {
  d: HubData; api: HubApi; admin?: boolean; initial: string; bar?: ReactNode; goRef?: (go: (ref: string) => void) => void;
}) {
  const [view, setView] = useState<View>(() => readView(initial, d.brands));
  const [range, setRange] = useState<6 | 12 | 24>(6);
  const [about, setAbout] = useState<Opt[]>([]);
  const now = d.today.slice(0, 7);
  const months = useMemo(() => lastMonths(now, range), [now, range]);
  const live = useMemo(() => d.brands.filter(b => !b.archived), [d.brands]);

  const go = useCallback((ref: string) => {
    setView(readView(ref, d.brands));
    const u = new URL(location.href); u.searchParams.set('open', ref); history.replaceState(null, '', u);
    window.scrollTo({ top: 0 });
  }, [d.brands]);
  // a notification can point somewhere else on this same page
  useEffect(() => { setView(readView(initial, d.brands)); }, [initial]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { goRef?.(go); }, [go, goRef]);

  const options = useMemo<Opt[]>(() => [
    ...live.map(b => ({ ref: `brand:${b.id}`, label: b.name, kind: 'Brand' })),
    ...rowsOf(live).filter(x => x.e.status !== 'draft').sort(newest).map(({ e, b }) => ({ ref: `entry:${e.id}`, label: e.title, kind: `${b.name}, ${TYPES[e.type].toLowerCase()}` })),
  ], [live]);
  const discuss = (e: Entry) => { const o = options.find(x => x.ref === `entry:${e.id}`); if (o) setAbout([o]); go('chat'); };
  const card = ({ e, s, b }: Found, where?: string, focus?: boolean) => (
    <EntryCard key={e.id} e={e} where={where} focus={focus} decide={api.decide} discuss={b.archived || !s.active ? undefined : () => discuss(e)}
      tools={admin ? <EntryTools spaceId={d.spaceId} service={s} entry={e} today={d.today} /> : undefined} />
  );

  const brand = view.tab === 'brand' ? d.brands.find(b => b.id === view.brand) : undefined;
  const tab = (on: boolean) => `relative flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-[15px] transition ${on ? 'bg-[#141414] text-white' : 'text-[#444] hover:bg-[#e8e4dc]'}`;
  const rangePick = (
    <div className="flex gap-1" role="group" aria-label="Period">{([6, 12, 24] as const).map(n => <button key={n} onClick={() => setRange(n)} aria-pressed={range === n} className={`rounded-full px-3 py-1.5 text-[13px] ${range === n ? 'bg-[#dfe6f3] font-medium text-[#33558f]' : 'text-[#555] hover:bg-[#e8e4dc]'}`}>{n} months</button>)}</div>
  );

  return (
    <div className="min-h-[60svh]">
      <div className={`sticky z-10 print:hidden border-b border-[#e2ded5] bg-[#f3f1ec] ${admin ? 'top-16' : 'top-0'}`}>
        {bar}
        <nav aria-label="Sections" className="mx-auto flex max-w-[1200px] gap-1 overflow-x-auto px-3 py-2 md:px-6 [scrollbar-width:none]">
          <button className={tab(view.tab === 'overview')} onClick={() => go('overview')}>Overview</button>
          <button className={tab(view.tab === 'chat')} onClick={() => go('chat')}>Chat{d.unread > 0 && view.tab !== 'chat' && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#d42a25] px-1 text-[12px] text-white" aria-label={`${d.unread} unread`}>{d.unread}</span>}</button>
          <button className={tab(view.tab === 'report')} onClick={() => go('report')}>Reports</button>
          <button className={tab(view.tab === 'calendar')} onClick={() => go('calendar')}>Calendar</button>
          <button className={tab(view.tab === 'files')} onClick={() => go('files')}>Files</button>
          {d.brands.map(b => <button key={b.id} className={`${tab(brand?.id === b.id)} ${b.archived ? 'opacity-60' : ''}`} onClick={() => go(`brand:${b.id}`)}><span className="h-2.5 w-2.5 rounded-full" style={{ background: b.color }} />{b.name}{b.archived && ' (removed)'}</button>)}
        </nav>
      </div>

      <div className="mx-auto max-w-[1200px] px-4 py-6 md:px-8 md:py-9">
        {view.tab === 'overview' && <Overview d={d} live={live} months={months} rangePick={rangePick} go={go} card={card} add={admin ? <AddBrand spaceId={d.spaceId} added={id => go(`brand:${id}`)} /> : null} admin={admin} />}
        {brand && view.tab === 'brand' && <BrandView key={brand.id} brand={brand} view={view} months={months} rangePick={rangePick} go={go} card={card} d={d} admin={admin} />}
        {view.tab === 'brand' && !brand && <p className="text-[16px]">This brand is no longer here. <button onClick={() => go('overview')} className="text-[#33558f] underline">Go to the overview</button></p>}
        {view.tab === 'chat' && <Chat d={d} api={api} them={admin ? d.client : 'Dattu'} height={admin ? 'h-[calc(100svh-365px)]' : 'h-[calc(100svh-210px)]'} options={options} about={about} setAbout={setAbout} open={go} />}
        {view.tab === 'report' && <Report brands={live} now={now} client={d.client} />}
        {view.tab === 'calendar' && <Calendar brands={live} today={d.today} go={go} admin={admin} />}
        {view.tab === 'files' && <Files d={d} />}
      </div>
    </div>
  );
}

const H2 = ({ children }: { children: ReactNode }) => <h2 className="text-[22px] font-medium tracking-[-.02em] md:text-[25px]">{children}</h2>;
const Empty = ({ children }: { children: ReactNode }) => <p className="border border-dashed border-[#cfc9bd] p-8 text-center text-[15px] text-[#555]">{children}</p>;
const LogoMark = ({ b, size }: { b: Brand; size: string }) => (b.logo
  // eslint-disable-next-line @next/next/no-img-element
  ? <img src={b.logo.url} alt="" className={`${size} shrink-0 border border-[#eeebe4] bg-white object-contain`} />
  : <span className={`${size} grid shrink-0 place-items-center text-[20px] font-medium text-white`} style={{ background: b.color }} aria-hidden="true">{b.name.slice(0, 1).toUpperCase()}</span>);

/** the number a brand card leads with: the first tracked one that has history */
const headline = (b: Brand): Metric | undefined => {
  const ms = active(b).flatMap(s => s.metrics).filter(m => Object.keys(m.points).length);
  return ms.find(m => Object.keys(m.points).length > 1) || ms[0];
};

/* ── all brands together ── */

type CardFn = (x: Found, where?: string, focus?: boolean) => ReactNode;
function Overview({ d, live, months, rangePick, go, card, add, admin }: {
  d: HubData; live: Brand[]; months: string[]; rangePick: ReactNode; go: (r: string) => void; card: CardFn; add: ReactNode; admin?: boolean;
}) {
  // numbers brands can be compared on: the same number in the same service
  const measures = useMemo(() => {
    const out = new Map<string, { label: string; unit: Unit; by: Map<string, Metric> }>();
    for (const b of live) for (const s of active(b)) for (const m of s.metrics) {
      if (!Object.keys(m.points).length) continue;
      const key = `${s.name}|${m.name}|${m.unit}`.toLowerCase();
      if (!out.has(key)) out.set(key, { label: `${m.name} (${s.name})`, unit: m.unit, by: new Map() });
      out.get(key)!.by.set(b.id, m);
    }
    return out;
  }, [live]);
  const [key, setKey] = useState('work');
  const pick = measures.get(key);
  const all = rowsOf(live);
  const waiting = all.filter(x => x.e.status === 'review').sort(newest), changes = all.filter(x => x.e.status === 'changes').sort(newest);
  const done = all.filter(x => delivered(x.e)).sort(newest);
  const thisMonth = done.filter(x => x.e.date.startsWith(d.today.slice(0, 7))).length;

  let series: Series[];
  if (pick) series = live.filter(b => pick.by.has(b.id)).map(b => ({ id: b.id, name: b.name, color: b.color, values: months.map(m => pick.by.get(b.id)!.points[m] ?? null) }));
  else {
    // brands beyond the colour palette are counted together
    const rest = live.filter(b => b.slot >= PALETTE.length);
    const count = (bs: Brand[]) => perMonth(rowsOf(bs).map(x => x.e), months);
    series = live.filter(b => b.slot < PALETTE.length).map(b => ({ id: b.id, name: b.name, color: b.color, values: count([b]) }));
    if (rest.length) series.push({ id: 'rest', name: 'Other brands', color: OTHER, values: count(rest) });
  }

  if (!live.length) return <div className="space-y-5"><Empty>{admin ? 'Add the first brand to get started. The client sees it as soon as you do.' : 'Your brands will appear here shortly. You can already say hello in the chat.'}</Empty><div className="text-center">{add}</div></div>;
  return (
    <div className="space-y-10">
      {waiting.length > 0 && (
        <section><div className="mb-4"><H2>{admin ? 'Waiting for the client' : 'Waiting for your approval'}</H2></div><div className="grid items-start gap-4 md:grid-cols-2">{waiting.map(x => card(x, x.b.name))}</div></section>
      )}
      {admin && changes.length > 0 && <section><div className="mb-4"><H2>Changes requested</H2></div><div className="grid items-start gap-4 md:grid-cols-2">{changes.map(x => card(x, x.b.name))}</div></section>}

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><H2>How all brands are doing</H2>{rangePick}</div>
        <Chart title={pick ? pick.label : 'Work delivered each month'} sub={pick ? 'Each line is a brand' : `${thisMonth} ${thisMonth === 1 ? 'item' : 'items'} so far this month`} months={months} series={series} unit={pick?.unit} kind={pick ? 'lines' : 'bars'} height={280}
          extra={measures.size > 0 && <select value={pick ? key : 'work'} onChange={e => setKey(e.target.value)} aria-label="Compare brands by" className="max-w-[220px] border border-[#d9d4c9] bg-[#faf9f6] px-2 py-1.5 text-[14px]"><option value="work">Work delivered</option>{[...measures].map(([k, m]) => <option key={k} value={k}>{m.label}</option>)}</select>} />
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><H2>Brands</H2>{add}</div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{live.map(b => {
          const m = headline(b), l = m && latest(m), n = rowsOf([b]).filter(x => delivered(x.e)).length;
          return (
            <button key={b.id} onClick={() => go(`brand:${b.id}`)} className="flex min-w-0 flex-col border border-[#d9d4c9] bg-white p-5 text-left transition hover:border-[#141414] hover:shadow-[5px_5px_0_#5377b6]">
              <span className="flex w-full items-center gap-3"><LogoMark b={b} size="h-11 w-11" /><span className="min-w-0"><span className="block truncate text-[18px] font-medium tracking-[-.01em]">{b.name}</span><span className="block truncate text-[13px] text-[#6b6b6b]">{active(b).map(s => s.name).join(', ') || 'No services yet'}</span></span></span>
              {m && l ? <span className="mt-5 flex w-full items-end justify-between gap-3"><span className="min-w-0"><span className="block text-[13px] text-[#6b6b6b]">{m.name}</span><span className="block text-[28px] font-medium leading-tight tracking-[-.02em]">{fmt(l.value, m.unit, true)}</span><span className="block text-[12px] text-[#6b6b6b]">{change(l)}</span></span><Spark color={b.color} values={Object.keys(m.points).sort().slice(-12).map(k => m.points[k])} /></span>
                : <span className="mt-5 block"><span className="block text-[13px] text-[#6b6b6b]">Work delivered</span><span className="block text-[28px] font-medium leading-tight">{n}</span></span>}
            </button>
          );
        })}</div>
      </section>

      {done.length > 0 && <section><div className="mb-4"><H2>Latest work</H2></div><div className="grid items-start gap-4 md:grid-cols-2">{done.slice(0, 6).map(x => card(x, x.b.name))}</div></section>}
    </div>
  );
}

/* ── one brand, and one service inside it ── */

function ServiceCharts({ s, color, months, full }: { s: Service; color: string; months: string[]; full?: boolean }) {
  const ms = s.metrics.filter(m => Object.keys(m.points).length);
  const work = <Chart key="work" title={full ? 'Work delivered each month' : s.name} sub={full ? undefined : 'Work delivered each month'} months={months} kind="bars" height={200} series={[{ id: s.id, name: 'Delivered', color, values: perMonth(s.entries, months) }]} />;
  const line = (m: Metric) => <Chart key={m.id} title={full ? m.name : s.name} sub={full ? undefined : m.name} months={months} kind="lines" unit={m.unit} height={200} series={[{ id: m.id, name: m.name, color, values: months.map(x => m.points[x] ?? null) }]} />;
  if (full) return <div className="grid gap-4 md:grid-cols-2">{ms.map(line)}{work}</div>;
  return ms[0] ? line(ms[0]) : work;
}

function BrandView({ brand: b, view, months, rangePick, go, card, d, admin }: {
  brand: Brand; view: Extract<View, { tab: 'brand' }>; months: string[]; rangePick: ReactNode; go: (r: string) => void; card: CardFn; d: HubData; admin?: boolean;
}) {
  const [limit, setLimit] = useState(12);
  const services = active(b), s = b.services.find(x => x.id === view.service && (x.active || admin));
  const found = (s ? s.entries.map(e => ({ e, s, b })) : rowsOf([b])).sort(newest);
  // a linked item is always on the page, however old it is
  const show = Math.max(limit, view.entry ? found.findIndex(x => x.e.id === view.entry) + 1 : 0);
  const ratings = found.filter(x => x.e.rating && delivered(x.e)).map(x => x.e.rating!);
  const stats = (s ? [s] : services).flatMap(x => x.metrics).filter(m => latest(m));
  const chip = (on: boolean) => `shrink-0 border-b-2 px-1 pb-2 text-[16px] ${on ? 'border-[#141414] font-medium' : 'border-transparent text-[#555] hover:text-[#141414]'}`;
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start gap-4">
        <LogoMark b={b} size="h-14 w-14" />
        <div className="min-w-0 flex-1"><h1 className="text-[32px] font-medium leading-[1.1] tracking-[-.03em] [overflow-wrap:anywhere] md:text-[42px]">{b.name}</h1>
          {b.about && <p className="mt-1 max-w-[65ch] text-[15px] leading-relaxed text-[#555]">{b.about}</p>}
          {b.website && <a href={b.website} target="_blank" rel="noreferrer" className="text-[15px] text-[#33558f] hover:underline">{b.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')} ↗</a>}</div>
      </div>
      {admin && <div className="mb-6"><BrandTools spaceId={d.spaceId} brand={b} gone={() => go('overview')} /></div>}

      <nav aria-label="Services" className="mb-7 flex gap-6 overflow-x-auto border-b border-[#d9d4c9] [scrollbar-width:none]">
        <button className={chip(!s)} onClick={() => go(`brand:${b.id}`)}>Performance</button>
        {services.map(x => <button key={x.id} className={chip(s?.id === x.id)} onClick={() => go(`service:${x.id}`)}>{x.name}</button>)}
      </nav>

      {!services.length && !s ? <Empty>{admin ? 'No services yet. Use “Manage services” to add branding, marketing, posting or a website.' : 'Work for this brand will appear here shortly.'}</Empty> : (
        <div className="space-y-9">
          <section>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">{s && admin ? <ServiceTools spaceId={d.spaceId} service={s} today={d.today} /> : <H2>{s ? s.name : 'Performance'}</H2>}{rangePick}</div>
            {(stats.length > 0 || ratings.length > 0) && <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">{stats.map(m => <Stat key={m.id} m={m} />)}
              {ratings.length > 0 && <div className="border border-[#d9d4c9] bg-white p-4"><p className="text-[13px] text-[#6b6b6b]">Customer reviews</p><p className="text-[26px] font-medium leading-tight tracking-[-.02em]">{(ratings.reduce((a, r) => a + r, 0) / ratings.length).toFixed(1)} of 5</p><p className="text-[12px] text-[#6b6b6b]">{ratings.length} {ratings.length === 1 ? 'review' : 'reviews'}</p></div>}</div>}
            {s ? <ServiceCharts s={s} color={b.color} months={months} full />
              : <div className="grid gap-4 md:grid-cols-2">{services.map(x => <div key={x.id} className="min-w-0"><ServiceCharts s={x} color={b.color} months={months} /><button onClick={() => go(`service:${x.id}`)} className="mt-2 text-[14px] text-[#33558f] hover:underline">See all of {x.name.toLowerCase()} →</button></div>)}</div>}
          </section>
          <section>
            <div className="mb-4"><H2>{s ? 'All work' : 'Latest work'}</H2></div>
            {found.length ? <div className="grid items-start gap-4 md:grid-cols-2">{found.slice(0, show).map(x => card(x, s ? undefined : x.s.name, x.e.id === view.entry))}</div>
              : <Empty>{admin && s ? `Nothing here yet. Add the first ${s.kind === 'custom' ? 'update' : TYPES[KINDS[s.kind].entry].toLowerCase()} above.` : admin ? 'Open a service above to add work.' : 'Nothing here yet.'}</Empty>}
            {found.length > show && <div className="mt-5 text-center"><button onClick={() => setLimit(show + 24)} className={btnGhost}>Show more</button></div>}
          </section>
        </div>
      )}
    </div>
  );
}

/* ── everything shared in the chat ── */

function Files({ d }: { d: HubData }) {
  const media = d.files.filter(f => isImg(f.path) || isVid(f.path)), voice = d.files.filter(f => isAudio(f.path));
  const docs = d.files.filter(f => !media.includes(f) && !voice.includes(f));
  if (!d.files.length) return <Empty>Photos, documents and voice notes sent in the chat are collected here.</Empty>;
  const who = (f: HubData['files'][number]) => `${f.mine ? 'You' : 'Them'}, ${f.day}`;
  return (
    <div className="space-y-10">
      {docs.length > 0 && <section><div className="mb-4"><H2>Documents</H2></div><ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">{docs.map(f => <li key={f.path} className="min-w-0"><FileView f={f} /><p className="mt-1 text-[12px] text-[#6b6b6b]">{who(f)}</p></li>)}</ul></section>}
      {media.length > 0 && <section><div className="mb-4"><H2>Photos and videos</H2></div><ul className="grid grid-cols-2 gap-3 md:grid-cols-4">{media.map(f => <li key={f.path} className="min-w-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {isImg(f.path) ? <a href={f.url} target="_blank" rel="noreferrer"><img src={f.url} alt={fileName(f.path)} loading="lazy" className="aspect-square w-full border border-[#eeebe4] object-cover" /></a> : <video src={f.url} controls playsInline preload="metadata" className="aspect-square w-full bg-black object-contain" />}
        <p className="mt-1 flex justify-between gap-2 text-[12px] text-[#6b6b6b]"><span className="truncate">{who(f)}</span><a href={f.dl} className="text-[#33558f] hover:underline">Download</a></p></li>)}</ul></section>}
      {voice.length > 0 && <section><div className="mb-4"><H2>Voice notes</H2></div><ul className="space-y-3">{voice.map(f => <li key={f.path}><FileView f={f} /><p className="mt-1 text-[12px] text-[#6b6b6b]">{who(f)}</p></li>)}</ul></section>}
    </div>
  );
}
