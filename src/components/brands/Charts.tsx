'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { fmt, latest, monthLabel, type Metric, type Unit } from '@/lib/brands';

export type Series = { id: string; name: string; color: string; values: (number | null)[] };

/** clean axis steps: 1, 2, 2.5 or 5 times a power of ten */
function ticks(max: number, whole: boolean) {
  if (max <= 0) return [0, 1];
  const raw = max / 4, p = 10 ** Math.floor(Math.log10(raw));
  let step = [1, 2, 2.5, 5, 10].map(m => m * p).find(s => s >= raw)!;
  if (whole) step = Math.max(1, Math.ceil(step));
  const out = [0];
  while (out[out.length - 1] < max) out.push(Number((out.length * step).toPrecision(12)));
  return out;
}

/** Monthly chart. bars = counts that add up (stacked), lines = measurements compared. One axis, hover or arrow keys to read, table underneath. */
export default function Chart({ title, sub, months, series, unit = 'number', kind, height = 220, extra }: {
  title: string; sub?: string; months: string[]; series: Series[]; unit?: Unit; kind: 'bars' | 'lines'; height?: number; extra?: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(600), [at, setAt] = useState<number | null>(null), [table, setTable] = useState(false);
  useEffect(() => {
    if (!box.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(220, e.contentRect.width)));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, [table]);

  const empty = !series.some(s => s.values.some(v => v !== null && (kind === 'lines' || v !== 0)));
  const totals = months.map((_, i) => series.reduce((a, s) => a + (s.values[i] || 0), 0));
  const all = series.flatMap(s => s.values).filter((v): v is number => v !== null);
  const low = Math.min(0, ...(kind === 'bars' ? [0] : all));
  const up = ticks(Math.max(0, ...(kind === 'bars' ? totals : all)), kind === 'bars');
  const axis = low < 0 ? [...ticks(-low, false).slice(1).reverse().map(v => -v), ...up] : up;
  const min = axis[0], max = axis[axis.length - 1];
  const left = Math.max(...axis.map(v => fmt(v, unit, true).length)) * 7 + 10, right = 12, top = 10, bottom = 24;
  const pw = w - left - right, ph = height - top - bottom, band = pw / months.length;
  const x = (i: number) => left + band * (i + .5), y = (v: number) => top + ph - ((v - min) / (max - min)) * ph;
  const bar = Math.min(24, band * .6), every = Math.ceil(44 / band);
  const move = (px: number) => setAt(Math.max(0, Math.min(months.length - 1, Math.floor((px - left) / band))));
  // lines break where a month has no number
  const path = (vals: (number | null)[]) => vals.map((v, i) => (v === null ? '' : `${i && vals[i - 1] !== null ? 'L' : 'M'}${x(i)},${y(v)}`)).join('');

  return (
    <figure className="min-w-0 border border-[#d9d4c9] bg-white p-4 md:p-5">
      <figcaption className="mb-3 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0"><p className="text-[16px] font-medium tracking-[-.01em]">{title}</p>{sub && <p className="text-[13px] text-[#6b6b6b]">{sub}</p>}</div>
        <div className="flex items-center gap-3">{extra}
          {!empty && <button type="button" onClick={() => setTable(!table)} aria-pressed={table} className="font-mono text-[10px] uppercase tracking-[.14em] text-[#6b6b6b] hover:text-[#141414]">{table ? 'Chart' : 'Table'}</button>}
        </div>
      </figcaption>
      {series.length > 1 && !empty && (
        <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1">{series.map(s => (
          <li key={s.id} className="flex items-center gap-1.5 text-[13px] text-[#555]"><span className={kind === 'bars' ? 'h-2.5 w-2.5 rounded-[2px]' : 'h-[3px] w-4 rounded-full'} style={{ background: s.color }} />{s.name}</li>
        ))}</ul>
      )}
      {empty ? <p className="grid place-items-center border border-dashed border-[#d9d4c9] text-[14px] text-[#6b6b6b]" style={{ height: height * .6 }}>Nothing recorded for this period yet.</p>
        : table ? (
          <div className="overflow-x-auto"><table className="w-full text-left text-[13px]">
            <thead><tr className="border-b border-[#d9d4c9] text-[#6b6b6b]"><th className="py-1.5 pr-4 font-normal">Month</th>{series.map(s => <th key={s.id} className="py-1.5 pr-4 text-right font-normal">{s.name}</th>)}</tr></thead>
            <tbody>{months.map((m, i) => <tr key={m} className="border-b border-[#eeebe4]"><td className="whitespace-nowrap py-1.5 pr-4">{monthLabel(m, true)}</td>{series.map(s => <td key={s.id} className="py-1.5 pr-4 text-right tabular-nums">{s.values[i] === null ? '–' : fmt(s.values[i]!, unit)}</td>)}</tr>)}</tbody>
          </table></div>
        ) : (
          <div ref={box} className="relative">
            <svg width={w} height={height} viewBox={`0 0 ${w} ${height}`} className="block max-w-full touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-[#5377b6]" tabIndex={0} role="img"
              aria-label={`${title}. ${months.length} months. Use arrow keys to read each month, or switch to the table.`}
              onPointerMove={e => move(e.clientX - e.currentTarget.getBoundingClientRect().left)} onPointerDown={e => move(e.clientX - e.currentTarget.getBoundingClientRect().left)}
              onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)} onFocus={e => { if (e.currentTarget.matches(':focus-visible')) setAt(months.length - 1); }}
              onKeyDown={e => {
                const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
                if (d) { e.preventDefault(); setAt(a => Math.max(0, Math.min(months.length - 1, (a ?? months.length) + d))); }
              }}>
              {axis.map(v => <g key={v}><line x1={left} x2={w - right} y1={y(v)} y2={y(v)} stroke={v === 0 ? '#bdb7ab' : '#eeebe4'} /><text x={left - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#6b6b6b" className="tabular-nums">{fmt(v, unit, true)}</text></g>)}
              {months.map((m, i) => (months.length - 1 - i) % every === 0 && <text key={m} x={x(i)} y={height - 6} textAnchor="middle" fontSize="11" fill="#6b6b6b">{monthLabel(m)}</text>)}
              {at !== null && (kind === 'lines' ? <line x1={x(at)} x2={x(at)} y1={top} y2={top + ph} stroke="#bdb7ab" /> : <rect x={x(at) - band / 2} y={top} width={band} height={ph} fill="#f3f1ec" />)}
              {kind === 'bars' ? months.map((m, i) => {
                let base = 0;
                const last = series.reduce((l, s, k) => (s.values[i] ? k : l), -1);
                return series.map((s, k) => {
                  const v = s.values[i] || 0;
                  if (!v) return null;
                  const y0 = y(base), y1 = y(base + v), gap = base ? 2 : 0;
                  base += v;
                  const h = Math.max(1, y0 - y1 - gap), r = k === last ? Math.min(4, h) : 0, l = x(i) - bar / 2;
                  return <path key={m + s.id} fill={s.color} d={`M${l},${y1 + h}V${y1 + r}Q${l},${y1} ${l + r},${y1}H${l + bar - r}Q${l + bar},${y1} ${l + bar},${y1 + r}V${y1 + h}Z`} />;
                });
              }) : series.map(s => {
                const end = s.values.reduce<number>((l, v, i) => (v !== null ? i : l), -1);
                return (
                  <g key={s.id}>
                    <path d={path(s.values)} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
                    {s.values.map((v, i) => v !== null && (i === at || i === end || (s.values[i - 1] ?? null) === null && (s.values[i + 1] ?? null) === null) && <circle key={i} cx={x(i)} cy={y(v)} r="4.5" fill={s.color} stroke="#fff" strokeWidth="2" />)}
                  </g>
                );
              })}
            </svg>
            {at !== null && (
              <div className="pointer-events-none absolute top-0 z-10 min-w-[130px] border border-[#141414] bg-white px-3 py-2 text-[13px] shadow-[3px_3px_0_#141414]"
                style={x(at) > w / 2 ? { right: w - x(at) + 14 } : { left: x(at) + 14 }} role="status">
                <p className="mb-1 text-[12px] text-[#6b6b6b]">{monthLabel(months[at], true)}</p>
                {series.map(s => <p key={s.id} className="flex items-center gap-2 whitespace-nowrap"><span className="h-[3px] w-3 rounded-full" style={{ background: s.color }} /><b className="font-medium">{s.values[at] === null ? 'No data' : fmt(s.values[at]!, unit)}</b><span className="text-[#6b6b6b]">{s.name}</span></p>)}
              </div>
            )}
          </div>
        )}
    </figure>
  );
}

/** tiny trend for a brand card; the full chart is one tap away */
export function Spark({ values, color }: { values: number[]; color: string }) {
  if (values.length < 2) return null;
  const lo = Math.min(...values), hi = Math.max(...values), W = 120, H = 32;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * (W - 8) + 4, H - 4 - ((v - lo) / (hi - lo || 1)) * (H - 8)]);
  const end = pts[pts.length - 1];
  return (
    <svg width={W} height={H} aria-hidden="true" className="shrink-0">
      <polyline points={pts.map(p => p.join(',')).join(' ')} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={end[0]} cy={end[1]} r="3.5" fill={color} />
    </svg>
  );
}

/** latest number with its change. No green/red: whether "up" is good depends on the number (ad spend, for one). */
export function Stat({ m }: { m: Metric }) {
  const l = latest(m);
  if (!l) return null;
  return (
    <div className="min-w-0 border border-[#d9d4c9] bg-white p-4">
      <p className="truncate text-[13px] text-[#6b6b6b]">{m.name}</p>
      <p className="text-[26px] font-medium leading-tight tracking-[-.02em]">{fmt(l.value, m.unit, true)}</p>
      <p className="text-[12px] text-[#6b6b6b]">{change(l)}</p>
    </div>
  );
}
export function change(l: NonNullable<ReturnType<typeof latest>>) {
  if (l.change === null || !l.prev) return monthLabel(l.month, true);
  const n = Math.abs(l.change).toLocaleString('en-IN', { maximumFractionDigits: 1 });
  if (n === '0') return `${monthLabel(l.month)}, same as ${monthLabel(l.prev)}`;
  return `${monthLabel(l.month)}, ${l.change > 0 ? '▲' : '▼'} ${n}${l.pts ? ' pts' : '%'} vs ${monthLabel(l.prev)}`;
}
