'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useGLTF } from '@react-three/drei';

/* Page loader: before a page is shown, every 3D model it uses is downloaded (byte-accurate progress),
   handed to three's GLTF cache, and the fonts are settled, so nothing pops in while you scroll.
   Shown on the first page you land on; later client-side navigations reuse the cache. */

const ASSETS: Record<string, string[]> = {
  '/': ['/images/puppet/brand.png', '/images/puppet/software.png', '/images/puppet/design.png', '/models/crane.glb', '/models/chip.glb', '/models/hand-rig2.glb', '/models/macintosh.glb', '/models/bag.glb', ...['room90s', 'eventstand', 'cart', 'fabric', 'shoes', 'gamingpc', 'retropc', 'robot', 'studio', 'spray'].map(n => `/models/sf/${n}.glb`)],
  '/work': ['/models/cabinet.glb'],
  '/services': [],
  '/about': ['/models/pen.glb'],
  '/contact': ['/models/telephone.glb'],
};
const listFor = (path: string) => ASSETS[path] ?? [];

async function fetchWithProgress(url: string, onBytes: (n: number, total: number) => void) {
  const res = await fetch(url);
  const total = +(res.headers.get('content-length') ?? 0);
  if (!res.body) { const b = await res.arrayBuffer(); onBytes(b.byteLength, b.byteLength); return; }
  const reader = res.body.getReader(); let got = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; got += value.length; onBytes(got, total || got); }
}

export default function PageLoader() {
  const path = usePathname();
  const [pct, setPct] = useState(0), [done, setDone] = useState(false), [gone, setGone] = useState(false);
  const shown = useRef(0);

  useEffect(() => {
    const lenis = (globalThis as { __lenis?: { stop(): void; start(): void } }).__lenis;
    lenis?.stop(); document.documentElement.style.overflow = 'hidden';
    // phones: only the first capability scene blocks the loader; the other scenes download in the background
    const all = listFor(path), phone = matchMedia('(max-width: 767px)').matches;
    const later = phone ? all.filter(u => u.includes('/sf/') && !u.includes('room90s')) : [];
    const urls = all.filter(u => !later.includes(u));
    const got = urls.map(() => 0), tot = urls.map(() => 1);
    let target = 0, raf = 0, alive = true;
    const update = () => { const a = got.reduce((s, x) => s + x, 0), b = tot.reduce((s, x) => s + x, 0); target = urls.length ? (a / b) * 92 : 92; };
    // the counter eases toward the real figure so it never jumps
    const tick = () => { shown.current += (target - shown.current) * .12; setPct(Math.min(100, Math.round(shown.current))); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    const min = new Promise(r => setTimeout(r, 900));
    Promise.all([
      ...urls.map((u, i) => fetchWithProgress(u, (n, t) => { got[i] = n; tot[i] = t; update(); }).catch(() => { got[i] = tot[i]; update(); })),
      document.fonts?.ready, min,
    ]).then(() => {
      urls.filter(u => u.endsWith('.glb')).forEach(u => useGLTF.preload(u));   // served from the HTTP cache now, parsed into three's cache
      target = 96;
      // fetch the home 3D scene code while the loader is still up, so the puppet section has nothing left to download
      if (path === '/') { import('../three/Scenes'); import('../three/ProcessShader'); import('./CapabilityList'); }
      later.forEach((u, i) => setTimeout(() => useGLTF.preload(u), 1500 + i * 400));
      // home: hold until the hero puppet has actually drawn (capped, so a WebGL failure never traps the loader)
      const hero = path !== '/' || (window as { __heroReady?: boolean }).__heroReady ? Promise.resolve()
        : new Promise<void>(r => { addEventListener('hero-ready', () => r(), { once: true }); setTimeout(r, 8000); });
      return hero;
    }).then(() => {
      target = 100;
      setTimeout(() => { if (!alive) return; setDone(true); lenis?.start(); document.documentElement.style.overflow = ''; setTimeout(() => setGone(true), 1100); }, 450);
    });
    return () => { alive = false; cancelAnimationFrame(raf); lenis?.start(); document.documentElement.style.overflow = ''; };
    // first landing only: later navigations keep the loader dismissed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (gone) return null;
  return (
    <div className={`fixed inset-0 z-[300] bg-[#f3f1ec] text-[#141414] transition-[clip-path] duration-[1s] ease-[cubic-bezier(.76,0,.24,1)] ${done ? '[clip-path:inset(0_0_100%_0)]' : '[clip-path:inset(0_0_0_0)]'}`}>
      <div className="absolute inset-0 flex flex-col justify-between p-5 md:p-8">
        <div className="flex justify-between mono text-[10px] md:text-[11px] uppercase tracking-[.18em] text-black/50">
          <span>bydattu<span className="text-[#5377b6]">.</span></span>
          <span>Loading scenes</span>
        </div>
        <div>
          <p className="display tabular-nums leading-[.8] tracking-[-.05em] text-[26vw] md:text-[14vw]">
            {pct}<span className="text-[#5377b6] font-[200]">%</span>
          </p>
          <div className="mt-5 md:mt-8 h-[2px] w-full bg-black/10 overflow-hidden">
            <div className="h-full bg-[#5377b6] origin-left transition-transform duration-150" style={{ transform: `scaleX(${pct / 100})` }} />
          </div>
          <div className="mt-3 flex justify-between mono text-[10px] uppercase tracking-[.16em] text-black/45">
            <span>Models · shaders · type</span><span>{pct < 100 ? 'Preparing' : 'Ready'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
