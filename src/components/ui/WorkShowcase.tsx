'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { PROJECTS, mediaFor, siteHref, siteLabel, type Project } from '@/content/site';

/** brands with something to show, in PROJECTS order */
const LIST = PROJECTS.filter(p => { const m = mediaFor(p.slug); return m.videos.length + m.images.length > 0; });
const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.round(s % 60)).padStart(2, '0')}`;

/* Swarm build: a crew of multiplayer cursors drags out the site's first frame block by block,
   then the real recording takes over and plays. Restarts on every brand change. */
const CREW = [
  { name: 'layout', c: '#5377b6' }, { name: 'ink', c: '#141414' }, { name: 'color', c: '#e0795b' },
  { name: 'type', c: '#6aa37a' }, { name: 'motion', c: '#d9a441' },
];
// x, y, w, h in % of the stage: nav, hero, visual, cards
const BLOCKS = [[0, 0, 28, 11], [28, 0, 72, 11], [0, 11, 58, 30], [58, 11, 42, 49], [0, 41, 58, 19], [0, 60, 25, 40], [25, 60, 25, 40], [50, 60, 25, 40], [75, 60, 25, 40]];
const STEP = .26, TRAVEL = .42, DRAG = .5, FILL = .4;
const BUILD = (BLOCKS.length - 1) * STEP + TRAVEL + DRAG + FILL + .3;
const ease = (x: number) => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
const clamp = (x: number) => Math.max(0, Math.min(1, x));

function Compare({ p }: { p: Project }) {
  const m = mediaFor(p.slug), lead = m.videos[0];
  const frame = lead?.poster ?? m.images[0]?.src;
  const stage = useRef<HTMLDivElement>(null), vid = useRef<HTMLVideoElement>(null);
  const imgs = useRef<(HTMLDivElement | null)[]>([]), lines = useRef<(HTMLDivElement | null)[]>([]), curs = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => {
    const t0 = performance.now() / 1000;
    const pos = CREW.map((_, i) => ({ x: 10 + i * 20, y: 110 }));
    let raf = 0, played = false;
    const v = vid.current; if (v) { v.pause(); v.currentTime = 0; v.style.opacity = '0'; }
    const loop = () => {
      const t = performance.now() / 1000 - t0;
      const task: ({ x: number; y: number } | null)[] = CREW.map(() => null);
      BLOCKS.forEach(([bx, by, bw, bh], j) => {
        const who = j % CREW.length, t1 = t - j * STEP;
        const g = ease(clamp((t1 - TRAVEL) / DRAG)), f = clamp((t1 - TRAVEL - DRAG) / FILL);
        const w = bw * g, h = bh * g;
        if (t1 >= 0 && t1 < TRAVEL) task[who] = { x: bx, y: by };
        else if (t1 >= TRAVEL && t1 < TRAVEL + DRAG) task[who] = { x: bx + w, y: by + h };
        else if (t1 >= TRAVEL + DRAG && t1 < TRAVEL + DRAG + FILL) task[who] = { x: bx + bw / 2 + Math.cos(t1 * 16) * 2, y: by + bh / 2 + Math.sin(t1 * 16) * 3 };
        const inset = `inset(${by}% ${100 - bx - w}% ${100 - by - h}% ${bx}%)`;
        const im = imgs.current[j]; if (im) { im.style.clipPath = inset; im.style.opacity = String(f); }
        const ln = lines.current[j];
        if (ln) {
          Object.assign(ln.style, { left: bx + '%', top: by + '%', width: w + '%', height: h + '%', borderColor: CREW[who].c, opacity: String(g > 0 ? 1 - f * .85 : 0) });
          ln.style.background = `repeating-linear-gradient(135deg, ${CREW[who].c}33 0 2px, transparent 2px 9px)`;
        }
      });
      const done = t > BUILD;
      CREW.forEach((_, i) => {
        const el = curs.current[i], p = pos[i]; if (!el) return;
        const tk = done ? { x: 15 + i * 18, y: 118 } : task[i] ?? { x: 20 + i * 15 + Math.sin(t * 1.3 + i) * 6, y: 70 + Math.cos(t * 1.1 + i * 2) * 8 };
        p.x += (tk.x - p.x) * .14; p.y += (tk.y - p.y) * .14;
        el.style.left = p.x + '%'; el.style.top = p.y + '%';
      });
      if (done && v && !played) { played = true; v.style.opacity = '1'; v.play().catch(() => {}); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [p.slug]);
  if (!frame) return null;
  return (
    <div ref={stage} className="relative w-full aspect-video overflow-hidden rounded-[26px] bg-[#ebe8e1] select-none">
      <div className="absolute inset-0 opacity-60" style={{ backgroundImage: 'linear-gradient(rgba(20,20,20,.07) 1px, transparent 1px), linear-gradient(90deg, rgba(20,20,20,.07) 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
      {BLOCKS.map((_, j) => <div key={'l' + j} ref={el => { lines.current[j] = el; }} className="absolute border-[1.5px] rounded-[6px]" style={{ opacity: 0 }} />)}
      {BLOCKS.map((_, j) => <div key={'i' + j} ref={el => { imgs.current[j] = el; }} className="absolute inset-0" style={{ opacity: 0, clipPath: 'inset(50%)' }}><img src={frame} alt="" className="h-full w-full object-cover" /></div>)}
      {lead && <video ref={vid} key={lead.src} src={lead.src} muted loop playsInline preload="auto" className="absolute inset-0 h-full w-full object-cover transition-opacity duration-700" style={{ opacity: 0 }} />}
      {CREW.map((c, i) => (
        <div key={c.name} ref={el => { curs.current[i] = el; }} className="absolute pointer-events-none z-10" style={{ left: '50%', top: '110%' }}>
          <svg width="18" height="20" viewBox="0 0 18 20" className="drop-shadow"><path d="M1 1l15 7-6.5 2L7 18z" fill={c.c} stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" /></svg>
          <span className="absolute left-4 top-4 rounded-full px-2 py-0.5 mono text-[9px] uppercase tracking-[.12em] text-white whitespace-nowrap" style={{ background: c.c }}>{c.name}</span>
        </div>
      ))}
      <span className="absolute right-5 bottom-5 z-20 rounded-full bg-[#141414]/60 backdrop-blur px-4 py-2 text-[13px] text-white flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#5377b6] animate-pulse" />{p.title}</span>
    </div>
  );
}

/** 03 — Selected work: brand list, compare stage, deliverables and a recording strip */
export default function WorkShowcase() {
  const [i, setI] = useState(0), [hold, setHold] = useState(false);
  useEffect(() => { if (hold) return; const t = setTimeout(() => setI(k => (k + 1) % LIST.length), 14000); return () => clearTimeout(t); }, [i, hold]);
  const p = LIST[i], m = mediaFor(p.slug);
  const tiles = [...m.images.slice(1), ...m.videos.slice(1).map(v => ({ src: v.poster, label: v.label }))].filter((t, k, a) => a.findIndex(o => o.label === t.label) === k).slice(0, 4);
  const strip = m.videos.slice(1, 4);
  const total = m.videos.reduce((s, v) => s + v.seconds, 0);

  return (
    <section id="selected-work" className="px-5 md:px-[4vw] py-24 md:py-32" onPointerEnter={() => setHold(true)} onPointerLeave={() => setHold(false)}>
      <div className="flex items-end justify-between gap-6 mb-12">
        <div>
          <p className="mono text-[11px] uppercase tracking-[.18em] text-black/50 flex items-center gap-3"><span className="text-[#141414]">03</span><span className="h-px w-10 bg-black/25" />Selected work</p>
          <h2 className="display mt-4 text-[11vw] md:text-[5vw] leading-[.95] tracking-[-.04em]">Live client sites<span className="text-[#5377b6]">.</span></h2>
        </div>
        <Link href="/work" className="mono text-[11px] uppercase tracking-[.2em] text-black/60 flex items-center gap-4 hover:text-[#5377b6]"><span className="hidden md:block h-px w-24 bg-black/25" />All {PROJECTS.length} case studies →</Link>
      </div>

      <div className="grid lg:grid-cols-[300px_1fr_360px] gap-5 lg:gap-6">
        {/* brand list */}
        <ol className="lg:sticky lg:top-24 self-start flex lg:flex-col gap-2 overflow-x-auto [scrollbar-width:none] lg:overflow-visible -mx-5 px-5 lg:mx-0 lg:px-0 pb-2 lg:pb-0">
          {LIST.map((b, k) => {
            const c = mediaFor(b.slug), thumb = c.videos[0]?.poster ?? c.images[0]?.src;
            const on = k === i;
            return (
              <li key={b.slug} className="shrink-0">
                <button onClick={() => setI(k)} className={`w-full flex items-center gap-4 rounded-[18px] p-2.5 pr-4 text-left transition-all duration-500 ${on ? 'bg-[#141414] text-[#f3f1ec] shadow-[0_18px_40px_-18px_rgba(20,20,20,.6)]' : 'hover:bg-black/[.04] border-b hairline lg:rounded-none lg:border-x-0 lg:border-t-0'}`}>
                  <span className="relative w-[64px] h-[44px] shrink-0 overflow-hidden rounded-[10px] bg-[#e9e6df]">{thumb && <img src={thumb} alt="" className="h-full w-full object-cover" />}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16px] leading-tight whitespace-nowrap">{b.title}</span>
                    {on && <span className="hidden lg:block mono text-[9.5px] uppercase tracking-[.14em] text-white/55 mt-1 truncate">{b.client}</span>}
                  </span>
                  {on && <span className="hidden lg:block text-lg">→</span>}
                </button>
              </li>
            );
          })}
        </ol>

        {/* stage */}
        <div key={p.slug} className="lg:sticky lg:top-24 self-start flex flex-col gap-5 animate-[fadeUp_.7s_cubic-bezier(.16,1,.3,1)_both]">
          <Compare p={p} />
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="mono text-[10px] uppercase tracking-[.18em] text-black/45">{String(i + 1).padStart(2, '0')} / {String(LIST.length).padStart(2, '0')} · {p.client}</p>
              <p className="mt-2 max-w-[560px] text-[16px] leading-relaxed text-black/65">{p.summary}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0 self-start md:self-auto">{siteHref(p) && <a href={siteHref(p)} target="_blank" rel="noreferrer" title={siteLabel(p)} className="shrink-0 whitespace-nowrap inline-flex items-center gap-2 rounded-full border border-black/15 px-5 py-2.5 text-[14px] hover:border-[#5377b6] hover:text-[#5377b6] transition-colors">Visit site <span className="mono text-[10px] text-black/45 hidden xl:inline">{siteLabel(p)}</span> ↗</a>}<Link href={`/work/${p.slug}`} className="shrink-0 whitespace-nowrap inline-flex items-center gap-3 rounded-full bg-[#141414] text-[#f3f1ec] pl-5 pr-1.5 py-1.5 text-[14px] hover:bg-[#5377b6] transition-colors">
              View case <span className="w-8 h-8 rounded-full bg-[#f3f1ec] text-[#141414] grid place-items-center -rotate-45">→</span>
            </Link></div>
          </div>
        </div>

        {/* deliverables */}
        <div key={p.slug + '-d'} className="animate-[fadeUp_.8s_.08s_cubic-bezier(.16,1,.3,1)_both]">
          <p className="mono text-[11px] uppercase tracking-[.22em] text-black/55 flex items-center gap-4 mb-4">From the site <span className="h-px flex-1 bg-black/20" /></p>
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-3">
            {tiles.map(t => (
              <Link key={t.src} href={`/work/${p.slug}`} className="group relative block overflow-hidden rounded-[8px] bg-[#e9e6df]">
                <img src={t.src} alt={t.label} className="block w-full h-auto transition-transform duration-[1.2s] group-hover:scale-[1.06]" />
              </Link>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {p.tags.map(t => <span key={t} className="rounded-full border border-[#5377b6]/30 text-[#5377b6] px-3 py-1 mono text-[10px] uppercase">{t}</span>)}
          </div>
        </div>
      </div>

      {/* recording strip */}
      {strip.length > 0 && (
        <div key={p.slug + '-s'} className="mt-6 rounded-[26px] bg-[#e9e6df] border hairline text-[#141414] p-4 md:p-5 grid md:grid-cols-[220px_1fr] gap-5 items-center animate-[fadeUp_.8s_.14s_cubic-bezier(.16,1,.3,1)_both]">
          <div className="px-2">
            <p className="serif italic text-[28px] leading-[1.05] text-[#5377b6]">Screen<br />recordings</p>
            <p className="mono text-[10px] uppercase tracking-[.18em] text-black/45 mt-3">{m.videos.length} clips · {fmt(total)}</p>
          </div>
          <div className="flex gap-3 overflow-x-auto [scrollbar-width:none]">
            {strip.map((v, k) => (
              <Link key={v.src} href={`/work/${p.slug}`} className="group relative shrink-0 w-[260px] md:w-auto md:flex-1 aspect-video overflow-hidden rounded-[12px] border border-black/10">
                <video src={v.src} poster={v.poster} muted loop playsInline preload="none" className="absolute inset-0 h-full w-full object-cover" onMouseEnter={e => e.currentTarget.play().catch(() => {})} onMouseLeave={e => e.currentTarget.pause()} />
                {<span className="absolute inset-0 grid place-items-center pointer-events-none transition-opacity duration-300 group-hover:opacity-0"><span className="w-12 h-12 rounded-full bg-[#f3f1ec]/90 text-[#141414] shadow-lg grid place-items-center">▶</span></span>}
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
