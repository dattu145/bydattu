'use client';
import { useEffect, useRef } from 'react';
import type { CraneState } from '../three/CraneFlight';

/* Home hero visual (alternative to the WebGL blob): a cluster of solid dots that keeps re-arranging itself —
   a ring of dots around a soft disc → a 5×5 grid of dots and squares with one merged big circle → a loose
   scatter → back to the ring. Dots ease to their new places one after another, the cursor pushes them away.
   Removable: page.tsx switches between this and <HeroBlob/> with HERO_VISUAL. */

type Dot = { x: number; y: number; r: number; sq: number }; // unit space -1..1, sq = 0 circle → 1 square
const N = 25, C = 5, cell = 2 / C;
const rnd = (n: number) => { const x = Math.sin(n * 91.7) * 43758.5453; return x - Math.floor(x); };

function ring(): Dot[] {
  return Array.from({ length: N }, (_, i) => {
    if (i >= 14) return { x: 0, y: 0, r: 0, sq: 0 };                       // spare dots hide in the core
    const a = (i / 14) * Math.PI * 2 - Math.PI / 2;
    const rr = .82 + (i % 3 === 0 ? .08 : 0);
    return { x: Math.cos(a) * rr, y: Math.sin(a) * rr, r: .1 + rnd(i) * .05, sq: 0 };
  });
}
function grid(): Dot[] {
  const big = new Set([6, 7, 11, 12]);                                       // these four merge into one circle
  return Array.from({ length: N }, (_, i) => {
    const cx = -1 + cell * (i % C + .5), cy = -1 + cell * (Math.floor(i / C) + .5);
    if (big.has(i)) return { x: -1 + cell * 2, y: -1 + cell * 2, r: cell * .95, sq: 0 };
    const sq = [2, 8, 13, 22].includes(i) ? 1 : 0;
    const r = [4, 20, 24].includes(i) ? cell * .12 : sq ? cell * .36 : cell * .42;
    return { x: cx, y: cy, r, sq };
  });
}
function scatter(): Dot[] {
  return Array.from({ length: N }, (_, i) => {
    const a = rnd(i + 3) * Math.PI * 2, d = .25 + rnd(i + 9) * .75;
    return { x: Math.cos(a) * d, y: Math.sin(a) * d, r: i % 4 === 0 ? .14 : .03 + rnd(i + 1) * .07, sq: i % 7 === 0 ? 1 : 0 };
  });
}
const SHAPES = [ring(), grid(), scatter(), grid().map((d, i) => ({ ...d, sq: [1, 9, 15, 23].includes(i) ? 1 : 0, r: [2, 8, 13, 22].includes(i) ? cell * .12 : d.r }))];
const CORE = [.62, 0, .2, 0];                                                // soft disc size per shape
const HOLD = 2.6, MOVE = 1.4, STAG = .03;
const ease = (x: number) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const cl = (x: number) => Math.max(0, Math.min(1, x));
const BLUE = new Set([1, 5, 9, 12, 16, 21, 23]);                            // dots that are always blue
const mixC = (k: number) => `rgb(${Math.round(20 + (83 - 20) * k)},${Math.round(20 + (119 - 20) * k)},${Math.round(20 + (182 - 20) * k)})`;

export default function DotMorph({ scroll, crane, className = '' }: { scroll?: React.MutableRefObject<number>; crane?: React.MutableRefObject<CraneState>; className?: string }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = cv.current!, g = c.getContext('2d')!;
    const mouse = { x: 9, y: 9 }, push = SHAPES[0].map(() => ({ x: 0, y: 0 })), ink = new Float32Array(N);
    const onMove = (e: PointerEvent) => { const b = c.getBoundingClientRect(), s = Math.min(b.width, b.height) * .38; mouse.x = (e.clientX - b.left - b.width / 2) / s; mouse.y = (e.clientY - b.top - b.height / 2) / s; };
    window.addEventListener('pointermove', onMove);
    const t0 = performance.now() / 1000; let raf = 0;
    // burn noise for the perish effect, rebuilt when the canvas size changes (two octaves of smooth value noise)
    let noise = new Float32Array(0), nw = 0, nh = 0;
    const buildNoise = (w: number, h: number) => {
      nw = w; nh = h; noise = new Float32Array(w * h);
      const oct = (x: number, y: number, sz: number, seed: number) => {
        const gx = x / sz, gy = y / sz, ix = Math.floor(gx), iy = Math.floor(gy), fx = gx - ix, fy = gy - iy;
        const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), h2 = (a: number, b: number) => rnd(a * 57.3 + b * 113.1 + seed);
        return (h2(ix, iy) * (1 - sx) + h2(ix + 1, iy) * sx) * (1 - sy) + (h2(ix, iy + 1) * (1 - sx) + h2(ix + 1, iy + 1) * sx) * sy;
      };
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) noise[y * w + x] = oct(x, y, 46, 1) * .7 + oct(x, y, 11, 9) * .3;
    };
    const loop = () => {
      const dpr = Math.min(devicePixelRatio, 2), W = c.clientWidth, H = c.clientHeight;
      if (c.width !== Math.round(W * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      const t = performance.now() / 1000 - t0, per = HOLD + MOVE, k = Math.floor(t / per), u = t - k * per - HOLD;
      const A = SHAPES[k % SHAPES.length], B = SHAPES[(k + 1) % SHAPES.length];
      const S = Math.min(W, H) * .38, ox = W / 2, oy = H / 2, sc = scroll?.current ?? 0;
      g.globalAlpha = 1;
      // the ring turns at one steady speed, measured from when it formed (an absolute clock made the turn jump on long visits)
      const spin = k % 4 === 0 ? (t - k * per) * .12 : 0, sc0 = Math.cos(spin), ss0 = Math.sin(spin);
      // soft core disc
      const ce = ease(cl(u / MOVE)), core = CORE[k % 4] + (CORE[(k + 1) % 4] - CORE[k % 4]) * ce;
      if (core > .01) { g.fillStyle = 'rgba(20,20,20,.08)'; g.beginPath(); g.arc(ox, oy, core * S, 0, 7); g.fill(); }
      // crane position (client px) → this canvas's unit space
      const cr = crane?.current, bb = c.getBoundingClientRect(), cx = cr?.on ? (cr.x - bb.left - W / 2) / S : 99, cy = cr?.on ? (cr.y - bb.top - H / 2) / S : 99;
      A.forEach((a, i) => {
        const b = B[i], e = ease(cl((u - i * STAG) / (MOVE - N * STAG)));
        const ax = a.x * sc0 - a.y * ss0, ay = a.x * ss0 + a.y * sc0;
        let x = ax + (b.x - ax) * e, y = ay + (b.y - ay) * e;
        const r = a.r + (b.r - a.r) * e, sq = a.sq + (b.sq - a.sq) * e;
        // cursor pushes dots aside
        const dx = x - mouse.x, dy = y - mouse.y, d = Math.hypot(dx, dy) + 1e-4, f = Math.max(0, .45 - d) * .5;
        push[i].x += (dx / d * f - push[i].x) * .12; push[i].y += (dy / d * f - push[i].y) * .12;
        // the crane parts the dots in its path and leaves its blue ink on the ones it brushes
        const ex = x - cx, ey = y - cy, ed = Math.hypot(ex, ey) + 1e-4, ef = Math.max(0, .6 - ed) * .9;
        push[i].x += ex / ed * ef * .25; push[i].y += ey / ed * ef * .25;
        ink[i] = Math.max(ink[i] * .985, cl((.5 - ed) * 4));
        x += push[i].x; y += push[i].y;
        if (r < .004) return;
        const px = ox + x * S, py = oy + y * S, pr = r * S;
        g.fillStyle = mixC(BLUE.has(i) ? 1 : ink[i]);
        g.beginPath(); g.roundRect(px - pr, py - pr, pr * 2, pr * 2, pr * (1 - sq * .82)); g.fill();
      });
      // a few blue accent specks, like the reference's tiny dots
      g.fillStyle = '#5377b6';
      for (let j = 0; j < 4; j++) { const a = t * .3 + j * 1.7; g.beginPath(); g.arc(ox + Math.cos(a) * S * 1.15, oy + Math.sin(a * 1.3) * S * 1.1, 3.5, 0, 7); g.fill(); }
      // perish: on scroll the dots burn away — noise eats through them, leaving a blue ember rim at the edge
      const burn = ease(cl(sc / .75)) * 1.15 - .08;
      if (burn > -.07) {
        const cw = c.width, ch = c.height;
        if (cw !== nw || ch !== nh) buildNoise(cw, ch);
        const img = g.getImageData(0, 0, cw, ch), d = img.data;
        for (let p = 0, q = 0; q < noise.length; q++, p += 4) {
          if (d[p + 3] === 0) continue;
          const e = noise[q] - burn;
          if (e < 0) { d[p + 3] = 0; continue; }
          if (e < .05) { const k = 1 - e / .05; d[p] += (110 - d[p]) * k; d[p + 1] += (150 - d[p + 1]) * k; d[p + 2] += (230 - d[p + 2]) * k; }
        }
        g.putImageData(img, 0, 0);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('pointermove', onMove); };
  }, [scroll, crane]);
  return <canvas ref={cv} className={`block w-full h-full ${className}`} />;
}
