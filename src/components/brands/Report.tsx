'use client';
import { useMemo, useState } from 'react';
import { btn } from '@/app/studio/ui';
import { TYPES, delivered, fmt, lastMonths, monthLabel, type Brand, type Metric } from '@/lib/brands';

const pick = 'border border-[#d9d4c9] bg-white px-3 py-2 text-[15px] outline-none focus:border-[#141414]';

function diff(m: Metric, month: string, before: string) {
  const a = m.points[month], b = m.points[before];
  if (a === undefined || b === undefined) return '–';
  const d = m.unit === 'percent' ? a - b : b ? ((a - b) / Math.abs(b)) * 100 : null;
  if (d === null) return '–';
  const n = Math.abs(d).toLocaleString('en-IN', { maximumFractionDigits: 1 });
  return n === '0' ? 'No change' : `${d > 0 ? '▲' : '▼'} ${n}${m.unit === 'percent' ? ' pts' : '%'}`;
}

/** One month, every brand: numbers against the month before, and what was delivered. Prints to a clean PDF. */
export default function Report({ brands, now, client }: { brands: Brand[]; now: string; client: string }) {
  const months = useMemo(() => {
    const has = new Set<string>();
    for (const b of brands) for (const s of b.services) if (s.active) {
      s.entries.filter(delivered).forEach(e => has.add(e.date.slice(0, 7)));
      s.metrics.forEach(m => Object.keys(m.points).forEach(k => has.add(k)));
    }
    return [...has].filter(m => m <= now).sort().reverse();
  }, [brands, now]);
  // the last finished month is usually the one being reported
  const [chosen, setMonth] = useState(''), [only, setOnly] = useState('');
  const month = months.includes(chosen) ? chosen : months.find(m => m < now) || months[0];
  if (!month) return <p className="border border-dashed border-[#cfc9bd] p-8 text-center text-[15px] text-[#555]">The first monthly report appears here once there is work or numbers to show.</p>;
  const before = lastMonths(month, 2)[0];
  const shown = brands.filter(b => !only || b.id === only);
  return (
    <div className="mx-auto max-w-[860px]">
      <div className="mb-5 flex flex-wrap items-center gap-3 print:hidden">
        <select value={month} onChange={e => setMonth(e.target.value)} aria-label="Month" className={pick}>{months.map(m => <option key={m} value={m}>{monthLabel(m, true)}{m === now ? ' (so far)' : ''}</option>)}</select>
        <select value={only} onChange={e => setOnly(e.target.value)} aria-label="Brand" className={`${pick} min-w-0 max-w-[220px]`}><option value="">All brands</option>{brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
        <button onClick={() => window.print()} className={`${btn} sm:ml-auto`}>Print or save as PDF</button>
      </div>
      <div className="border border-[#d9d4c9] bg-white p-5 md:p-9 print:border-0 print:p-0">
        <header className="border-b-2 border-[#141414] pb-5"><h1 className="text-[30px] font-medium leading-tight tracking-[-.03em] md:text-[38px]">{monthLabel(month, true)} report</h1><p className="mt-1 text-[15px] text-[#555]">Prepared for {client} by bydattu{month === now ? '. This month is still in progress.' : ''}</p></header>
        {shown.map(b => {
          const services = b.services.filter(s => s.active).map(s => ({ s, work: s.entries.filter(e => delivered(e) && e.date.startsWith(month)), nums: s.metrics.filter(m => m.points[month] !== undefined) })).filter(x => x.work.length || x.nums.length);
          return (
            <section key={b.id} className="border-b border-[#d9d4c9] py-7 last:border-0">
              <h2 className="mb-4 flex items-center gap-3 text-[24px] font-medium tracking-[-.02em]"><span className="h-4 w-4 rounded-full [print-color-adjust:exact]" style={{ background: b.color }} />{b.name}</h2>
              {!services.length && <p className="text-[15px] text-[#6b6b6b]">Nothing recorded for this month.</p>}
              {services.map(({ s, work, nums }) => (
                <div key={s.id} className="mb-6 last:mb-0">
                  <h3 className="mb-2 text-[17px] font-medium">{s.name}</h3>
                  {nums.length > 0 && <table className="mb-3 w-full text-left text-[15px]"><thead><tr className="border-b border-[#d9d4c9] text-[13px] text-[#6b6b6b]"><th className="py-1.5 font-normal">Number</th><th className="py-1.5 text-right font-normal">{monthLabel(month)}</th><th className="py-1.5 text-right font-normal">{monthLabel(before)}</th><th className="py-1.5 text-right font-normal">Change</th></tr></thead>
                    <tbody>{nums.map(m => <tr key={m.id} className="break-inside-avoid border-b border-[#eeebe4] tabular-nums"><td className="py-2 pr-2">{m.name}</td><td className="py-2 text-right font-medium">{fmt(m.points[month], m.unit)}</td><td className="py-2 pl-2 text-right text-[#555]">{m.points[before] === undefined ? '–' : fmt(m.points[before], m.unit)}</td><td className="py-2 pl-2 text-right text-[#555]">{diff(m, month, before)}</td></tr>)}</tbody></table>}
                  {work.length > 0 && <><p className="mb-1 text-[13px] text-[#6b6b6b]">{work.length} {work.length === 1 ? 'item' : 'items'} delivered</p><ul className="space-y-1 text-[15px]">{[...work].reverse().map(e => <li key={e.id} className="flex break-inside-avoid justify-between gap-4"><span className="min-w-0 [overflow-wrap:anywhere]">{e.link ? <a href={e.link} target="_blank" rel="noreferrer" className="underline decoration-[#bdb7ab] underline-offset-2">{e.title}</a> : e.title}<span className="text-[#6b6b6b]">, {e.rating ? `${e.rating} of 5 stars` : (e.platform || TYPES[e.type])}</span></span><span className="shrink-0 text-[#6b6b6b]">{e.dateLabel.replace(/ \d{4}$/, '')}</span></li>)}</ul></>}
                </div>
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}
