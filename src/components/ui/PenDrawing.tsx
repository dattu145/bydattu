'use client';
import dynamic from 'next/dynamic';
import { useEffect, useRef } from 'react';

const SketchModel = dynamic(() => import('../three/SketchModel'), { ssr: false });

/* One continuous ink line, drawn live by the sketched fountain pen: a small loop (the idea) sweeps up
   into an organic blob (the shape), which then fills with engraved hatching (the detail). Then it lifts,
   the page clears, and it starts again. The pen's nib is tracked from the 3D scene every frame and the
   pen's canvas is moved so the nib sits exactly on the head of the line. */

// drawn in a 1000 x 640 box
const LINE = 'M 70 430 C 60 370 140 350 152 402 C 164 452 92 474 80 432 C 68 392 128 334 208 362 C 296 394 336 310 420 262 C 500 214 566 128 664 146 C 762 164 744 262 806 252 C 884 240 956 304 934 392 C 912 480 824 472 802 532 C 780 590 650 612 580 562 C 512 514 432 540 412 472 C 392 404 440 330 420 262 C 410 214 470 176 528 206';
const BLOB = 'M 420 262 C 500 214 566 128 664 146 C 762 164 744 262 806 252 C 884 240 956 304 934 392 C 912 480 824 472 802 532 C 780 590 650 612 580 562 C 512 514 432 540 412 472 C 392 404 440 330 420 262 Z';
const NOTES = [
  { at: .1, label: 'idea', dx: -18, dy: 64 },
  { at: .58, label: 'shape', dx: -96, dy: -46 },
  { at: .97, label: 'detail', dx: 28, dy: -30 },
];
const DRAW = 7, HOLD = 2.4, CLEAR = 1.1, CYCLE = DRAW + HOLD + CLEAR;
const PEN = 460;                                          // pen canvas size in px
const ease = (x: number) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

export default function PenDrawing({ className = '' }: { className?: string }) {
  const box = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null), line = useRef<SVGPathElement>(null);
  const hatch = useRef<SVGGElement>(null), pen = useRef<HTMLDivElement>(null), art = useRef<SVGGElement>(null);
  const notes = useRef<(HTMLSpanElement | null)[]>([]);
  const tip = useRef({ x: PEN * .3, y: PEN * .8, ok: false });

  useEffect(() => {
    const p = line.current!, L = p.getTotalLength();
    p.style.strokeDasharray = `${L}`;
    let raf = 0; const t0 = performance.now();
    const toBox = (x: number, y: number) => {
      const m = svg.current!.getScreenCTM()!, r = box.current!.getBoundingClientRect();
      const q = new DOMPoint(x, y).matrixTransform(m);
      return { x: q.x - r.left, y: q.y - r.top };
    };
    const start = p.getPointAtLength(0);
    const loop = (now: number) => {
      const t = ((now - t0) / 1000) % CYCLE;
      let k: number, alpha = 1, lift = 0;
      if (t < DRAW) k = ease(t / DRAW);
      else if (t < DRAW + HOLD) k = 1;
      else { k = 1; const c = (t - DRAW - HOLD) / CLEAR; alpha = 1 - c; lift = c; }
      p.style.strokeDashoffset = `${L * (1 - k)}`;
      art.current!.style.opacity = `${alpha}`;
      // hatching fades in once the outline has closed
      hatch.current!.style.opacity = `${Math.min(1, Math.max(0, (k - .86) / .14)) * (t < DRAW + HOLD ? 1 : alpha)}`;
      NOTES.forEach((n, i) => {
        const el = notes.current[i]; if (!el) return;
        const q = p.getPointAtLength(L * n.at), b = toBox(q.x + n.dx, q.y + n.dy);
        el.style.transform = `translate(${b.x}px, ${b.y}px)`;
        el.style.opacity = `${(k >= n.at ? 1 : 0) * alpha}`;
      });
      // nib position: on the line while drawing, gliding back to the start while the page clears
      const head = p.getPointAtLength(L * k);
      const hx = lift ? head.x + (start.x - head.x) * ease(lift) : head.x, hy = lift ? head.y + (start.y - head.y) * ease(lift) - Math.sin(lift * Math.PI) * 60 : head.y;
      const at = toBox(hx, hy);
      if (pen.current && tip.current.ok) {
        pen.current.style.transform = `translate3d(${at.x - tip.current.x}px, ${at.y - tip.current.y - (t < DRAW ? 0 : 6)}px, 0)`;
        pen.current.style.opacity = '1';
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div ref={box} className={`relative ${className}`}>
      <svg ref={svg} viewBox="0 0 1000 640" className="absolute inset-0 h-full w-full overflow-visible" preserveAspectRatio="xMidYMid meet">
        <defs>
          <clipPath id="pd-blob"><path d={BLOB} /></clipPath>
          <pattern id="pd-hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="9" stroke="#5377b6" strokeWidth="1.6" />
          </pattern>
        </defs>
        <g ref={art}>
          <g ref={hatch} style={{ opacity: 0, transition: 'opacity .2s' }} clipPath="url(#pd-blob)">
            <rect x="380" y="110" width="600" height="520" fill="url(#pd-hatch)" opacity=".55" />
          </g>
          <path ref={line} d={LINE} fill="none" stroke="#5377b6" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>
      {NOTES.map((n, i) => (
        <span key={n.label} ref={el => { notes.current[i] = el; }} className="pointer-events-none absolute left-0 top-0 mono text-[11px] uppercase tracking-[.18em] text-black/55 transition-opacity duration-500 opacity-0">
          <span className="text-[#5377b6]">— </span>{n.label}
        </span>
      ))}
      <div ref={pen} className="pointer-events-none absolute left-0 top-0 hidden md:block opacity-0" style={{ width: PEN, height: PEN }}>
        <SketchModel url="/models/pen.glb" keep="^(nib|body)_low" tipMesh="^nib_low" rotation={[.45, Math.PI - .25, -.62]} fit={3.4}
          tilt={0} scrollTurn={0} still onTip={(u, v) => { tip.current.x = u * PEN; tip.current.y = v * PEN; tip.current.ok = true; }} />
      </div>
    </div>
  );
}
