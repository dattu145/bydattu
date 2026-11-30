'use client';
import Link from 'next/link';
import { useLayoutEffect, useRef, useState } from 'react';
import { motion, useTransform, useMotionValueEvent } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Lazy, CardHero, HeroDepth, DepthParallax, ProcessShader, SilkShader, LightShader, PuppetScene, ProjectCard, Reveal, Rise, ScrollWords, VelocityMarquee, ClipReveal,
  useSectionProgress as usePin, useProgressRef,
} from '@/components/ui/Shell';
import { HOME_IMAGES, PROJECTS, SERVICES, SITE, STATS } from '@/content/site';

if (typeof window !== 'undefined') gsap.registerPlugin(ScrollTrigger);

/** card timeline: prints in from halftone (0→.35) · whole (.35→.7) · dissolves to dots (.7→1) */
const burnState = (v: number) => v < .35 ? 1 - v / .35 : v > .7 ? (v - .7) / .3 : 0;

function SectionLabel({ n, children }: { n: string; children: React.ReactNode }) {
  return <p className="eyebrow flex items-center gap-3"><span className="text-ink">{n}</span><span className="h-px w-10 bg-ink/20" />{children}</p>;
}

/* 1 ─ HERO */
function Hero() {
  const { ref, progress } = usePin('pin');
  const burn = useProgressRef(progress, burnState, 1);
  const depth = useProgressRef(progress);
  return (
    <section ref={ref} className="relative h-[400vh]">
      <div className="sticky top-0 h-screen overflow-hidden">
        <div className="absolute inset-0"><Lazy><HeroDepth scroll={depth} /></Lazy></div>
        <h1 className="sr-only">Datta Vignesh</h1>
        <Lazy><CardHero burn={burn} /></Lazy>
        <div className="absolute top-[12vh] inset-x-0 px-6 md:px-8 flex justify-between mono text-[11px] uppercase tracking-[.16em] pointer-events-none">
          <span className="text-mute">{SITE.role}</span>
          <span className="text-mute">Tap the card to flip</span>
        </div>
        <div className="absolute bottom-6 inset-x-0 flex justify-center pointer-events-none">
          <span className="mono text-[10px] uppercase tracking-[.3em] text-mute">Scroll</span>
        </div>
      </div>
    </section>
  );
}

/* 2 ─ MANIFESTO + depth-parallax image strip */
function Manifesto() {
  return (
    <section className="px-5 md:px-[4vw] pt-40 pb-24">
      <div className="grid md:grid-cols-12 gap-8">
        <div className="md:col-span-3"><SectionLabel n="01">Hello, I&apos;m Dattu</SectionLabel></div>
        <ScrollWords className="md:col-span-9 display text-[9vw] md:text-[4.4vw] !leading-[1.02]"
          text="I design and engineer websites, products and AI systems that people don't just use. They feel them, remember them, and come back to them." />
      </div>
      <div className="grid grid-cols-12 gap-4 md:gap-6 mt-24 items-end">
        {HOME_IMAGES.intro.map((im, i) => (
          <ClipReveal key={im.image} className={['col-span-12 md:col-span-5', 'col-span-6 md:col-span-4 md:-mb-24', 'col-span-6 md:col-span-3'][i]}>
            <div className={`relative overflow-hidden rounded-[24px] bg-char ${['aspect-[4/5]', 'aspect-[3/4]', 'aspect-square'][i]}`}>
              <div className="absolute inset-0" style={{ background: `radial-gradient(80% 70% at ${30 + i * 20}% 30%, rgba(244,245,247,.16), transparent 70%), #0f0f11` }} />
              <DepthParallax image={im.image} depth={im.depth} accent="transparent" strength={.03} className="absolute inset-0" />
              <span className="absolute bottom-4 left-4 mono text-[10px] uppercase tracking-widest text-white/60">{['Studio', 'Process', 'Detail'][i]} — 0{i + 1}</span>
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
  const stage = useProgressRef(progress, v => Math.min(3, Math.max(0, (v - .18) / .55 * 3.4)));
  const [cur, setCur] = useState(0);
  useMotionValueEvent(progress, 'change', v => setCur(Math.min(3, Math.max(0, Math.round((v - .18) / .55 * 3.4)))));
  return (
    <section ref={ref} className="relative px-4 md:px-[4vw] py-32">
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
        <div className="md:col-span-8 border-2 border-ink bg-stone shadow-[8px_8px_0_rgba(255,255,255,.85)] flex flex-col">
          <div className="h-9 border-b-2 border-ink flex items-center gap-3 px-3 bg-[repeating-linear-gradient(0deg,rgba(255,255,255,.85)_0_1px,transparent_1px_3px)]">
            <span className="w-4 h-4 border-2 border-ink bg-stone" />
            <span className="mx-auto px-3 bg-stone mono text-xs uppercase">Process.app — stage {String(cur + 1).padStart(2, '0')}: {STAGES[cur][0]}</span>
          </div>
          <div className="relative flex-1 min-h-[64vh]">
            <Lazy><ProcessShader stage={stage} /></Lazy>
            <div className="absolute bottom-0 inset-x-0 flex border-t-2 border-ink bg-stone">
              {STAGES.map(([t], i) => (
                <div key={t} className={`flex-1 py-2 text-center mono text-[10px] uppercase tracking-widest border-r-2 last:border-r-0 border-ink transition-colors ${i === cur ? 'bg-white text-black' : ''}`}>{t}</div>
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
        <Link href="/work" className="w-[60vw] md:w-[22vw] shrink-0 aspect-[16/10] self-center rounded-[28px] border hairline grid place-items-center display text-4xl hover:bg-white hover:text-black transition-colors">All work →</Link>
      </div>
    </section>
  );
}

/* 5 ─ CAPABILITIES: full-width index; hovering a row opens it */
function Capabilities() {
  const [open, setOpen] = useState(0);
  return (
    <section className="px-5 md:px-[4vw] py-32">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
        <div>
          <SectionLabel n="04">Capabilities</SectionLabel>
          <h2 className="display text-[13vw] md:text-[7vw] mt-4">What I <span className="acid">make.</span></h2>
        </div>
        <p className="text-mute max-w-sm">Five disciplines, one person. Design, motion, engineering and the AI behind it.</p>
      </div>
      <div className="border-t hairline">
        {SERVICES.map((s, i) => {
          const on = open === i;
          return (
            <Link key={s.n} href="/services" onMouseEnter={() => setOpen(i)} className="group block border-b hairline">
              <div className="grid grid-cols-[3rem_1fr_auto] md:grid-cols-[6rem_1fr_auto] items-center gap-6 py-7">
                <span className={`mono text-xs transition-colors ${on ? 'acid' : 'text-mute'}`}>{s.n}</span>
                <h3 className={`display text-[9vw] md:text-[4.6vw] leading-none transition-all duration-500 ${on ? 'translate-x-3' : 'opacity-40'}`}>{s.title}</h3>
                <span className={`w-12 h-12 rounded-full border hairline grid place-items-center transition-all duration-500 ${on ? 'bg-white text-black rotate-0' : '-rotate-45'}`}>→</span>
              </div>
              <div className="grid transition-[grid-template-rows] duration-500 ease-out" style={{ gridTemplateRows: on ? '1fr' : '0fr' }}>
                <div className="overflow-hidden">
                  <div className="grid md:grid-cols-[6rem_1fr_1fr] gap-6 pb-10">
                    <span />
                    <p className="text-white/70 text-lg max-w-xl">{s.text}</p>
                    <div className="flex flex-wrap gap-2 md:justify-end content-start">
                      {s.tags.map(t => <span key={t} className="rounded-full border hairline px-4 py-1.5 mono text-[11px] uppercase">{t}</span>)}
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

/* 6 ─ NUMBERS: a dark room; your cursor is the light that reveals the figures */
const SPOTS = [
  'md:left-[6%] md:top-[18%] md:text-[13vw]',
  'md:right-[8%] md:top-[26%] md:text-[8vw]',
  'md:left-[34%] md:top-[48%] md:text-[10vw]',
  'md:right-[12%] md:bottom-[10%] md:text-[11vw]',
];
function Numbers() {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = root.current!;
    const move = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--lx', `${e.clientX - r.left}px`);
      el.style.setProperty('--ly', `${e.clientY - r.top}px`);
    };
    window.addEventListener('mousemove', move);
    const ctx = gsap.context(() => {
      el.querySelectorAll<HTMLElement>('[data-count]').forEach(n => {
        const o = { v: 0 }, end = Number(n.dataset.count);
        gsap.to(o, { v: end, duration: 2.2, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 60%' }, onUpdate: () => { n.textContent = String(Math.round(o.v)); } });
      });
    }, el);
    return () => { window.removeEventListener('mousemove', move); ctx.revert(); };
  }, []);
  // the same figures drawn twice: a dim layer, and a lit layer masked to the beam
  const layer = (lit: boolean) => (
    <div aria-hidden={lit} className="absolute inset-0 grid grid-cols-2 md:block gap-10 p-6 md:p-0 content-center pointer-events-none"
      style={lit ? { WebkitMaskImage: 'radial-gradient(340px circle at var(--lx, 30%) var(--ly, 40%), #000 30%, transparent 75%)', maskImage: 'radial-gradient(340px circle at var(--lx, 30%) var(--ly, 40%), #000 30%, transparent 75%)' } : undefined}>
      {STATS.map((s, i) => (
        <div key={s.label} className={`md:absolute ${SPOTS[i]} text-[18vw]`}>
          <p className={`display leading-[.85] ${lit ? 'text-white' : 'text-white/[.07]'}`}>
            <span data-count={s.value}>0</span><span className={lit ? 'acid' : ''}>{s.suffix}</span>
          </p>
          <p className={`mono text-[11px] uppercase tracking-[.25em] mt-3 ${lit ? 'text-white/70' : 'text-white/[.08]'}`}>{s.label}</p>
        </div>
      ))}
    </div>
  );
  return (
    <section ref={root} className="relative h-screen min-h-[720px] overflow-hidden bg-[#050507] cursor-none">
      <Lazy><LightShader /></Lazy>
      {layer(false)}
      {layer(true)}
      <div className="absolute top-0 inset-x-0 flex justify-between px-5 md:px-[4vw] pt-24 pointer-events-none">
        <p className="eyebrow !text-white/40"><span className="acid">05</span> — By the numbers</p>
        <p className="eyebrow !text-white/40 text-right">The room is dark.<br />Your cursor is the light.</p>
      </div>
    </section>
  );
}

/* 7 ─ STATEMENT: a big quote with an image window */
function Statement() {
  const [noImg, setNoImg] = useState(false);
  return (
    <section className="px-5 md:px-[4vw] py-40 grid md:grid-cols-12 gap-10 items-center">
      <div className="md:col-span-4">
        <ClipReveal>
          <div className="relative aspect-[3/4] rounded-[24px] overflow-hidden bg-char">
            {noImg
              ? <div className="absolute inset-0" style={{ background: 'radial-gradient(70% 60% at 40% 35%, rgba(244,245,247,.2), transparent 70%), #0f0f11' }} />
              : <img src={HOME_IMAGES.quote} alt="" className="absolute inset-0 w-full h-full object-cover" onError={() => setNoImg(true)} />}
          </div>
        </ClipReveal>
      </div>
      <div className="md:col-span-8">
        <SectionLabel n="06">Belief</SectionLabel>
        <ScrollWords className="display text-[9vw] md:text-[4.2vw] !leading-[1.05] mt-8"
          text="Good design is invisible until it's gone. I build the parts nobody notices, so the parts everybody loves can shine." />
        <p className="mono text-xs uppercase tracking-widest text-mute mt-8">— {SITE.person}</p>
      </div>
    </section>
  );
}

/* 8 ─ PUPPETEER */
function Puppeteer() {
  return (
    <section className="relative h-[170vh] overflow-hidden">
      <Lazy><PuppetScene /></Lazy>
      <div className="relative h-full flex flex-col justify-between px-5 md:px-[4vw] pt-32 pb-12 pointer-events-none">
        <div className="flex justify-between items-start gap-8">
          <div>
            <SectionLabel n="07">Control · move to steer, hold click to lift</SectionLabel>
            <Rise as="h2" lines={['You pull', <span key="s" className="serif">the strings.</span>]} className="display text-[11vw] md:text-[5.4vw] mt-6" />
          </div>
          <p className="hidden md:block text-mute max-w-[16rem] text-right">You stay in control of every decision. I build what hangs on the other end.</p>
        </div>
        <div className="flex justify-end">
          <Link href="/contact" className="pointer-events-auto inline-flex rounded-full bg-white text-black px-9 py-4 font-medium hover:scale-105 transition">Start a project →</Link>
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
      <VelocityMarquee items={['WebGL', 'GLSL', 'Next.js', 'Three.js', 'Shopify', 'AI Systems', 'Motion']} />
      <WorkRail />
      <Capabilities />
      <Numbers />
      <Statement />
      <Puppeteer />
    </>
  );
}
