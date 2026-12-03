'use client';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Lazy, Reveal, Rise } from './Shell';
import { PROJECTS } from '@/content/site';

const Cabinet = dynamic(() => import('../three/Cabinet'), { ssr: false });

// the four featured projects, one per drawer (module scope so the 3D scene isn't rebuilt on every hover)
const LABELS = PROJECTS.slice(0, 4).map((p, i) => ({ title: p.title, n: String(i + 1).padStart(2, '0'), slug: p.slug, tags: p.tags, year: p.year, image: p.image }));

/** Work hero: the archive cabinet. One drawer per project; the hovered drawer's index card is shown beside it. */
export default function WorkHero() {
  const [on, setOn] = useState<number | null>(null);
  const router = useRouter();
  const n = Math.min(PROJECTS.length, 4), p = on !== null ? PROJECTS[on] : null;
  return (
    <section className="relative min-h-[100svh] px-6 md:px-[4vw] pt-28 pb-10 grid md:grid-cols-[1fr_1.9fr] gap-0 items-center overflow-hidden">
      <div className="relative z-10 pointer-events-none">
        <p className="mono text-[11px] uppercase tracking-[.18em] text-black/50 flex items-center gap-4 mb-5"><span className="h-px w-10 bg-black/25" />Portfolio · {PROJECTS.length} projects</p>
        <Rise lines={['Selected', <span key="w" className="serif">work.</span>]} className="display text-[13vw] md:text-[5.2vw] !leading-[1] tracking-[-.03em]" />
        <Reveal delay={.3}><p className="mt-5 max-w-sm text-[16px] text-black/60 leading-[1.55]">Websites, stores, software and AI systems, each one designed and built end to end. Pull a drawer to open the file.</p></Reveal>
        {/* the index card of the hovered drawer */}
        <div className="mt-6 min-h-[150px] max-w-sm">
          <div key={on ?? 'none'} className="rounded-[20px] border border-black/10 bg-[#f6f4f0]/80 backdrop-blur-md px-5 py-4 animate-[fadeUp_.6s_cubic-bezier(.16,1,.3,1)_both] shadow-[0_30px_60px_-40px_rgba(31,49,96,.5)]">
            {p ? (<>
              <div className="flex justify-between mono text-[10px] uppercase tracking-[.18em]"><span className="text-[#5377b6]">{p.client}</span><span className="text-black/45">{p.year}</span></div>
              <p className="mt-2 text-[15px] leading-[1.5] text-black/70 line-clamp-3">{p.summary}</p>
              <p className="mt-3 mono text-[10px] uppercase tracking-[.18em] text-[#5377b6]">Click the drawer to open →</p>
            </>) : (<>
              <p className="mono text-[10px] uppercase tracking-[.18em] text-[#5377b6]">The archive</p>
              <p className="display text-2xl mt-2 tracking-[-.02em]">{n} files, <span className="serif">filed by hand.</span></p>
              <p className="mt-2 text-[14px] text-black/55">Hover a drawer to read its card. Drag to turn the cabinet.</p>
            </>)}
          </div>
        </div>
      </div>
      <div className="relative h-[65vh] md:h-auto md:absolute md:inset-y-0 md:right-0 md:w-[66vw]">
        <div className="absolute inset-[8%] bg-[radial-gradient(closest-side,rgba(83,119,182,.08),transparent)]" />
        <Lazy className="absolute inset-0"><Cabinet floor labels={LABELS} count={n} active={on} onHover={setOn} onPick={i => router.push(`/work/${PROJECTS[i].slug}`)} /></Lazy>
      </div>
    </section>
  );
}
