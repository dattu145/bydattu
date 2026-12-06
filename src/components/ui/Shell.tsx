'use client';
import Link from 'next/link';
import { SceneVisible } from '@/components/three/PausableCanvas';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useMotionValue, type MotionValue } from 'framer-motion';
import { NAV, SITE, type Project } from '@/content/site';
import type { StageProps } from '../three/ModelStage';
import type { FXProps } from '../three/ModelFX';

if (typeof window !== 'undefined') gsap.registerPlugin(ScrollTrigger);
const useIso = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

// WebGL is client-only.
export const Backdrop = dynamic(() => import('../three/Backdrop'), { ssr: false });
export const CardHero = dynamic(() => import('../three/CardHero'), { ssr: false });
export const InkBloom = dynamic(() => import('../three/InkBloom'), { ssr: false });
export const ContourField = dynamic(() => import('../three/ContourField'), { ssr: false });
export const ChipBuild = dynamic(() => import('../three/ChipBuild'), { ssr: false });
export const SketchModel = dynamic(() => import('../three/SketchModel'), { ssr: false });
export const HeroBlob = dynamic(() => import('../three/HeroBlob'), { ssr: false });
export const HeroDepth = dynamic(() => import('../three/HeroDepth'), { ssr: false });
export const PixelGame = dynamic(() => import('../game/PixelGame'), { ssr: false });
export const HeroConsole = dynamic(() => import('../three/HeroConsole'), { ssr: false });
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
  // mount on first approach and then keep it: unmounting threw away the WebGL context, shaders and models,
  // so scrolling back showed an empty section until everything rebuilt. Off-screen it is only hidden.
  const [seen, setSeen] = useState(false), [vis, setVis] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { setVis(e.isIntersecting); if (e.isIntersecting) setSeen(true); }, { rootMargin: margin });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, [margin]);
  return <div ref={ref} className={className} style={vis ? undefined : { visibility: 'hidden' }}><SceneVisible.Provider value={vis}>{seen && children}</SceneVisible.Provider></div>;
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
    lenis.current = l; (globalThis as { __lenis?: Lenis }).__lenis = l;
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
    <div ref={el} className="fixed inset-0 z-[70] bg-[#141414] text-[#f3f1ec] items-center justify-center pointer-events-none hidden">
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
/** Stack marquee: logo + name pills that drift on their own, speed up with scroll, and can be dragged
 *  (with momentum) to scrub. Logos are Simple Icons SVGs in /public/icons/stack, tinted via CSS mask. */
export type StackItem = { label: string; icon: string };
export function VelocityMarquee({ items, className = '' }: { items: (string | StackItem)[]; className?: string }) {
  const wrap = useRef<HTMLDivElement>(null), track = useRef<HTMLDivElement>(null);
  const list = items.map(it => typeof it === 'string' ? { label: it, icon: '' } : it);
  useIso(() => {
    const el = track.current!, box = wrap.current!;
    let x = 0, vel = 0, boost = 0, drag = false, lastX = 0, lastT = 0, raf = 0, prev = performance.now();
    const BASE = 60;                                                     // px per second, leftward
    const st = ScrollTrigger.create({ onUpdate: self => { boost = gsap.utils.clamp(-1600, 1600, self.getVelocity() * .5); } });
    // parallax: each logo drifts against its word depending on where it is across the viewport
    const icons = [...el.querySelectorAll<HTMLElement>('[data-plx]')];
    let centres: number[] = [];
    const measure = () => { centres = icons.map(n => { const w = n.parentElement!; return w.offsetLeft + w.offsetWidth / 2; }); };
    measure(); addEventListener('resize', measure); document.fonts?.ready.then(measure);
    const loop = (t: number) => {
      const dt = Math.min(.05, (t - prev) / 1000); prev = t;
      if (!drag) { x -= (BASE + Math.abs(boost)) * dt * Math.sign(boost || 1) ; x += vel * dt; vel *= Math.exp(-dt * 3); }
      boost *= Math.exp(-dt * 4);
      const half = el.scrollWidth / 2; if (half > 0) { x = ((x % half) - half) % half; }
      const skew = gsap.utils.clamp(-8, 8, -(vel + (drag ? 0 : -boost)) / 220);
      el.style.transform = `translate3d(${x}px,0,0) skewX(${skew}deg)`;
      const vw = innerWidth, k = Math.min(70, vw * .045);
      for (let j = 0; j < icons.length; j++) { const d = (centres[j] + x - vw / 2) / vw; if (d > -1 && d < 1) icons[j].style.translate = `${(-d * k).toFixed(1)}px ${(Math.abs(d) * k * .18).toFixed(1)}px`; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const down = (e: PointerEvent) => { drag = true; lastX = e.clientX; lastT = performance.now(); vel = 0; box.setPointerCapture(e.pointerId); box.style.cursor = 'grabbing'; };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      const now = performance.now(), dx = e.clientX - lastX;
      x += dx; vel = dx / Math.max(.001, (now - lastT) / 1000) * .6; lastX = e.clientX; lastT = now;
    };
    const up = () => { drag = false; box.style.cursor = 'grab'; };
    box.addEventListener('pointerdown', down); box.addEventListener('pointermove', move);
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
    return () => { removeEventListener('resize', measure); cancelAnimationFrame(raf); st.kill(); box.removeEventListener('pointerdown', down); box.removeEventListener('pointermove', move); box.removeEventListener('pointerup', up); box.removeEventListener('pointercancel', up); };
  }, []);
  // each logo is woven through its word (like a figure stepping through type):
  // the word sits behind it, and a clipped copy of the word passes back over one side
  // hand-tuned per logo: where it sits, and which part of the word passes back in front
  type Spot = { left: string; top: string; size: number; rot: number; clip: string };
  const SPOTS: Record<string, Spot> = {
    'webgl-cube': { left: '62%', top: '18%', size: .7, rot: -12, clip: '' },
    nextdotjs: { left: '80%', top: '22%', size: .6, rot: -10, clip: '' },
    threedotjs: { left: '44%', top: '18%', size: .64, rot: 10, clip: '' },
    react: { left: '70%', top: '20%', size: .66, rot: -14, clip: '' },
    typescript: { left: '58%', top: '20%', size: .5, rot: 8, clip: '' },
    shopify: { left: '62%', top: '18%', size: .6, rot: -8, clip: '' },
    ai: { left: '76%', top: '16%', size: .56, rot: 0, clip: '' },
    framer: { left: '50%', top: '20%', size: .58, rot: 12, clip: '' },
    blender: { left: '36%', top: '20%', size: .62, rot: -10, clip: '' },
  };
  const spotFor = (icon?: string) => icon ? SPOTS[icon.split('/').pop()!.replace('.svg', '')] : undefined;
  return (
    <div ref={wrap} className={`overflow-hidden py-14 border-y hairline select-none cursor-grab touch-pan-y ${className}`}>
      <div ref={track} className="relative flex gap-12 whitespace-nowrap w-max will-change-transform">
        {[...list, ...list, ...list, ...list].map((it, i) => {
          const sp = spotFor(it.icon);
          const m = it.icon ? `url(${it.icon}) center/contain no-repeat` : '';
          return (
          <span key={i} className="display text-7xl md:text-[6.4vw] flex items-center gap-12">
            <span className={`relative isolate ${i % 2 ? 'serif' : ''}`}>
              {it.label}
              {it.icon && sp && (<>
                <span aria-hidden data-plx className={`pointer-events-none absolute block will-change-[translate] ${i % 2 ? 'bg-[#141414]' : 'bg-[#5377b6]'}`}
                  style={{ left: sp.left, top: sp.top, width: sp.size + 'em', height: sp.size + 'em', transform: `translate(-50%,-50%) rotate(${sp.rot}deg)`,WebkitMask: m, mask: m }} />
                <span aria-hidden className="pointer-events-none absolute inset-0" style={{ clipPath: 'inset(52% 0 0 0)' }}>{it.label}</span>
              </>)}
            </span>
            <span className="text-[3vw]">✺</span>
          </span>
        );})}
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
    <>
    {/* logo sits outside the difference-blended header so its paper fill stays solid */}
    <Link href="/" className="fixed top-4 md:top-5 left-4 md:left-8 z-[51] text-[22px] md:text-3xl text-[#141414] bg-[#F1EFEC] border-[1.5px] md:border-[2px] border-[#141414] px-1.5 md:px-2 pt-0 pb-1 leading-none"><Wordmark /></Link>
    <header className="fixed top-0 inset-x-0 z-50 px-5 md:px-8 pt-5 flex items-center justify-between mix-blend-difference text-white pointer-events-none [&>*]:pointer-events-auto">
      <span aria-hidden className="invisible text-[22px] md:text-3xl border-[1.5px] md:border-[2px] px-1.5 md:px-2 pt-0 pb-1 leading-none"><Wordmark /></span>
      <nav className="hidden md:flex items-center gap-8">
        {NAV.map(n => (
          <Link key={n.href} href={n.href} className="group relative mono text-[11px] uppercase tracking-[.14em]">
            {n.label}
            <span className={`absolute left-0 -bottom-1 h-px bg-current transition-all duration-500 ${path.startsWith(n.href) ? 'w-full' : 'w-0 group-hover:w-full'}`} />
          </Link>
        ))}
      </nav>
      <button aria-label="Menu" onClick={() => setOpen(o => !o)} className="md:hidden mono text-xs">{open ? 'CLOSE' : 'MENU'}</button>
    </header>
    {/* mobile menu: outside the blended header so it is a solid panel. Opens as a circle from the button,
        over a slow-moving blue glow; links rise in one after another. */}
    <div aria-hidden={!open} className={`md:hidden fixed inset-0 z-[49] bg-[#141414] text-[#f3f1ec] overflow-hidden transition-[clip-path] duration-[900ms] ease-[cubic-bezier(.76,0,.24,1)] ${open ? '[clip-path:circle(150%_at_calc(100%-2.5rem)_2.4rem)]' : '[clip-path:circle(0%_at_calc(100%-2.5rem)_2.4rem)] pointer-events-none'}`}>
      <div className="absolute -inset-1/4 opacity-70 animate-[menuGlow_14s_ease-in-out_infinite_alternate]" style={{ background: 'radial-gradient(40% 35% at 30% 30%, rgba(83,119,182,.55), transparent 70%), radial-gradient(35% 30% at 75% 70%, rgba(157,182,227,.3), transparent 70%)' }} />
      <div className="absolute inset-0 opacity-[.07] mix-blend-screen" style={{ backgroundImage: 'repeating-linear-gradient(0deg, #fff 0 1px, transparent 1px 4px)' }} />
      <nav className="relative h-full flex flex-col justify-center px-6 gap-1">
        {NAV.map((n, i) => (
          <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="group flex items-baseline gap-4 overflow-hidden py-1">
            <span className={`mono text-[10px] text-[#9db6e3] transition-all duration-700 ${open ? 'opacity-100' : 'opacity-0'}`} style={{ transitionDelay: open ? `${300 + i * 70}ms` : '0ms' }}>0{i + 1}</span>
            <span className={`display text-[13vw] leading-[1.05] tracking-[-.03em] transition-transform duration-[900ms] ease-[cubic-bezier(.16,1,.3,1)] ${open ? 'translate-y-0' : 'translate-y-[110%]'} ${path.startsWith(n.href) ? 'text-[#9db6e3]' : ''}`} style={{ transitionDelay: open ? `${250 + i * 70}ms` : '0ms' }}>{n.label}</span>
          </Link>
        ))}
        <div className={`mt-10 flex flex-col gap-2 mono text-[10px] uppercase tracking-[.16em] text-white/50 transition-opacity duration-700 ${open ? 'opacity-100 delay-700' : 'opacity-0'}`}>
          <a href={`mailto:${SITE.email}`}>{SITE.email}</a><span>{SITE.status.next}</span>
        </div>
      </nav>
    </div>
    </>
  );
}

export function Footer() {
  return (
    <footer className="on-dark relative text-[#141414] mt-4 md:mt-16 border-t hairline overflow-hidden">
      <div className="px-6 md:px-[4vw] pt-12 md:pt-24 pb-10 grid md:grid-cols-[2fr_1fr_1fr] gap-12">
        <div>
          <p className="eyebrow !text-black/50 mb-6">Have an idea?</p>
          <Link href="/contact" className="display text-7xl md:text-[6vw] hover:opacity-70 transition">Let&apos;s make<br />it <span className="serif">real.</span></Link>
        </div>
        <div className="flex flex-col gap-3 text-sm">
          <p className="eyebrow !text-black/50 mb-2">Index</p>
          {NAV.map(n => <Link key={n.href} href={n.href} className="opacity-70 hover:opacity-100">{n.label}</Link>)}
        </div>
        <div className="flex flex-col gap-3 text-sm">
          <p className="eyebrow !text-black/50 mb-2">Elsewhere</p>
          {SITE.socials.map(s => <a key={s.label} href={s.href} target="_blank" rel="noreferrer" className="opacity-70 hover:opacity-100">{s.label}</a>)}
          <a href={`mailto:${SITE.email}`} className="opacity-70 hover:opacity-100">{SITE.email}</a>
        </div>
      </div>
      <div className="px-6 md:px-[4vw] pb-6 flex flex-wrap gap-4 justify-between mono text-[10px] uppercase tracking-widest opacity-50">
        <span>© {new Date().getFullYear()} {SITE.name}</span>
        <span className="flex gap-5"><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></span>
      </div>
      <Wordmark className="block text-center text-[27vw] leading-[.75] text-black/[.08] -mb-[2vw] select-none" />
    </footer>
  );
}

/** Page header: giant serif title, optional interactive model beside it. */
export type HeaderModel = { file: string; rotation?: [number, number, number]; fit?: number; spin?: number; keep?: string };
/** Shared header for the inner pages, in the home page's language: mono eyebrow with a rule, big display
 *  headline whose second line is the thin blue accent, and either a pencil-sketch model on the right
 *  or drifting blue contour lines when the page has no model. */
export function PageHeader({ eyebrow, lines, sub, model, children, backdrop = false, aside }:
  { eyebrow: string; lines: ReactNode[]; sub?: string; model?: HeaderModel; children?: ReactNode; backdrop?: boolean; aside?: ReactNode; fx?: FXProps; theme?: 'light' | 'dark'; xray?: number }) {
  const ref = useRef<HTMLDivElement>(null), title = useRef<HTMLDivElement>(null);
  useIso(() => {
    const ctx = gsap.context(() => {
      gsap.to(title.current, { yPercent: 18, opacity: .15, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top top', end: 'bottom top', scrub: true } });
    });
    return () => ctx.revert();
  }, []);
  return (
    <div ref={ref} className={`relative flex items-end px-6 md:px-[4vw] pb-16 overflow-hidden ${model ? 'pt-[calc(84px+42svh)] md:pt-36 md:min-h-[92vh]' : 'pt-36 min-h-[68vh]'}`}>
      {model && backdrop && <div className="pointer-events-none absolute inset-0 [mask-image:radial-gradient(75%_80%_at_68%_45%,#000_30%,transparent_80%)]"><Lazy><ContourField /></Lazy></div>}
      {/* paper halo so the contour lines fade out before they reach the model */}
      {model && backdrop && <div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(ellipse 24% 40% at 71% 47%, #f2f0eb 0%, #f2f0eb 55%, rgba(242,240,235,0) 100%)' }} />}
      {aside}
      {/* phones: the model sits in its own band under the nav, the title starts below it (no overlap) */}
      {model
        ? <Lazy className="absolute right-0 top-[84px] md:top-[4vh] w-full md:w-[58vw] h-[42svh] md:h-[88vh]"><SketchModel url={model.file} rotation={model.rotation} fit={model.fit ?? 3.2} spin={model.spin ?? 0} keep={model.keep} /></Lazy>
        : <div className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,#000_55%,transparent)]"><Lazy><ContourField /></Lazy></div>}
      <div ref={title} className="relative z-10 pointer-events-none max-w-[60rem]">
        <p className="mono text-[11px] uppercase tracking-[.18em] text-black/50 flex items-center gap-4 mb-8"><span className="h-px w-10 bg-black/25" />{eyebrow}</p>
        <Rise lines={lines} className="display text-[13vw] md:text-[6.4vw] !leading-[1.08] tracking-[-.03em]" />
        {sub && <Reveal delay={.4}><p className="mt-8 max-w-md text-lg text-black/60 leading-relaxed">{sub}</p></Reveal>}
        {children && <div className="pointer-events-auto">{children}</div>}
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
            style={{ background: `radial-gradient(70% 60% at ${30 + (i * 23) % 50}% 35%, rgba(83,119,182,.16), transparent 70%), #e9e6df` }}>
            <span className="absolute -right-[3%] -bottom-[22%] display text-[26vw] md:text-[19vw] text-black/[.07] select-none">{p.title.charAt(0)}</span>
          </div>
          <DepthParallax image={p.image} depth={p.depth} accent="transparent" className="absolute inset-0 transition-transform duration-[1.6s] group-hover:scale-[1.06]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          <span className="absolute top-6 left-6 mono text-[11px] text-black/70">{String(i + 1).padStart(2, '0')} — {p.tags.join(' / ')}</span>
          <div className="absolute bottom-0 inset-x-0 p-7 flex items-end justify-between gap-6 text-[#141414]">
            <div>
              <p className="mono text-[11px] uppercase tracking-widest opacity-60 mb-2">{p.client} · {p.year}</p>
              <h3 className="display text-5xl md:text-7xl">{p.title}</h3>
            </div>
            <span className="shrink-0 w-14 h-14 rounded-full bg-[#141414] text-[#f3f1ec] grid place-items-center -rotate-45 group-hover:rotate-0 transition-transform duration-700">→</span>
          </div>
        </div>
      </Link>
    </ClipReveal>
  );
}
