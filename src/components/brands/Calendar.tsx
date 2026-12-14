'use client';
import { useState } from 'react';
import { monthLabel, type Brand, type Entry } from '@/lib/brands';

const STATE: Record<Entry['status'], string> = { draft: 'Draft', review: 'Needs approval', changes: 'Changes requested', approved: 'Approved', shared: 'Done' };
const say = (e: Entry) => (e.upcoming && (e.status === 'shared' || e.status === 'approved') ? (e.status === 'approved' ? 'Approved, planned' : 'Planned') : STATE[e.status]);
const move = (m: string, by: number) => { const [y, n] = m.split('-').map(Number); return new Date(Date.UTC(y, n - 1 + by, 1)).toISOString().slice(0, 7); };

/** what went out and what is coming, across every brand: a month grid on a computer, a day list on a phone */
export default function Calendar({ brands, today, go, admin }: { brands: Brand[]; today: string; go: (ref: string) => void; admin?: boolean }) {
  const [month, setMonth] = useState(today.slice(0, 7));
  const items = brands.flatMap(b => b.services.filter(s => s.active).flatMap(s => s.entries.filter(e => e.date.startsWith(month)).map(e => ({ e, b }))));
  const [y, m] = month.split('-').map(Number);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate(), lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7; // weeks start on Monday
  const key = (d: number) => `${month}-${String(d).padStart(2, '0')}`;
  const on = (d: number) => items.filter(x => x.e.date === key(d));
  const nav = 'grid h-10 w-10 place-items-center rounded-full border border-[#d9d4c9] bg-white text-[18px] hover:border-[#141414]';
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2 className="text-[22px] font-medium tracking-[-.02em] md:text-[25px]" aria-live="polite">{monthLabel(month, true)}</h2>
        <div className="ml-auto flex items-center gap-2">{month !== today.slice(0, 7) && <button onClick={() => setMonth(today.slice(0, 7))} className="px-3 py-2 text-[14px] text-[#33558f] hover:underline">This month</button>}
          <button onClick={() => setMonth(move(month, -1))} aria-label="Previous month" className={nav}>‹</button><button onClick={() => setMonth(move(month, 1))} aria-label="Next month" className={nav}>›</button></div>
      </div>
      <div className="hidden grid-cols-7 border-l border-t border-[#d9d4c9] md:grid">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => <div key={d} className="border-b border-r border-[#d9d4c9] px-2 py-1.5 text-[13px] text-[#6b6b6b]">{d}</div>)}
        {Array.from({ length: Math.ceil((lead + days) / 7) * 7 }, (_, i) => {
          const d = i - lead + 1, real = d > 0 && d <= days, isToday = real && key(d) === today;
          return (
            <div key={i} className={`min-h-[108px] min-w-0 border-b border-r border-[#d9d4c9] p-1.5 ${real ? 'bg-white' : ''}`}>
              {real && <><p className={`mb-1 grid h-6 w-6 place-items-center rounded-full text-[13px] ${isToday ? 'bg-[#141414] text-white' : 'text-[#555]'}`}>{d}</p>
                {on(d).map(({ e, b }) => <button key={e.id} onClick={() => go(`entry:${e.id}`)} title={`${b.name}: ${e.title}`} className="mb-1 block w-full border-l-[3px] bg-[#f7f5f0] px-1.5 py-1 text-left hover:bg-[#e8e4dc]" style={{ borderColor: b.color }}><span className="block truncate text-[13px]">{e.title}</span><span className="block truncate text-[11px] text-[#6b6b6b]">{b.name}, {say(e).toLowerCase()}</span></button>)}</>}
            </div>
          );
        })}
      </div>
      <ul className="space-y-5 md:hidden">{Array.from({ length: days }, (_, i) => i + 1).filter(d => on(d).length).map(d => (
        <li key={d}><p className="mb-2 text-[14px] text-[#555]">{d} {monthLabel(month)}{key(d) === today ? ', today' : ''}</p>
          {on(d).map(({ e, b }) => <button key={e.id} onClick={() => go(`entry:${e.id}`)} className="mb-2 block w-full border border-l-4 border-[#d9d4c9] bg-white p-3 text-left" style={{ borderLeftColor: b.color }}><span className="block text-[16px] [overflow-wrap:anywhere]">{e.title}</span><span className="text-[13px] text-[#6b6b6b]">{b.name}, {say(e).toLowerCase()}</span></button>)}</li>
      ))}</ul>
      {!items.length && <p className="mt-5 text-center text-[15px] text-[#555]">{admin ? 'Nothing this month. Add work with a future date and it shows here as planned.' : 'Nothing planned for this month yet.'}</p>}
    </div>
  );
}
