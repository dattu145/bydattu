'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform, useMotionValueEvent, type MotionValue } from 'framer-motion';
import { PROJECTS, coverOf, type Project } from '@/content/site';

/** featured on the home page: projects that have an approved recording, in the order of PROJECTS */
const FEATURED = PROJECTS.filter(p => coverOf(p.slug).video).slice(0, 7);

/** One full-screen layer. Layer k opens from a rounded window in the centre to full-bleed as the scroll reaches it. */
function Layer({ p, k, n, progress, active }: { p: Project; k: number; n: number; progress: MotionValue<number>; active: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const { video: v, image } = coverOf(p.slug);
  // u: where the scroll is relative to this layer. -0.55..0 = a small preview window grows in the centre,
  // 0..0.6 = the window opens to full-bleed. The first layer is always open.
  const u = useTransform(progress, x => k === 0 ? 1 : x * (n - 1) - (k - 1));
  const clip = useTransform(u, x => {
    if (x <= -0.55) return 'inset(50% 50% 50% 50% round 40px)';
    if (x < 0) { const e = 1 - Math.pow(-x / .55, 2); return `inset(${50 - e * 22}% ${50 - e * 32}% ${50 - e * 22}% ${50 - e * 32}% round 32px)`; }
    const e = 1 - Math.pow(1 - Math.min(1, x / .6), 3);
    return `inset(${28 * (1 - e)}% ${18 * (1 - e)}% ${28 * (1 - e)}% ${18 * (1 - e)}% round ${32 * (1 - e)}px)`;
  });
  const scale = useTransform(u, [-0.55, 0, .6], [1.5, 1.3, 1]);
  useEffect(() => {
    const el = video.current; if (!el) return;
    if (active) el.play().catch(() => {}); else el.pause();
  }, [active]);
  return (
    <motion.div className="absolute inset-0 overflow-hidden bg-[#141414]" style={{ clipPath: clip, zIndex: k }}>
      <motion.div className="absolute inset-0" style={{ scale }}>
        {v
          ? <video ref={video} src={v.src} poster={v.poster} muted loop playsInline preload={k < 2 ? 'auto' : 'metadata'} className="h-full w-full object-cover" />
          : image && <img src={image} alt="" className="h-full w-full object-cover" />}
      </motion.div>
      <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(10,12,20,.9),rgba(10,12,20,.45)_38%,rgba(10,12,20,.12)_62%,rgba(10,12,20,.45))]" />
    </motion.div>
  );
}

/** 03 — Selected work as a pinned cinema: every brand's real site footage, opening into the next one on scroll. */
export default function WorkCinema() {
  const ref = useRef<HTMLElement>(null);
  const n = FEATURED.length;
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const [on, setOn] = useState(0);
  useMotionValueEvent(scrollYProgress, 'change', x => setOn(Math.min(n - 1, Math.max(0, Math.floor(x * (n - 1) + .4)))));
  const p = FEATURED[on];
  const bar = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);

  return (
    <section ref={ref} className="relative" style={{ height: `${n * 100 + 40}vh` }}>
      <div className="sticky top-0 h-screen overflow-hidden bg-[#141414] text-[#f3f1ec]">
        {FEATURED.map((f, k) => <Layer key={f.slug} p={f} k={k} n={n} progress={scrollYProgress} active={k === on || k === on + 1} />)}

        <div className="pointer-events-none absolute inset-0 z-[40] flex flex-col justify-between px-5 md:px-[4vw] pt-24 pb-8">
          {/* top row */}
          <div className="flex items-start justify-between gap-6">
            <p className="mono text-[11px] uppercase tracking-[.18em] flex items-center gap-3 text-white/70"><span className="text-white">03</span><span className="h-px w-10 bg-white/30" />Selected work · live client sites</p>
            <Link href="/work" className="pointer-events-auto mono text-[11px] uppercase tracking-[.18em] border-b border-white/40 pb-1 hover:text-[#9db6e3] hover:border-[#9db6e3] transition-colors">All {PROJECTS.length} projects →</Link>
          </div>

          {/* bottom: giant title + index */}
          <div className="grid md:grid-cols-[1fr_auto] items-end gap-10">
            <div key={p.slug} className="max-w-[1100px]">
              <p className="mono text-[11px] uppercase tracking-[.18em] text-white/65 mb-4 animate-[fadeUp_.7s_cubic-bezier(.16,1,.3,1)_both]">
                <span className="text-[#9db6e3]">{String(on + 1).padStart(2, '0')}</span> / {String(n).padStart(2, '0')} · {p.client}
              </p>
              <h3 className="display text-[13vw] md:text-[8.2vw] leading-[.9] tracking-[-.045em] animate-[fadeUp_.8s_.05s_cubic-bezier(.16,1,.3,1)_both]">{p.title}<span className="font-[200] text-[#9db6e3]">.</span></h3>
              <div className="mt-6 flex flex-col md:flex-row md:items-end gap-5 md:gap-10 animate-[fadeUp_.8s_.12s_cubic-bezier(.16,1,.3,1)_both]">
                <p className="max-w-[520px] text-[15px] md:text-[17px] leading-relaxed text-white/75">{p.summary}</p>
                <Link href={`/work/${p.slug}`} className="pointer-events-auto shrink-0 inline-flex items-center gap-3 rounded-full bg-[#f3f1ec] text-[#141414] pl-6 pr-2 py-2 text-[15px] hover:bg-[#5377b6] hover:text-white transition-colors">
                  View case <span className="w-9 h-9 rounded-full bg-[#141414] text-white grid place-items-center -rotate-45">→</span>
                </Link>
              </div>
            </div>
            <ol className="hidden md:block mono text-[11px] uppercase tracking-[.16em] space-y-2 text-right">
              {FEATURED.map((f, k) => (
                <li key={f.slug} className={`transition-all duration-500 ${k === on ? 'text-white translate-x-0' : 'text-white/35 translate-x-2'}`}>
                  {f.title} <span className={k === on ? 'text-[#9db6e3]' : ''}>{String(k + 1).padStart(2, '0')}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
        {/* progress */}
        <div className="absolute z-[41] bottom-0 inset-x-0 h-[2px] bg-white/10"><motion.div className="h-full bg-[#5377b6]" style={{ width: bar }} /></div>
      </div>
    </section>
  );
}
