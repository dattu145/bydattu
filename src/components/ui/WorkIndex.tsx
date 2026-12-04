'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PROJECTS, mediaFor, siteHref, siteLabel } from '@/content/site';

/* The Work index: every brand as a giant typographic row. A 16:9 preview card trails the cursor,
   tilting with its speed; it shows the still and only plays the recording while a row is hovered.
   Tag filters narrow the list. On touch screens each row carries its own thumbnail instead. */

const ALL = 'All';

export default function WorkIndex() {
  const tags = useMemo(() => [ALL, ...Array.from(new Set(PROJECTS.flatMap(p => p.tags)))], []);
  const [tag, setTag] = useState(ALL);
  const [on, setOn] = useState<number | null>(null), [btn, setBtn] = useState(false);
  const list = PROJECTS.filter(p => tag === ALL || p.tags.includes(tag));
  const card = useRef<HTMLDivElement>(null), vid = useRef<HTMLVideoElement>(null);
  const target = useRef({ x: 0, y: 0 }), pos = useRef({ x: 0, y: 0, r: 0 });

  // the card eases toward the pointer and leans into the motion
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const p = pos.current, t = target.current, dx = t.x - p.x;
      p.x += dx * .14; p.y += (t.y - p.y) * .14; p.r += (Math.max(-12, Math.min(12, dx * .08)) - p.r) * .12;
      if (card.current) card.current.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) translate(-50%, -50%) rotate(${p.r}deg)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const mv = (e: PointerEvent) => { target.current = { x: e.clientX, y: e.clientY }; };
    addEventListener('pointermove', mv);
    return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', mv); };
  }, []);

  const cur = on !== null ? list[on] : null;
  const media = cur ? mediaFor(cur.slug) : null;
  const lead = media?.videos[0];
  const still = lead?.poster ?? media?.images[0]?.src;
  useEffect(() => { const v = vid.current; if (!v) return; v.currentTime = 0; v.play().catch(() => {}); }, [lead?.src]);

  return (
    <section className="px-6 md:px-[4vw] pb-28" onPointerLeave={() => setOn(null)}>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b hairline pb-6">
        <p className="mono text-[11px] uppercase tracking-[.18em] text-black/50 flex items-center gap-4"><span className="h-px w-10 bg-black/25" />The index · {list.length} of {PROJECTS.length} live sites</p>
        <div className="flex flex-wrap gap-2">
          {tags.map(t => (
            <button key={t} onClick={() => { setTag(t); setOn(null); }}
              className={`rounded-full px-3.5 py-1.5 mono text-[10px] uppercase tracking-[.12em] border transition-colors ${t === tag ? 'bg-[#141414] text-[#f3f1ec] border-[#141414]' : 'border-black/15 text-black/60 hover:border-[#5377b6] hover:text-[#5377b6]'}`}>{t}</button>
          ))}
        </div>
      </div>

      <ol>
        {list.map((p, i) => {
          const m = mediaFor(p.slug), thumb = m.videos[0]?.poster ?? m.images[0]?.src, dim = on !== null && on !== i;
          return (
            <li key={p.slug} onPointerEnter={() => setOn(i)} className="group relative border-b hairline">
              <Link href={`/work/${p.slug}`} className="grid grid-cols-[auto_1fr] md:grid-cols-[70px_1fr_auto] items-center gap-x-5 gap-y-3 py-6 md:py-8">
                <span className={`mono text-[11px] tabular-nums transition-colors duration-500 ${dim ? 'text-black/20' : 'text-[#5377b6]'}`}>{String(i + 1).padStart(2, '0')}</span>
                <span className="relative overflow-hidden">
                  <span className={`block display text-[11vw] md:text-[6.4vw] leading-[.95] tracking-[-.045em] transition-all duration-700 ease-[cubic-bezier(.16,1,.3,1)] ${dim ? 'text-black/15' : 'text-[#141414]'} md:group-hover:translate-x-6`}>
                    {p.title}<span className="text-[#5377b6] font-[200]">.</span>
                  </span>
                </span>
                <span className="col-span-2 md:col-span-1 flex md:flex-col md:items-end transition-opacity duration-300 md:group-hover:opacity-0 gap-x-4 gap-y-1 flex-wrap">
                  <span className={`mono text-[10px] uppercase tracking-[.16em] transition-colors duration-500 ${dim ? 'text-black/25' : 'text-black/55'}`}>{p.client}</span>
                  <span className={`mono text-[10px] uppercase tracking-[.16em] transition-colors duration-500 ${dim ? 'text-black/20' : 'text-black/40'}`}>{p.tags.join(' · ')}</span>
                </span>
                {thumb && <img src={thumb} alt="" className="md:hidden col-span-2 w-full aspect-video object-cover rounded-[10px]" />}
              </Link>
              {siteHref(p) && (
                <a href={siteHref(p)} target="_blank" rel="noreferrer" onPointerEnter={() => setBtn(true)} onPointerLeave={() => setBtn(false)}
                  className="md:absolute md:right-0 md:top-1/2 md:-translate-y-1/2 md:opacity-0 md:translate-x-4 md:group-hover:opacity-100 md:group-hover:translate-x-0 md:pointer-events-none md:group-hover:pointer-events-auto transition-all duration-500 mb-6 md:mb-0 inline-flex items-center gap-2 rounded-full bg-[#141414] text-[#f3f1ec] pl-4 pr-1.5 py-1.5 text-[13px] hover:bg-[#5377b6] z-20">
                  Visit {siteLabel(p)} <span className="w-7 h-7 rounded-full bg-[#f3f1ec] text-[#141414] grid place-items-center">↗</span>
                </a>
              )}
            </li>
          );
        })}
      </ol>

      {/* cursor-trailing preview (desktop) */}
      <div ref={card} className={`hidden md:block fixed left-0 top-0 z-[60] pointer-events-none w-[34vw] max-w-[520px] aspect-video transition-[opacity,scale] duration-500 ease-[cubic-bezier(.16,1,.3,1)] ${cur && !btn ? 'opacity-100 scale-100' : 'opacity-0 scale-75'}`}>
        <div className="relative h-full w-full overflow-hidden rounded-[10px] bg-[#141414] shadow-[0_40px_80px_-30px_rgba(20,20,20,.55)]">
          {still && <img key={still} src={still} alt="" className="absolute inset-0 h-full w-full object-cover" />}
          {lead && <video ref={vid} key={lead.src} src={lead.src} muted loop playsInline preload="auto" className="absolute inset-0 h-full w-full object-cover" />}
          {cur && <span className="absolute left-3 bottom-3 rounded-full bg-[#141414]/70 backdrop-blur px-3 py-1 mono text-[10px] uppercase tracking-[.14em] text-white">{siteLabel(cur)}</span>}
        </div>
      </div>
    </section>
  );
}
