'use client';
import Link from 'next/link';
import { useLayoutEffect, useRef, useState } from 'react';
import { motion, useTransform, useMotionValueEvent, type MotionValue } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Lazy, HeroBlob, ChipBuild, ContourField, DepthParallax, ProcessShader, SilkShader, LightShader, PuppetScene, Reveal, Rise, ScrollWords, VelocityMarquee, ClipReveal,
  useSectionProgress as usePin, useProgressRef,
} from '@/components/ui/Shell';
import DotMorph from '@/components/ui/DotMorph';
import WorkShowcase from '@/components/ui/WorkShowcase';
import CapabilityList from '@/components/ui/CapabilityList';
import ProcessSteps from '@/components/ui/ProcessSteps';
import ShotStack from '@/components/ui/ShotStack';
import dynamic from 'next/dynamic';
import type { CraneState } from '@/components/three/CraneFlight';
const CraneFlight = dynamic(() => import('@/components/three/CraneFlight'), { ssr: false });
import { HOME_IMAGES, NAV, SERVICES, SITE, STATS } from '@/content/site';

if (typeof window !== 'undefined') gsap.registerPlugin(ScrollTrigger);

function SectionLabel({ n, children }: { n: string; children: React.ReactNode }) {
  return <p className="eyebrow flex items-center gap-3"><span className="text-ink">{n}</span><span className="h-px w-10 bg-ink/20" />{children}</p>;
}

/* 1 ─ HERO */
// light hero: pencil-sketch chip assembles on scroll next to the engraved gold form
// side notes that drift in while the chip builds: [scroll range, side, vertical position, label, text]
const NOTES: { at: [number, number]; side: 'l' | 'r'; top: string; k: string; t: string }[] = [
  { at: [.3, .46], side: 'l', top: '22vh', k: 'Groundwork', t: 'Every project starts flat: goals, users, constraints. The board everything else is built on.' },
  { at: [.4, .56], side: 'r', top: '58vh', k: 'Structure', t: 'Systems before screens. Type, grid and components laid down so nothing has to be redone.' },
  { at: [.54, .7], side: 'l', top: '60vh', k: 'Craft', t: 'Motion, shaders and small interactions, tuned up close until they feel obvious.' },
  { at: [.66, .82], side: 'r', top: '20vh', k: 'Intelligence', t: 'AI where it earns its place: search, assistants and automation wired into the product.' },
  { at: [.82, 1], side: 'l', top: '26vh', k: 'Shipped', t: 'Fast, accessible and measured. Built to keep working long after launch.' },
];
function Note({ progress, at: [a, b], side, top, k, t }: { progress: MotionValue<number>; at: [number, number]; side: 'l' | 'r'; top: string; k: string; t: string }) {
  const op = useTransform(progress, [a, a + .04, b - .04, b], [0, 1, 1, 0]);
  const y = useTransform(progress, [a, b], [24, -24]);
  return (
    <motion.div style={{ opacity: op, y, top }} className={`pointer-events-none absolute z-10 max-w-[230px] md:max-w-[340px] rounded-xl md:rounded-2xl border border-black/10 bg-[#f3f1ec]/85 backdrop-blur-md p-4 md:p-6 shadow-[0_10px_40px_-20px_rgba(0,0,0,.25)] ${side === 'l' ? 'left-4 md:left-8' : 'right-4 md:right-8 text-right'}`}>
      <p className="mono text-[9px] md:text-[11px] uppercase tracking-[.18em] text-[#5377b6]">{k}</p>
      <p className="mt-2 md:mt-3 text-[15px] md:text-[24px] leading-snug font-[300] text-[#141414]">{t}</p>
    </motion.div>
  );
}

/** home hero visual: 'puppet' = the string-puppet hand (moved up from the closing section),
    'dots' = morphing dot cluster (DotMorph.tsx), 'blob' = the WebGL blob. Flip to revert. */
const HERO_VISUAL: 'puppet' | 'dots' | 'blob' = 'puppet';

function Hero() {
  const { ref, progress } = usePin('pin');
  const crane = useRef<CraneState>({ x: 9, y: 9, vx: 0, vy: 0, on: false });
  // one continuous pinned section: blob + headline first, then the chip builds itself in the same frame
  // phones: the rig starts below the buttons and scrolls up into full view before it fades into the chip
  const [phone, setPhone] = useState(false);
  // phone rig geometry: the canvas is a fixed 3.5 widths tall (so the hand frames the same on every phone)
  // and is placed from the buttons' real position, so the hand always starts just under them
  const btns = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null);
  const [geo, setGeo] = useState({ top: 0, h: 0, travel: 0 });
  useLayoutEffect(() => {
    const fit = () => {
      const ph = matchMedia('(max-width: 767px)').matches; setPhone(ph);
      if (!ph || !btns.current || !stage.current) return;
      const w = innerWidth, vh = innerHeight, h = w * 3.5;
      // layout position (offsetTop chain), not getBoundingClientRect: scroll restore and the copy's scroll
      // transform used to skew the reading and sometimes threw the hand to the very top
      let y = btns.current.offsetHeight, el: HTMLElement | null = btns.current;
      while (el && el !== stage.current) { y += el.offsetTop; el = el.offsetParent as HTMLElement | null; }
      if (el !== stage.current) return;
      const top = y - w * 1.0;
      setGeo({ top, h, travel: Math.max(vh * .75, top + h * .8 - vh) });
    };
    // re-measure once fonts settle (the copy reflows) and shortly after load
    fit(); document.fonts?.ready.then(fit); const t = [setTimeout(fit, 600), setTimeout(fit, 2000)];
    addEventListener('resize', fit); return () => { removeEventListener('resize', fit); t.forEach(clearTimeout); };
  }, []);
  const depth = useProgressRef(useTransform(progress, [0, .3], [0, 1]));
  const build = useProgressRef(useTransform(progress, phone ? [.25, 1] : [.1, 1], [0, 1]));
  // phones: copy and rig scroll up together like a normal page (no fade on the copy)
  const textY = useTransform(progress, phone ? [0, .24] : [0, .2], phone ? ['0px', `${-geo.travel}px`] : ['0vh', '-18vh']);
  const textOp = useTransform(progress, phone ? [.24, .25] : [0, .1], [1, 0]);
  const chipOp = useTransform(progress, phone ? [.24, .32, .9, 1] : [.07, .15, .9, 1], [0, 1, 1, 0]);
  const puppetOp = useTransform(progress, phone ? [.22, .3] : [0, .1], [1, 0]);
  const puppetY = useTransform(progress, phone ? [0, .24] : [0, .12], phone ? ['0px', `${-geo.travel}px`] : ['0vh', '-25vh']);
  return (
    <section ref={ref} className="relative h-[500vh]">
      <div ref={stage} className="sticky top-0 h-screen overflow-hidden">
                <motion.div style={{ opacity: chipOp, WebkitMaskImage: 'linear-gradient(to bottom,#000 70%,transparent)', maskImage: 'linear-gradient(to bottom,#000 70%,transparent)' }} className="absolute inset-0"><ChipBuild progress={build} /></motion.div>
        {HERO_VISUAL === 'puppet' && <motion.div style={{ opacity: puppetOp, y: puppetY, height: phone && geo.h ? geo.h : undefined, top: phone && geo.h ? geo.top : undefined, visibility: phone && !geo.h ? 'hidden' : undefined }} className="absolute inset-0 z-[5] puppet-fade"><div className={`absolute inset-0 ${phone ? 'puppet-fade-r' : ''}`}><Lazy className="absolute inset-0" margin="3000% 0px"><PuppetScene hero /></Lazy></div></motion.div>}
        {HERO_VISUAL === 'blob' && <div className="pointer-events-none absolute inset-0 z-[5]"><Lazy><HeroBlob scroll={depth} /></Lazy></div>}
        {HERO_VISUAL === 'dots' && <div className="pointer-events-none absolute left-0 right-0 bottom-[4svh] h-[36svh] md:left-auto md:right-[1vw] md:top-[14vh] md:bottom-[16vh] md:h-auto md:w-[40vw]"><DotMorph scroll={depth} crane={crane} /></div>}
        {HERO_VISUAL === 'dots' && <div className="pointer-events-none absolute inset-0 z-[6]"><CraneFlight out={crane} scroll={depth} /></div>}
        {NOTES.map((n, i) => <Note key={i} progress={progress} {...n} />)}
        <div className="relative z-[10] h-full px-6 md:px-8 flex flex-col justify-start md:justify-between gap-8 md:gap-0 pt-[13svh] md:pt-[16vh] pb-8 pointer-events-none">
          <motion.div style={{ y: textY, opacity: textOp }} className="flex justify-between items-start mono text-[11px] uppercase tracking-[.18em] text-black/50">
            <span>Independent studio · Web · Product · AI</span>
            <span className="hidden md:block">{SITE.status.label} — {SITE.status.next}</span>
          </motion.div>
          <div className="max-w-[1400px] md:pl-[7vw]">
            <motion.h1 style={{ y: textY, opacity: textOp }} className="relative md:-top-[5vh] display text-[11vw] md:text-[6.4vw] leading-[1.08] tracking-[-.03em] text-[#141414]" data-blobmask="text">
              Digital work that<br /><span className="text-[#5377b6] font-[200]">feels inevitable.</span>
            </motion.h1>
            <motion.div style={{ y: textY, opacity: textOp }} className="mt-5 md:mt-8 flex flex-col md:flex-row md:items-end gap-5 md:gap-12">
              <p className="max-w-[440px] text-[15px] md:text-[17px] leading-relaxed text-black/65" data-blobmask="text">
                Websites, products and AI systems, designed and engineered end to end, for brands that want to be remembered.
              </p>
              <div ref={btns} className="flex gap-3 pointer-events-auto">
                <Link href="/work" data-blobmask="fill" className="whitespace-nowrap rounded-full bg-[#141414] text-[#f3f1ec] px-5 md:px-6 py-2.5 md:py-3 text-[14px] md:text-[15px] hover:bg-[#5377b6] transition-colors">View work →</Link>
                <Link href="/contact" data-blobmask="stroke" className="whitespace-nowrap rounded-full border border-black/20 text-[#141414] px-5 md:px-6 py-2.5 md:py-3 text-[14px] md:text-[15px] hover:border-black/60 transition-colors">Let&apos;s connect</Link>
              </div>
            </motion.div>
          </div>
          <motion.div style={{ y: textY, opacity: textOp }} className="hidden md:flex justify-between items-end mono text-[10px] md:text-[11px] uppercase tracking-[.18em] text-black/50">
            <span className="hidden md:block">{SERVICES.map(s => s.title).join('  ·  ')}</span>
            <span>{HERO_VISUAL === 'puppet' ? 'Move to steer · hold to lift · Scroll ↓' : 'Scroll ↓'}</span>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* 2 ─ MANIFESTO + depth-parallax image strip */
function Manifesto() {
  return (
    <section className="px-5 md:px-[4vw] pt-24 pb-2 md:pb-12">
      <div className="grid md:grid-cols-12 gap-8 items-start">
        <div className="md:col-span-3 md:sticky md:top-28">
          <SectionLabel n="01">The approach</SectionLabel>
          <p className="mt-6 max-w-[260px] text-[14px] leading-relaxed text-mute">Strategy, design and engineering under one roof, so nothing gets lost between the idea and the launch.</p>
        </div>
        <div className="md:col-span-9">
          <ScrollWords className="display text-[9vw] md:text-[4.2vw] !leading-[1.04]"
            text="Not just websites people use. Experiences they feel, remember, and come back to." />
        </div>
      </div>
      <div className="-mx-5 md:-mx-[4vw] mt-16 md:mt-24"><ProcessSteps /></div>
      <div className="grid grid-cols-12 gap-x-4 gap-y-12 md:gap-8 mt-16 mb-6 md:mb-72 items-end">
        {HOME_IMAGES.intro.map((im, i) => (
          <Reveal key={im.slug} className={['col-span-12 md:col-span-4', 'col-span-12 md:col-span-4 md:-mb-24', 'col-span-12 md:col-span-4 md:-mb-48'][i]}>
            <ShotStack shot={im} label={`${['Studio', 'Process', 'Detail'][i]} — 0${i + 1}`} className="aspect-[5/4]" />
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* 3 ─ PROCESS: one raymarched object evolves Pixel → Shape → Detail → Ship */
const STAGES = [
  ['Pixel', 'Rough, fast, honest first drafts. Ideas before polish.'],
  ['Shape', 'Structure, flows and motion: the skeleton gets tested early.'],
  ['Detail', 'Type, material and interaction tuned until they feel inevitable.'],
  ['Ship', 'Fast, accessible, measured. Then refined after launch.'],
];
function Process() {
  const { ref, progress } = usePin('pass');
  // stages run from the moment the section sits centred on screen (Pixel) until it is about half scrolled off (Ship),
  // so nobody arrives mid-way through: before it is centred it stays on Pixel
  const toStage = (v: number) => {
    const el = ref.current; if (!el) return 0;
    const vh = window.innerHeight, h = el.offsetHeight, top = vh - v * (vh + h);
    const start = Math.max(0, (vh - h) / 2), end = -h * .45;
    return Math.min(3, Math.max(0, (start - top) / (start - end) * 3.2));
  };
  const stage = useProgressRef(progress, toStage);
  const [cur, setCur] = useState(0);
  useMotionValueEvent(progress, 'change', v => setCur(Math.round(toStage(v))));
  return (
    <section ref={ref} className="relative px-4 md:px-[4vw] pt-4 pb-8 md:py-16">
      <div className="grid md:grid-cols-12 gap-6 items-stretch">
        <div className="md:col-span-4 flex flex-col justify-between py-4">
          <SectionLabel n="02">Process</SectionLabel>
          <h2 className="display text-[13vw] md:text-[5.6vw] my-6 md:my-10">Pixel<br />to <span className="serif">product</span></h2>
          <ol className="mono text-sm">
            {STAGES.map(([t, d], i) => (
              <li key={t} className={`grid grid-cols-[2.5rem_5rem_1fr] gap-2 py-4 border-t hairline transition-opacity duration-500 ${i === cur ? 'opacity-100' : 'opacity-30'}`}>
                <span>0{i + 1}</span><span className="uppercase">{t}</span><span className="text-mute font-sans">{i === cur ? d : ''}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="md:col-span-8 border-2 border-ink bg-stone shadow-[8px_8px_0_#5377b6] flex flex-col">
          <div className="h-9 border-b-2 border-ink flex items-center gap-3 px-3 bg-[repeating-linear-gradient(0deg,rgba(20,20,20,.5)_0_1px,transparent_1px_3px)]">
            <span className="w-4 h-4 border-2 border-ink bg-stone" />
            <span className="mx-auto px-3 bg-stone mono text-xs uppercase">Process.app — stage {String(cur + 1).padStart(2, '0')}: {STAGES[cur][0]}</span>
          </div>
          <div className="relative flex-1 min-h-[64vh]">
            <Lazy margin="3000% 0px"><ProcessShader stage={stage} /></Lazy>
            <div className="absolute bottom-0 inset-x-0 flex border-t-2 border-ink bg-stone">
              {STAGES.map(([t], i) => (
                <div key={t} className={`flex-1 py-2 text-center mono text-[10px] uppercase tracking-widest border-r-2 last:border-r-0 border-ink transition-colors ${i === cur ? 'bg-[#5377b6] text-white' : ''}`}>{t}</div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* 5 ─ CAPABILITIES: bento grid, every service fully visible; two wide cards on top, three below */
function Capabilities() {
  return (
    <section className="px-5 md:px-[4vw] py-10 md:py-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div>
          <SectionLabel n="04">Capabilities</SectionLabel>
          <h2 className="display text-[13vw] md:text-[5.6vw] mt-4">What I <span className="serif">make.</span></h2>
        </div>
        <p className="text-mute max-w-sm">Five disciplines, one person. Design, motion, engineering and the AI behind it.</p>
      </div>
      <div className="-mx-5 md:-mx-[4vw]"><CapabilityList /></div>
    </section>
  );
}

/* 6 ─ NUMBERS: clean editorial grid on the shared paper; figures count up, cells lift on hover */
function Numbers() {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = root.current!;
    const ctx = gsap.context(() => {
      el.querySelectorAll<HTMLElement>('[data-count]').forEach(n => {
        const o = { v: 0 }, end = Number(n.dataset.count);
        gsap.to(o, { v: end, duration: 2.2, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 70%' }, onUpdate: () => { n.textContent = String(Math.round(o.v)); } });
      });
    }, el);
    return () => ctx.revert();
  }, []);
  return (
    <section ref={root} className="px-5 md:px-[4vw] pt-6 pb-8 md:py-16">
      <SectionLabel n="05">By the numbers</SectionLabel>
      <div className="mt-8 md:mt-14 grid grid-cols-2 md:grid-cols-4 border-t hairline">
        {STATS.map((s, i) => (
          <Reveal key={s.label} delay={i * .08}>
            <div className="group h-full border-b md:border-b-0 md:border-r last:border-r-0 hairline px-2 md:px-6 py-10 transition-colors duration-500 hover:bg-white/40">
              <p className="display text-[18vw] md:text-[7vw] leading-[.9] font-[200] transition-transform duration-500 group-hover:-translate-y-1">
                <span data-count={s.value}>0</span><span className="acid">{s.suffix}</span>
              </p>
              <p className="mono text-[11px] uppercase tracking-[.22em] text-mute mt-5">{s.label}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* 7 ─ STATEMENT: the quote runs full width, the three principles behind it sit underneath (no imagery) */
const BELIEFS = [
  ['Invisible craft', 'Load times, edge cases, accessibility: the work you only notice when it is missing.'],
  ['Built to last', 'Clean systems that stay easy to change long after launch.'],
  ['Felt, not explained', 'Motion and detail that make a brand feel inevitable.'],
];
function Statement() {
  return (
    <section className="px-5 md:px-[4vw] py-10 md:py-24">
      <div className="flex justify-between items-start">
        <SectionLabel n="06">Belief</SectionLabel>
        <p className="mono text-xs uppercase tracking-widest text-mute">— {SITE.name}</p>
      </div>
      <ScrollWords className="display text-[9vw] md:text-[4.6vw] !leading-[1.05] mt-6 md:mt-8 max-w-[22ch]"
        text="Good design is invisible until it's gone. I build the parts nobody notices, so the parts everybody loves can shine." />
      <div className="mt-10 md:mt-16 grid md:grid-cols-3 border-t hairline">
        {BELIEFS.map(([t, d], i) => (
          <Reveal key={t} delay={i * .08}>
            <div className="h-full border-b md:border-b-0 md:border-r last:border-r-0 hairline py-6 md:py-8 md:px-6 md:first:pl-0">
              <p className="mono text-[11px] uppercase tracking-[.22em]"><span className="text-[#5377b6]">0{i + 1}</span>&nbsp;&nbsp;{t}</p>
              <p className="mt-3 text-[15px] md:text-[17px] leading-relaxed text-mute max-w-[26rem]">{d}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* 8 ─ CLOSING: the dot cluster (moved down from the hero) + the final CTA */
function Closing() {
  const crane = useRef<CraneState>({ x: 9, y: 9, vx: 0, vy: 0, on: false });
  return (
    <section className="relative md:h-[110vh] overflow-hidden">
      {/* desktop: the cluster floats on the right; phones: it sits in the flow between the copy and the button */}
      <div className="pointer-events-none hidden md:block absolute md:right-[4vw] md:top-[12vh] md:bottom-[12vh] md:w-[42vw]"><DotMorph crane={crane} /></div>
      <div className="pointer-events-none absolute inset-0 z-[6]"><CraneFlight out={crane} /></div>
      <div className="relative z-[7] md:h-full flex flex-col justify-between gap-8 md:gap-0 px-5 md:px-[4vw] pt-12 md:pt-32 pb-4 md:pb-12 pointer-events-none">
        <div>
          <SectionLabel n="07">Next · one studio, every string</SectionLabel>
          <Rise as="h2" lines={['Let’s build', <span key="s" className="serif">what’s next.</span>]} className="display text-[11vw] md:text-[5.4vw] mt-6" />
          <p className="mt-6 max-w-[22rem] text-[15px] leading-relaxed text-black/60">You stay in control of every decision. I build what hangs on the other end.</p>
        </div>
        <div className="md:hidden h-[min(80vw,340px)]"><DotMorph crane={crane} /></div>
        <div className="flex justify-start md:justify-end">
          <Link href="/contact" className="pointer-events-auto inline-flex rounded-full bg-[#141414] text-[#f3f1ec] px-9 py-4 font-medium hover:scale-105 transition">Start a project →</Link>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Hero />
      <Manifesto />
      <Process />
      <VelocityMarquee items={[
        { label: 'WebGL', icon: '/icons/stack/webgl-cube.svg' }, 'GLSL',
        { label: 'Next.js', icon: '/icons/stack/nextdotjs.svg' }, { label: 'Three.js', icon: '/icons/stack/threedotjs.svg' },
        { label: 'React', icon: '/icons/stack/react.svg' }, { label: 'TypeScript', icon: '/icons/stack/typescript.svg' },
        { label: 'Shopify', icon: '/icons/stack/shopify.svg' }, { label: 'AI Systems', icon: '/icons/stack/ai.svg' },
        { label: 'Motion', icon: '/icons/stack/framer.svg' }, { label: 'Blender', icon: '/icons/stack/blender.svg' },
      ]} />
      <WorkShowcase />
      <Capabilities />
      <Numbers />
      <Statement />
      <Closing />
    </>
  );
}
