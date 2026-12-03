'use client';
import Link from 'next/link';
import { useLayoutEffect, useRef, useState } from 'react';
import { motion, useTransform, useMotionValueEvent, type MotionValue } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Lazy, HeroBlob, ChipBuild, ContourField, DepthParallax, ProcessShader, SilkShader, LightShader, PuppetScene, ProjectCard, Reveal, Rise, ScrollWords, VelocityMarquee, ClipReveal,
  useSectionProgress as usePin, useProgressRef,
} from '@/components/ui/Shell';
import DotMorph from '@/components/ui/DotMorph';
import dynamic from 'next/dynamic';
import type { CraneState } from '@/components/three/CraneFlight';
const CraneFlight = dynamic(() => import('@/components/three/CraneFlight'), { ssr: false });
import { HOME_IMAGES, NAV, PROJECTS, SERVICES, SITE, STATS } from '@/content/site';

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
    <motion.div style={{ opacity: op, y, top }} className={`pointer-events-none absolute z-10 max-w-[340px] rounded-2xl border border-black/10 bg-[#f3f1ec]/85 backdrop-blur-md p-6 shadow-[0_10px_40px_-20px_rgba(0,0,0,.25)] ${side === 'l' ? 'left-6 md:left-8' : 'right-6 md:right-8 text-right'}`}>
      <p className="mono text-[11px] uppercase tracking-[.18em] text-[#5377b6]">{k}</p>
      <p className="mt-3 text-[20px] md:text-[24px] leading-snug font-[300] text-[#141414]">{t}</p>
    </motion.div>
  );
}

/** home hero visual: 'dots' = morphing dot cluster (DotMorph.tsx), 'blob' = the WebGL blob. Flip to revert. */
const HERO_VISUAL: 'dots' | 'blob' = 'dots';

function Hero() {
  const { ref, progress } = usePin('pin');
  const crane = useRef<CraneState>({ x: 9, y: 9, vx: 0, vy: 0, on: false });
  // one continuous pinned section: blob + headline first, then the chip builds itself in the same frame
  const depth = useProgressRef(useTransform(progress, [0, .3], [0, 1]));
  const build = useProgressRef(useTransform(progress, [.22, 1], [0, 1]));
  const textY = useTransform(progress, [0, .3], ['0vh', '-18vh']);
  const textOp = useTransform(progress, [0, .16], [1, 0]);
  const chipOp = useTransform(progress, [.18, .3, .9, 1], [0, 1, 1, 0]);
  return (
    <section ref={ref} className="relative h-[500vh]">
      <div className="sticky top-0 h-screen overflow-hidden">
                <motion.div style={{ opacity: chipOp, WebkitMaskImage: 'linear-gradient(to bottom,#000 70%,transparent)', maskImage: 'linear-gradient(to bottom,#000 70%,transparent)' }} className="absolute inset-0"><Lazy><ChipBuild progress={build} /></Lazy></motion.div>
        {HERO_VISUAL === 'blob'
          ? <div className="pointer-events-none absolute inset-0 z-[5]"><Lazy><HeroBlob scroll={depth} /></Lazy></div>
          : <div className="pointer-events-none absolute right-[1vw] top-[14vh] bottom-[16vh] w-full md:w-[40vw] opacity-30 md:opacity-100"><DotMorph scroll={depth} crane={crane} /></div>}
        {HERO_VISUAL === 'dots' && <div className="pointer-events-none absolute inset-0 z-[6] hidden md:block"><CraneFlight out={crane} scroll={depth} /></div>}
        {NOTES.map((n, i) => <Note key={i} progress={progress} {...n} />)}
        <div className="relative h-full px-6 md:px-8 flex flex-col justify-between pt-[16vh] pb-8 pointer-events-none">
          <motion.div style={{ y: textY, opacity: textOp }} className="flex justify-between items-start mono text-[11px] uppercase tracking-[.18em] text-black/50">
            <span>Independent studio · Web · Product · AI</span>
            <span className="hidden md:block">{SITE.status.label} — {SITE.status.next}</span>
          </motion.div>
          <div className="max-w-[1400px] md:pl-[7vw]">
            <motion.h1 style={{ y: textY, opacity: textOp }} className="relative md:-top-[5vh] display text-[11vw] md:text-[6.4vw] leading-[1.08] tracking-[-.03em] text-[#141414]" data-blobmask="text">
              Digital work that<br /><span className="text-[#5377b6] font-[200]">feels inevitable.</span>
            </motion.h1>
            <motion.div style={{ y: textY, opacity: textOp }} className="mt-8 flex flex-col md:flex-row md:items-end gap-6 md:gap-12">
              <p className="max-w-[440px] text-[15px] md:text-[17px] leading-relaxed text-black/65" data-blobmask="text">
                Websites, products and AI systems, designed and engineered end to end, for brands that want to be remembered.
              </p>
              <div className="flex gap-3 pointer-events-auto">
                <Link href="/work" data-blobmask="fill" className="rounded-full bg-[#141414] text-[#f3f1ec] px-6 py-3 text-[15px] hover:bg-[#5377b6] transition-colors">View work →</Link>
                <Link href="/contact" data-blobmask="stroke" className="rounded-full border border-black/20 text-[#141414] px-6 py-3 text-[15px] hover:border-black/60 transition-colors">Start a project</Link>
              </div>
            </motion.div>
          </div>
          <motion.div style={{ y: textY, opacity: textOp }} className="flex justify-between items-end mono text-[10px] md:text-[11px] uppercase tracking-[.18em] text-black/50">
            <span className="hidden md:block">{SERVICES.map(s => s.title).join('  ·  ')}</span>
            <span>Scroll ↓</span>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* 2 ─ MANIFESTO + depth-parallax image strip */
function Manifesto() {
  return (
    <section className="px-5 md:px-[4vw] pt-24 pb-12">
      <div className="grid md:grid-cols-12 gap-8 items-start">
        <div className="md:col-span-3 md:sticky md:top-28">
          <SectionLabel n="01">The approach</SectionLabel>
          <p className="mt-6 max-w-[260px] text-[14px] leading-relaxed text-mute">Strategy, design and engineering under one roof, so nothing gets lost between the idea and the launch.</p>
        </div>
        <div className="md:col-span-9">
          <ScrollWords className="display text-[9vw] md:text-[4.2vw] !leading-[1.04]"
            text="Not just websites people use. Experiences they feel, remember, and come back to." />
          <div className="relative mt-14">
          {/* topographic ink lines drifting behind the cards; the cursor bends them */}
          <div className="pointer-events-none absolute -inset-x-[8vw] -inset-y-24"><Lazy><ContourField /></Lazy></div>
          <div className="relative grid md:grid-cols-3 gap-4">
            {[
              ['Think', 'Strategy & story', 'Find what makes the brand rare, then build every screen around it.'],
              ['Craft', 'Design & motion', 'Type, colour, 3D and interaction tuned until they feel inevitable.'],
              ['Ship', 'Engineering & AI', 'Fast, accessible, measurable builds, with AI where it earns its place.'],
            ].map(([k, t, d], i) => (
              <Reveal key={k} delay={i * .08} className="h-full">
                <div className="group relative h-full overflow-hidden rounded-[22px] border border-black/10 bg-[#f3f1ec]/70 backdrop-blur-md shadow-[0_20px_50px_-30px_rgba(31,49,96,.35)] p-7 transition-colors duration-500 hover:border-[var(--acid)]/40">
                  <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[var(--acid)] opacity-0 blur-[70px] transition-opacity duration-700 group-hover:opacity-20" />
                  <div className="flex items-baseline justify-between">
                    <span className="display text-[56px] text-[var(--acid)]">0{i + 1}</span>
                    <span className="mono text-[10px] uppercase tracking-[.22em] text-mute">{t}</span>
                  </div>
                  <p className="display mt-10 text-[30px]">{k}</p>
                  <p className="mt-3 text-[15px] leading-relaxed text-black/65">{d}</p>
                  <span className="mt-8 block h-[2px] w-full origin-left scale-x-[.2] bg-[var(--acid)] transition-transform duration-700 group-hover:scale-x-100" />
                </div>
              </Reveal>
            ))}
          </div>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-12 gap-4 md:gap-6 mt-16 items-end">
        {HOME_IMAGES.intro.map((im, i) => (
          <ClipReveal key={im.image} className={['col-span-12 md:col-span-5', 'col-span-6 md:col-span-4 md:-mb-24', 'col-span-6 md:col-span-3'][i]}>
            <div className={`relative overflow-hidden rounded-[24px] bg-char ${['aspect-[4/5]', 'aspect-[3/4]', 'aspect-square'][i]}`}>
              <div className="absolute inset-0" style={{ background: `radial-gradient(80% 70% at ${30 + i * 20}% 30%, rgba(83,119,182,.16), transparent 70%), #e9e6df` }} />
              <DepthParallax image={im.image} depth={im.depth} accent="transparent" strength={.03} className="absolute inset-0" />
              <span className="absolute bottom-4 left-4 mono text-[10px] uppercase tracking-widest text-black/60">{['Studio', 'Process', 'Detail'][i]} — 0{i + 1}</span>
            </div>
          </ClipReveal>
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
  const stage = useProgressRef(progress, v => Math.min(3, Math.max(0, (v - .38) / .42 * 3.2)));
  const [cur, setCur] = useState(0);
  useMotionValueEvent(progress, 'change', v => setCur(Math.min(3, Math.max(0, Math.round((v - .38) / .42 * 3.2)))));
  return (
    <section ref={ref} className="relative px-4 md:px-[4vw] py-16">
      <div className="grid md:grid-cols-12 gap-6 items-stretch">
        <div className="md:col-span-4 flex flex-col justify-between py-4">
          <SectionLabel n="02">Process</SectionLabel>
          <h2 className="display text-[13vw] md:text-[5.6vw] my-10">Pixel<br />to <span className="serif">product</span></h2>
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
            <Lazy><ProcessShader stage={stage} /></Lazy>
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

/* 4 ─ WORK: horizontal rail, with room to breathe */
function WorkRail() {
  const wrap = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const dist = () => track.current!.scrollWidth - window.innerWidth + 64;
      gsap.to(track.current, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: { trigger: wrap.current, start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 1, invalidateOnRefresh: true },
      });
    });
    return () => ctx.revert();
  }, []);
  return (
    <section ref={wrap} className="relative h-screen overflow-hidden flex flex-col justify-center pt-24">
      <div className="px-5 md:px-[4vw] flex items-end justify-between mb-8 gap-6">
        <div>
          <SectionLabel n="03">Selected work</SectionLabel>
          <h2 className="display text-[10vw] md:text-[4.6vw] mt-4">Things I&apos;ve <span className="serif">built</span></h2>
        </div>
        <Link href="/work" className="mono text-xs uppercase tracking-widest border-b hairline pb-1 shrink-0">All projects →</Link>
      </div>
      <div ref={track} className="flex gap-6 pl-5 md:pl-[4vw] w-max">
        {PROJECTS.map((p, i) => <div key={p.slug} className="w-[78vw] md:w-[42vw] shrink-0"><ProjectCard p={p} i={i} large /></div>)}
        <Link href="/work" className="w-[60vw] md:w-[22vw] shrink-0 aspect-[16/10] self-center rounded-[28px] border hairline grid place-items-center display text-4xl hover:bg-[#141414] hover:text-[#f3f1ec] transition-colors">All work →</Link>
      </div>
    </section>
  );
}

/* 5 ─ CAPABILITIES: bento grid, every service fully visible; two wide cards on top, three below */
function Capabilities() {
  return (
    <section className="px-5 md:px-[4vw] py-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div>
          <SectionLabel n="04">Capabilities</SectionLabel>
          <h2 className="display text-[13vw] md:text-[5.6vw] mt-4">What I <span className="serif">make.</span></h2>
        </div>
        <p className="text-mute max-w-sm">Five disciplines, one person. Design, motion, engineering and the AI behind it.</p>
      </div>
      <div className="relative">
      <div className="relative grid grid-cols-1 md:grid-cols-6 gap-4">
        {SERVICES.map((s, i) => (
          <Reveal key={s.n} delay={(i % 3) * .08} className={i < 2 ? 'md:col-span-3' : 'md:col-span-2'}>
            <Link href="/services"
              className={`group relative flex h-full flex-col justify-between overflow-hidden rounded-[28px] border hairline bg-[#f6f4f0] p-7 md:p-9 transition-all duration-500 hover:-translate-y-1 hover:border-[#5377b6]/40 hover:shadow-[0_24px_60px_-30px_rgba(31,49,96,.4)] ${i < 2 ? 'min-h-[340px]' : 'min-h-[320px]'}`}>
              <span className="pointer-events-none absolute -bottom-[8%] -right-[2%] display font-[200] leading-none text-[#5377b6] opacity-[.08] text-[38vw] md:text-[12vw] transition-opacity duration-500 group-hover:opacity-[.16]">{s.n}</span>
              <div className="relative flex items-center justify-between">
                <span className="mono text-xs text-[#5377b6]">{s.n}</span>
                <span className="w-10 h-10 rounded-full border hairline grid place-items-center -rotate-45 transition-all duration-500 group-hover:rotate-0 group-hover:bg-[#5377b6] group-hover:border-[#5377b6] group-hover:text-white">→</span>
              </div>
              <div className="relative mt-16">
                <h3 className={`display leading-[1.02] ${i < 2 ? 'text-[9vw] md:text-[3.2vw]' : 'text-[8vw] md:text-[2.3vw]'}`}>{s.title}</h3>
                <p className="mt-4 max-w-md text-[15px] leading-relaxed text-black/65">{s.text}</p>
                <div className="mt-6 flex flex-wrap gap-2">
                  {s.tags.map(t => <span key={t} className="rounded-full border border-[#5377b6]/30 text-[#5377b6] px-3.5 py-1 mono text-[10px] uppercase">{t}</span>)}
                </div>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
      </div>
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
    <section ref={root} className="px-5 md:px-[4vw] py-16">
      <SectionLabel n="05">By the numbers</SectionLabel>
      <div className="mt-14 grid grid-cols-2 md:grid-cols-4 border-t hairline">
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

/* 7 ─ STATEMENT: a big quote with an image window */
function Statement() {
  const [noImg, setNoImg] = useState(false);
  return (
    <section className="px-5 md:px-[4vw] py-20 grid md:grid-cols-12 gap-10 items-center">
      <div className="md:col-span-4">
        <ClipReveal>
          <div className="relative aspect-[3/4] rounded-[24px] overflow-hidden bg-char">
            {noImg
              ? <div className="absolute inset-0" style={{ background: 'radial-gradient(70% 60% at 40% 35%, rgba(83,119,182,.2), transparent 70%), #e9e6df' }} />
              : <img src={HOME_IMAGES.quote} alt="" className="absolute inset-0 w-full h-full object-cover" onError={() => setNoImg(true)} />}
          </div>
        </ClipReveal>
      </div>
      <div className="md:col-span-8">
        <SectionLabel n="06">Belief</SectionLabel>
        <ScrollWords className="display text-[9vw] md:text-[4.2vw] !leading-[1.05] mt-8"
          text="Good design is invisible until it's gone. I build the parts nobody notices, so the parts everybody loves can shine." />
        <p className="mono text-xs uppercase tracking-widest text-mute mt-8">— {SITE.name}</p>
      </div>
    </section>
  );
}

/* 8 ─ PUPPETEER */
function Puppeteer() {
  return (
    <section className="relative h-[170vh] overflow-hidden">
      {/* the scene fades in under a cloudy, uneven top edge so there is no hard section line */}
      {/* copy that sits BEHIND the 3D scene: the hanging models can drift over it and hide it */}
      <div className="pointer-events-none absolute inset-0 z-0 hidden md:block px-[4vw]">
        <p className="absolute right-[4vw] top-32 text-mute max-w-[16rem] text-right">You stay in control of every decision. I build what hangs on the other end.</p>
        <div className="absolute left-[4vw] top-[46%] max-w-[15rem]">
          <p className="mono text-[11px] uppercase tracking-[.18em] text-[#5377b6]">On the strings</p>
          <ul className="mt-4 space-y-2 text-[15px] text-black/60">
            {['Websites', 'Commerce', 'Brand & Marketing', 'Software & AI', 'Design'].map(t => <li key={t} className="border-b hairline pb-2">{t}</li>)}
          </ul>
        </div>
        <div className="absolute right-[4vw] top-[52%] max-w-[15rem] text-right">
          <p className="mono text-[11px] uppercase tracking-[.18em] text-[#5377b6]">How it works</p>
          <p className="mt-4 text-[15px] leading-relaxed text-black/60">Every string is one discipline. Pull one and the others move with it, which is why they are built by the same hands.</p>
        </div>
      </div>
      <Lazy className="absolute inset-0 z-[1] puppet-fade"><PuppetScene /></Lazy>
      <div className="relative z-[2] h-full flex flex-col justify-between px-5 md:px-[4vw] pt-32 pb-12 pointer-events-none">
        <div className="flex justify-between items-start gap-8">
          <div>
            <SectionLabel n="07">Control · move to steer, hold click to lift</SectionLabel>
            <Rise as="h2" lines={['You pull', <span key="s" className="serif">the strings.</span>]} className="display text-[11vw] md:text-[5.4vw] mt-6" />
          </div>
        </div>
        <div className="flex justify-end">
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
      <WorkRail />
      <Capabilities />
      <Numbers />
      <Statement />
      <Puppeteer />
    </>
  );
}
