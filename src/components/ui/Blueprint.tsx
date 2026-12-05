'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Lazy, Reveal, Rise, SketchModel } from './Shell';
import CursorBuild from './CursorBuild';
import { MODELS, SERVICES } from '@/content/site';

/* A blueprint wireframe inside a browser frame. The same ten blocks morph between five layouts, one per
   service: a website, a storefront, a dashboard, an AI chat and a free-form experiment. Hatched blocks are
   "image / visual", outlined ones are UI, thin bars are text. Auto-cycles; the hero index can drive it. */

export type B = [number, number, number, number, 'h' | 'o' | 't' | 'c'];
const Z: B = [500, 340, 0, 0, 'o'];
export const LAYOUTS: B[][] = [
  // website: nav, hero visual, headline, sub, button, three cards
  [[90, 120, 820, 14, 't'], [90, 160, 820, 200, 'h'], [90, 384, 420, 26, 't'], [90, 422, 300, 12, 't'], [90, 452, 130, 40, 'o'], [560, 384, 110, 150, 'o'], [680, 384, 110, 150, 'o'], [800, 384, 110, 150, 'o'], Z, Z],
  // storefront: product shot, thumbs, title, price, buy button
  [[90, 120, 420, 420, 'h'], [530, 120, 120, 0, 't'], [540, 140, 300, 30, 't'], [540, 190, 120, 18, 't'], [540, 240, 370, 12, 't'], [540, 262, 300, 12, 't'], [540, 320, 370, 52, 'o'], [540, 400, 110, 110, 'h'], [670, 400, 110, 110, 'h'], [800, 400, 110, 110, 'h']],
  // dashboard: sidebar, stat cards, chart, table rows
  [[90, 120, 150, 420, 'o'], [270, 120, 200, 90, 'o'], [490, 120, 200, 90, 'o'], [710, 120, 200, 90, 'o'], [270, 230, 640, 190, 'h'], [270, 444, 640, 14, 't'], [270, 474, 640, 14, 't'], [270, 504, 640, 14, 't'], [110, 150, 110, 10, 't'], [110, 176, 90, 10, 't']],
  // AI chat: alternating bubbles, typing dots, input bar, send
  [[90, 130, 380, 60, 'o'], [430, 210, 480, 90, 'h'], [90, 320, 320, 60, 'o'], [430, 400, 300, 40, 'h'], [90, 490, 700, 50, 'o'], [810, 490, 100, 50, 'h'], [92, 460, 14, 14, 'c'], [114, 460, 14, 14, 'c'], [136, 460, 14, 14, 'c'], Z],
  // experiment: scattered generative circles
  [[160, 150, 220, 220, 'c'], [420, 250, 300, 300, 'c'], [700, 140, 160, 160, 'c'], [130, 420, 110, 110, 'c'], [760, 380, 120, 120, 'c'], [330, 140, 60, 60, 'c'], [620, 470, 70, 70, 'c'], [890, 300, 30, 30, 'c'], [270, 500, 40, 40, 'c'], [560, 150, 40, 40, 'c']],
];
export const LABEL = ['Website', 'Storefront', 'Dashboard', 'AI system', 'Experiment'];

export function useCycle(n: number, ms = 3600) {
  const [i, setI] = useState(0), [hold, setHold] = useState<number | null>(null);
  useEffect(() => { if (hold !== null) return; const id = setInterval(() => setI(v => (v + 1) % n), ms); return () => clearInterval(id); }, [hold, n, ms]);
  return { i: hold ?? i, pick: (k: number | null) => { if (k !== null) setI(k); setHold(k); } };
}

export default function Blueprint({ active, className = '' }: { active: number; className?: string }) {
  const L = LAYOUTS[active];
  const ease = 'cubic-bezier(.7,0,.2,1)';
  return (
    <svg viewBox="0 0 1000 640" className={`overflow-visible ${className}`}>
      <defs>
        <pattern id="bp-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="#5377b6" strokeWidth="1.4" />
        </pattern>
        <pattern id="bp-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke="#5377b6" strokeOpacity=".09" />
        </pattern>
      </defs>
      {/* browser frame */}
      <rect x="60" y="60" width="880" height="510" rx="18" fill="url(#bp-grid)" stroke="#141414" strokeOpacity=".7" strokeWidth="1.5" />
      <line x1="60" y1="98" x2="940" y2="98" stroke="#141414" strokeOpacity=".25" />
      {[84, 104, 124].map(x => <circle key={x} cx={x} cy="79" r="5" fill="none" stroke="#141414" strokeOpacity=".5" />)}
      <rect x="380" y="70" width="240" height="18" rx="9" fill="none" stroke="#141414" strokeOpacity=".2" />
      <text x="500" y="83" textAnchor="middle" className="mono" fontSize="10" fill="#141414" fillOpacity=".45" letterSpacing="2">BYDATTU.COM/{LABEL[active].toUpperCase().replace(' ', '-')}</text>

      {L.map(([x, y, w, h, k], j) => {
        const style = { x, y, width: w, height: h, rx: k === 'c' ? w / 2 : k === 't' ? 4 : 10, transition: `all .9s ${ease} ${j * 35}ms` } as React.CSSProperties;
        return <rect key={j} style={style}
          fill={k === 'h' || k === 'c' ? 'url(#bp-hatch)' : k === 't' ? '#141414' : '#f3f1ec'}
          fillOpacity={k === 't' ? .14 : k === 'o' ? .6 : 1}
          stroke={k === 't' ? 'none' : '#5377b6'} strokeWidth="1.6" />;
      })}

      {/* dimension annotation on the first block */}
      {(() => { const [x, y, w] = L[k0(active)]; return (
        <g style={{ transform: `translate(${x}px, ${y - 22}px)`, transition: `transform .9s ${ease}` }}>
          <line x1="0" y1="0" x2={w} y2="0" stroke="#5377b6" style={{ transition: `all .9s ${ease}` }} />
          <line x1="0" y1="-5" x2="0" y2="5" stroke="#5377b6" />
          <line x1={w} y1="-5" x2={w} y2="5" stroke="#5377b6" style={{ transition: `all .9s ${ease}` }} />
          <text x={w / 2} y="-8" textAnchor="middle" className="mono" fontSize="10" fill="#5377b6" letterSpacing="1.5" style={{ transition: `all .9s ${ease}` }}>{Math.round(w * 1.6)} PX</text>
        </g>); })()}

      {/* figure caption */}
      <text x="60" y="604" className="mono" fontSize="11" fill="#5377b6" letterSpacing="2.5">FIG. {SERVICES[active]?.n ?? '0' + (active + 1)}</text>
      <text x="130" y="604" className="mono" fontSize="11" fill="#141414" fillOpacity=".55" letterSpacing="2.5">{LABEL[active].toUpperCase()} · WIREFRAME</text>
    </svg>
  );
}
// which block carries the dimension line (a wide, top one per layout)
export const k0 = (a: number) => [1, 0, 4, 1, 1][a];

/** Capabilities hero: headline + hoverable service index on the left, morphing blueprint on the right */
/* pencil-sketch icons for the phone screen: blue hatching inside, several jittered graphite strokes on top,
   re-jittered a few times a second so the drawing "boils" like hand-drawn animation */
function rnd(n: number) { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
function sketch(g: CanvasRenderingContext2D, path: () => void, seed: number, hatchIt = true, W = 320) {
  if (hatchIt) {
    g.save(); path(); g.clip(); g.strokeStyle = 'rgba(83,119,182,.75)'; g.lineWidth = W * .006;
    for (let k = -W; k < W * 2; k += W * .028) { g.beginPath(); g.moveTo(k + (rnd(seed + k) - .5) * 3, W * 2); g.lineTo(k + W * 2, 0); g.stroke(); }
    g.restore();
  }
  for (let p = 0; p < 3; p++) {
    const j = (q: number) => (rnd(seed * 3.1 + p * 7.7 + q) - .5);
    g.save(); g.translate(j(1) * W * .012, j(2) * W * .012); g.rotate(j(3) * .012);
    g.strokeStyle = `rgba(25,25,28,${p ? .35 : .7})`; g.lineWidth = W * (p ? .006 : .009); path(); g.stroke(); g.restore();
  }
}
function serviceIcon(k: number, g: CanvasRenderingContext2D, W: number, H: number, t: number) {
  // screen: rounded to sit inside the bezel, paper with grain and a soft edge vignette
  g.clearRect(0, 0, W, H);
  g.save(); g.beginPath(); g.roundRect(0, 0, W, H, W * .12); g.clip();
  g.fillStyle = '#f3f1ec'; g.fillRect(0, 0, W, H);
  for (let n = 0; n < 900; n++) { g.fillStyle = `rgba(20,20,20,${rnd(n) * .05})`; g.fillRect(rnd(n + .3) * W, rnd(n + .7) * H, 1.4, 1.4); }
  const v = g.createRadialGradient(W / 2, H / 2, W * .35, W / 2, H / 2, H * .7); v.addColorStop(0, 'rgba(20,20,20,0)'); v.addColorStop(1, 'rgba(20,20,20,.16)');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
  const cx = W / 2, cy = H * .42, s = W * .3, seed = Math.floor(t * 4) + k * 100;
  g.lineCap = 'round'; g.lineJoin = 'round';
  if (k === 0) {        // website: browser window
    sketch(g, () => { g.beginPath(); g.roundRect(cx - s, cy - s * .75, s * 2, s * 1.5, s * .15); }, seed, false, W);
    sketch(g, () => { g.beginPath(); g.rect(cx - s * .7, cy - s * .1, s * .9, s * .6); }, seed + 1, true, W);
    sketch(g, () => { g.beginPath(); g.moveTo(cx - s, cy - s * .38); g.lineTo(cx + s, cy - s * .38); g.moveTo(cx + s * .35, cy); g.lineTo(cx + s * .75, cy); g.moveTo(cx + s * .35, cy + s * .25); g.lineTo(cx + s * .65, cy + s * .25); }, seed + 2, false, W);
  } else if (k === 1) { // commerce: bag
    sketch(g, () => { g.beginPath(); g.moveTo(cx - s * .8, cy - s * .4); g.lineTo(cx + s * .8, cy - s * .4); g.lineTo(cx + s * .9, cy + s * .9); g.lineTo(cx - s * .9, cy + s * .9); g.closePath(); }, seed, true, W);
    sketch(g, () => { g.beginPath(); g.arc(cx, cy - s * .4, s * .38, Math.PI, 0); }, seed + 1, false, W);
  } else if (k === 2) { // software: dashboard bars
    [.5, .9, .65, 1.2].forEach((h, d) => { const hh = s * h; sketch(g, () => { g.beginPath(); g.rect(cx - s * .9 + d * s * .5, cy + s * .75 - hh, s * .32, hh); }, seed + d, true, W); });
    sketch(g, () => { g.beginPath(); g.moveTo(cx - s, cy + s * .82); g.lineTo(cx + s, cy + s * .82); }, seed + 9, false, W);
  } else if (k === 3) { // AI: sparkle
    const r = s * 1.05;
    sketch(g, () => { g.beginPath(); g.moveTo(cx, cy - r); g.quadraticCurveTo(cx, cy, cx + r, cy); g.quadraticCurveTo(cx, cy, cx, cy + r); g.quadraticCurveTo(cx, cy, cx - r, cy); g.quadraticCurveTo(cx, cy, cx, cy - r); }, seed, true, W);
    sketch(g, () => { g.beginPath(); g.arc(cx + s * .85, cy - s * .85, s * .16, 0, 7); }, seed + 1, true, W);
  } else {              // experiment: orbits
    sketch(g, () => { g.beginPath(); g.arc(cx, cy, s * .26, 0, 7); }, seed, true, W);
    sketch(g, () => { g.beginPath(); g.ellipse(cx, cy, s, s * .38, .5, 0, 7); }, seed + 1, false, W);
    sketch(g, () => { g.beginPath(); g.ellipse(cx, cy, s, s * .38, .5 + Math.PI / 2, 0, 7); }, seed + 2, false, W);
  }
  g.fillStyle = 'rgba(20,20,20,.7)'; g.font = '500 ' + Math.round(W * .07) + 'px "Google Sans Flex", system-ui, sans-serif'; g.textAlign = 'center';
  g.fillText(LABEL[k], cx, H * .8); g.textAlign = 'left';
  g.restore();
}

export function ServicesHero() {
  const { i, pick } = useCycle(SERVICES.length, 6500);
  const cur = useRef(0); cur.current = i;
  const screen = useMemo(() => ({ side: -1 as const, turn: -1 as const, inset: [.7, .7] as [number, number], shift: [.035, 0] as [number, number], draw: (g: CanvasRenderingContext2D, w: number, h: number, t: number) => serviceIcon(cur.current, g, w, h, t) }), []);
  return (
    <section className="relative px-6 md:px-[4vw] pt-20 pb-14 grid md:grid-cols-[1fr_2.05fr] gap-6 items-center overflow-hidden">
      <div className="relative z-10">
        <p className="mono text-[11px] uppercase tracking-[.18em] text-black/50 flex items-center gap-4 mb-5"><span className="h-px w-10 bg-black/25" />Capabilities</p>
        <Rise lines={['What I', <span key="m" className="serif">make.</span>]} className="display text-[13vw] md:text-[5.9vw] !leading-[1] tracking-[-.03em]" />
        <Reveal delay={.3}><p className="mt-5 max-w-sm text-[16px] text-black/60 leading-[1.55]">Every project is scoped to what it needs. Tell me the idea and I&apos;ll send a tailored proposal.</p></Reveal>
        <Reveal delay={.45}>
          <ol className="mt-6 max-w-sm border-t border-black/10" onMouseLeave={() => pick(null)}>
            {SERVICES.map((s, k) => (
              <li key={s.n} onMouseEnter={() => pick(k)} className="relative flex items-baseline gap-5 py-2 border-b border-black/10 cursor-default">
                <span className={`absolute left-0 bottom-[-1px] h-px bg-[#5377b6] transition-all duration-700 ${i === k ? 'w-full' : 'w-0'}`} />
                <span className="mono text-xs text-[#5377b6]">{s.n}</span>
                <span className={`text-[16px] transition-all duration-500 ${i === k ? 'text-[#141414] translate-x-1' : 'text-black/40'}`}>{s.title}</span>
              </li>
            ))}
          </ol>
        </Reveal>
      </div>
      <div className="relative">
        <Reveal delay={.2}>{/* live build by a crew of cursors; swap back to <Blueprint active={i} …/> to remove */}
        <CursorBuild active={i} className="w-full h-auto" /></Reveal>
        {/* the same build, in your pocket: a sketched phone leaning over the frame's corner */}
        <div className="pointer-events-none absolute -right-[4vw] -bottom-[10%] hidden md:block w-[24vw] aspect-[3/4]">
          <Lazy className="h-full w-full"><SketchModel screen={screen} url={MODELS.phone.file} rotation={[.12, Math.PI / 2 - .5, .06]} fit={2.6} /></Lazy>
        </div>
      </div>
    </section>
  );
}
