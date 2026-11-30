'use client';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useMotionValue, type MotionValue } from 'framer-motion';
import { NAV, SITE, MODELS, type Project } from '@/content/site';
import type { StageProps } from '../three/ModelStage';
import type { FXProps } from '../three/ModelFX';

if (typeof window !== 'undefined') gsap.registerPlugin(ScrollTrigger);
const useIso = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

// WebGL is client-only.
export const Backdrop = dynamic(() => import('../three/Backdrop'), { ssr: false });
export const CardHero = dynamic(() => import('../three/CardHero'), { ssr: false });
export const HeroDepth = dynamic(() => import('../three/HeroDepth'), { ssr: false });
export const ModelStage = dynamic<StageProps>(() => import('../three/ModelStage'), { ssr: false });
export const ModelFX = dynamic<FXProps>(() => import('../three/ModelFX'), { ssr: false });
export const DepthParallax = dynamic(() => import('../three/DepthParallax'), { ssr: false });
export const ParticleField = dynamic(() => import('../three/ParticleField'), { ssr: false });
export const CreationScene = dynamic(() => import('../three/Scenes').then(m => m.CreationScene), { ssr: false });
export const ProcessShader = dynamic(() => import('../three/ProcessShader'), { ssr: false });
export const SilkShader = dynamic(() => import('../three/SilkShader'), { ssr: false });
export const LightShader = dynamic(() => import('../three/LightShader'), { ssr: false });
export const PuppetScene = dynamic(() => import('../three/Scenes').then(m => m.PuppetScene), { ssr: false });

/**
 * Mounts its children (a WebGL scene) only while near the viewport.
 * Browsers allow ~16 live WebGL contexts; without this, scenes further up the page get silently killed.
 */
export function Lazy({ children, className = 'absolute inset-0', margin = '30% 0px' }: { children: ReactNode; className?: string; margin?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: margin });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, [margin]);
  return <div ref={ref} className={className}>{on && children}</div>;
}

/* ───────── scroll progress (rect-measured, used by WebGL) ───────── */
export function useSectionProgress(mode: 'pin' | 'exit' | 'pass' = 'pin') {
  const ref = useRef<HTMLDivElement>(null);
  const mv = useMotionValue(0);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const el = ref.current;
      if (el) {
        const r = el.getBoundingClientRect(), vh = window.innerHeight;
        // pass: 0 when the section's top enters the bottom of the screen, 1 when its bottom leaves the top
        const v = mode === 'pass'
          ? Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)))
          : Math.min(1, Math.max(0, -r.top / (mode === 'pin' ? Math.max(1, r.height - vh) : Math.max(1, r.height))));
        if (Math.abs(v - mv.get()) > 1e-4) mv.set(v);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mode, mv]);
  return { ref, progress: mv };
}
export function useProgressRef(mv: MotionValue<number>, map: (v: number) => number = v => v, initial = 0) {
  const r = useRef(initial);
  useEffect(() => { r.current = map(mv.get()); return mv.on('change', v => { r.current = map(v); }); }, [mv]); // eslint-disable-line
  return r;
}

/* ───────── smooth scroll + GSAP sync + page curtain ───────── */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const lenis = useRef<Lenis | null>(null);
  useEffect(() => {
    const l = new Lenis({ lerp: .09 });
    lenis.current = l;
    l.on('scroll', ScrollTrigger.update);
    const raf = (t: number) => l.raf(t * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    return () => { gsap.ticker.remove(raf); l.destroy(); };
  }, []);
  useEffect(() => {
    lenis.current?.scrollTo(0, { immediate: true });
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }, [pathname]);
  return <>{children}<Curtain /></>;
}

/** Ink curtain that lifts off the page on every route change. */
function Curtain() {
  const path = usePathname();
  const el = useRef<HTMLDivElement>(null);
  const label = NAV.find(n => path.startsWith(n.href))?.label ?? SITE.name;
  useIso(() => {
    const tl = gsap.timeline();
    tl.set(el.current, { yPercent: 0, display: 'flex' })
      .fromTo(el.current!.querySelector('span'), { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .45, ease: 'power3.out' })
      .to(el.current, { yPercent: -100, duration: .9, ease: 'expo.inOut' }, '+=.15')
      .set(el.current, { display: 'none' });
    return () => { tl.kill(); };
  }, [path]);
  return (
    <div ref={el} className="fixed inset-0 z-[70] bg-white text-black items-center justify-center pointer-events-none hidden">
      <span className="display text-[11vw]">{label}</span>
    </div>
  );
}

/* ───────── GSAP reveal primitives ───────── */
/** Splits a headline into characters that rise into view, line by line. */
export function Rise({ lines, className = '', delay = 0, as: Tag = 'h1' }: { lines: ReactNode[]; className?: string; delay?: number; as?: 'h1' | 'h2' | 'p' }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useIso(() => {
    const chars = ref.current!.querySelectorAll('.split-char');
    const ctx = gsap.context(() => {
      gsap.fromTo(chars, { yPercent: 115, rotate: 6 }, {
        yPercent: 0, rotate: 0, duration: 1.1, ease: 'expo.out', stagger: .018, delay,
        scrollTrigger: { trigger: ref.current, start: 'top 88%' },
      });
    });
    return () => ctx.revert();
  }, []);
  const split = (n: ReactNode): ReactNode => {
    if (typeof n === 'string') return [...n].map((c, i) => <span key={i} className="split-char">{c === ' ' ? ' ' : c}</span>);
    if (n && typeof n === 'object' && 'props' in n) {
      const el = n as React.ReactElement<{ children?: ReactNode; className?: string }>;
      return <span className={el.props.className}>{split(el.props.children)}</span>;
    }
    return n;
  };
  return (
    <Tag ref={ref} className={className}>
      {lines.map((l, i) => <span key={i} className="split-line">{split(l)}</span>)}
    </Tag>
  );
}

/** Fades and lifts children in when scrolled into view. */
export function Reveal({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useIso(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(ref.current, { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: 1.2, ease: 'expo.out', delay,
        scrollTrigger: { trigger: ref.current, start: 'top 90%' } });
    });
    return () => ctx.revert();
  }, []);
  return <div ref={ref} className={className}>{children}</div>;
}

/** Wipes a block open with a clip-path as it scrolls in (used for images and cards). */
export function ClipReveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useIso(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(ref.current, { clipPath: 'inset(18% 12% 18% 12% round 24px)' }, {
        clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
        scrollTrigger: { trigger: ref.current, start: 'top 95%', end: 'top 35%', scrub: true },
      });
    });
    return () => ctx.revert();
  }, []);
  return <div ref={ref} className={className}>{children}</div>;
}

/** Paragraph whose words darken one by one, scrubbed to scroll. */
export function ScrollWords({ text, className = '' }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useIso(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(ref.current!.querySelectorAll('span'), { opacity: .14 }, { opacity: 1, stagger: .05, ease: 'none',
        scrollTrigger: { trigger: ref.current, start: 'top 80%', end: 'bottom 45%', scrub: true } });
    });
    return () => ctx.revert();
  }, []);
  return <p ref={ref} className={className}>{text.split(' ').map((w, i) => <span key={i} className="inline-block mr-[.25em]">{w}</span>)}</p>;
}

/** Marquee driven by GSAP; scroll direction and speed push it along. */
export function VelocityMarquee({ items, className = '' }: { items: string[]; className?: string }) {
  const track = useRef<HTMLDivElement>(null);
  useIso(() => {
    const tween = gsap.to(track.current, { xPercent: -50, ease: 'none', duration: 30, repeat: -1 });
    const st = ScrollTrigger.create({
      onUpdate: self => {
        const v = self.getVelocity() / 300;
        gsap.to(tween, { timeScale: (self.direction || 1) * Math.max(1, Math.abs(v)), duration: .3, overwrite: true });
        gsap.to(track.current, { skewX: gsap.utils.clamp(-10, 10, -v), duration: .4, overwrite: 'auto' });
      },
    });
    return () => { tween.kill(); st.kill(); };
  }, []);
  return (
    <div className={`overflow-hidden py-10 border-y hairline ${className}`}>
      <div ref={track} className="flex gap-12 whitespace-nowrap w-max">
        {[...items, ...items].map((s, i) => (
          <span key={i} className="display text-7xl md:text-[6.4vw] flex items-center gap-12">
            <span className={i % 2 ? 'serif' : ''}>{s}</span><span className="text-[3vw]">✺</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/* ───────── layout pieces ───────── */
/** Section wrapper (theme switching removed; kept for structure). */
export function Zone({ children, className = '', id }: { theme?: 'light' | 'dark'; children: ReactNode; className?: string; id?: string }) {
  return <section id={id} className={`relative ${className}`}>{children}</section>;
}

export function Wordmark({ className = '' }: { className?: string }) {
  return <span className={`display tracking-[-.06em] ${className}`}>bydattu<span className="opacity-40">.</span></span>;
}

export function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  return (
    <header className="fixed top-0 inset-x-0 z-50 px-5 md:px-8 pt-5 flex items-center justify-between mix-blend-difference text-white">
      <Link href="/" className="text-3xl"><Wordmark /></Link>
      <nav className="hidden md:flex items-center gap-8">
        {NAV.map(n => (
          <Link key={n.href} href={n.href} className="group relative mono text-[11px] uppercase tracking-[.14em]">
            {n.label}
            <span className={`absolute left-0 -bottom-1 h-px bg-current transition-all duration-500 ${path.startsWith(n.href) ? 'w-full' : 'w-0 group-hover:w-full'}`} />
          </Link>
        ))}
      </nav>
      <button aria-label="Menu" onClick={() => setOpen(o => !o)} className="md:hidden mono text-xs">{open ? 'CLOSE' : 'MENU'}</button>
      {open && (
        <div className="fixed inset-0 -z-10 bg-ink flex flex-col justify-center gap-2 px-6 md:hidden">
          {NAV.map(n => <Link key={n.href} href={n.href} className="display text-6xl">{n.label}</Link>)}
        </div>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="on-dark relative bg-char text-white mt-40 rounded-t-[40px] overflow-hidden">
      <div className="px-6 md:px-[4vw] pt-24 pb-10 grid md:grid-cols-[2fr_1fr_1fr] gap-12">
        <div>
          <p className="eyebrow !text-white/50 mb-6">Have an idea?</p>
          <Link href="/contact" className="display text-7xl md:text-[6vw] hover:opacity-70 transition">Let&apos;s make<br />it <span className="serif">real.</span></Link>
        </div>
        <div className="flex flex-col gap-3 text-sm">
          <p className="eyebrow !text-white/50 mb-2">Index</p>
          {NAV.map(n => <Link key={n.href} href={n.href} className="opacity-70 hover:opacity-100">{n.label}</Link>)}
        </div>
        <div className="flex flex-col gap-3 text-sm">
          <p className="eyebrow !text-white/50 mb-2">Elsewhere</p>
          {SITE.socials.map(s => <a key={s.label} href={s.href} target="_blank" rel="noreferrer" className="opacity-70 hover:opacity-100">{s.label}</a>)}
          <a href={`mailto:${SITE.email}`} className="opacity-70 hover:opacity-100">{SITE.email}</a>
        </div>
      </div>
      <div className="px-6 md:px-[4vw] pb-6 flex flex-wrap gap-4 justify-between mono text-[10px] uppercase tracking-widest opacity-50">
        <span>© {new Date().getFullYear()} {SITE.person}</span>
        <span>3D models via Sketchfab (CC BY): {Object.values(MODELS).map((m, i) => (
          <a key={m.file} href={m.url} target="_blank" rel="noreferrer" className="underline">{i ? ', ' : ''}{m.title} by {m.author}</a>))}</span>
        <span className="flex gap-5"><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></span>
      </div>
      <Wordmark className="block text-center text-[27vw] leading-[.75] text-white/[.08] -mb-[2vw] select-none" />
    </footer>
  );
}

/** Page header: giant serif title, optional interactive model beside it. */
export function PageHeader({ eyebrow, lines, sub, fx, model }:
  { eyebrow: string; lines: ReactNode[]; sub?: string; fx?: FXProps; model?: { file: string; rotation?: [number, number, number] }; theme?: 'light' | 'dark'; xray?: number }) {
  const { ref, progress: mv } = useSectionProgress('exit');
  const prog = useProgressRef(mv, v => .6 + v * 1.4, .6);
  const title = useRef<HTMLDivElement>(null);
  useIso(() => {
    const ctx = gsap.context(() => {
      gsap.to(title.current, { yPercent: 30, opacity: .2, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top top', end: 'bottom top', scrub: true } });
    });
    return () => ctx.revert();
  }, []);
  return (
    <div ref={ref} className="relative min-h-screen flex items-end px-6 md:px-[4vw] pt-32 pb-14 overflow-hidden">
      {fx && <div className="absolute right-0 top-[6vh] w-full md:w-[58vw] h-[88vh]"><ModelFX {...fx} /></div>}
      {!fx && model && <div className="absolute right-0 top-[6vh] w-full md:w-[55vw] h-[84vh]"><ModelStage url={model.file} progress={prog} xray={.4} fit={1.8} camZ={4.6} rotation={model.rotation} /></div>}
      <div ref={title} className="relative z-10 pointer-events-none">
        <p className="eyebrow mb-6">{eyebrow}</p>
        <Rise lines={lines} className="display text-[15vw] md:text-[7vw]" />
        {sub && <Reveal delay={.4}><p className="mt-8 max-w-md text-lg text-mute">{sub}</p></Reveal>}
      </div>
    </div>
  );
}

export function ProjectCard({ p, i, large = false }: { p: Project; i: number; large?: boolean }) {
  return (
    <ClipReveal>
      <Link href={`/work/${p.slug}`} className="group block">
        <div className={`relative overflow-hidden rounded-[28px] bg-char ${large ? 'aspect-[16/10]' : 'aspect-[4/5]'}`}>
          <div className="absolute inset-0 transition-transform duration-[1.6s] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.06]"
            style={{ background: `radial-gradient(70% 60% at ${30 + (i * 23) % 50}% 35%, rgba(244,245,247,.16), transparent 70%), #0f0f11` }}>
            <span className="absolute -right-[3%] -bottom-[22%] display text-[26vw] md:text-[19vw] text-white/[.07] select-none">{p.title.charAt(0)}</span>
          </div>
          <DepthParallax image={p.image} depth={p.depth} accent="transparent" className="absolute inset-0 transition-transform duration-[1.6s] group-hover:scale-[1.06]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          <span className="absolute top-6 left-6 mono text-[11px] text-white/70">{String(i + 1).padStart(2, '0')} — {p.tags.join(' / ')}</span>
          <div className="absolute bottom-0 inset-x-0 p-7 flex items-end justify-between gap-6 text-white">
            <div>
              <p className="mono text-[11px] uppercase tracking-widest opacity-60 mb-2">{p.client} · {p.year}</p>
              <h3 className="display text-5xl md:text-7xl">{p.title}</h3>
            </div>
            <span className="shrink-0 w-14 h-14 rounded-full bg-white text-black grid place-items-center -rotate-45 group-hover:rotate-0 transition-transform duration-700">→</span>
          </div>
        </div>
      </Link>
    </ClipReveal>
  );
}
