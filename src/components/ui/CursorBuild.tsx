'use client';
import { useEffect, useRef } from 'react';
import { SERVICES } from '@/content/site';
import { LAYOUTS, LABEL, k0, type B } from './Blueprint';

/* Cursor-swarm build: the Capabilities wireframe is built live by a crew of multiplayer-style cursors.
   On every service change the old layout is erased, then each cursor flies to a block's corner, drags it
   out, and fills it with its own colour (hatching for visuals, a tint for UI, ink for text). Between builds
   the cursors drift around like collaborators. Self-contained and removable: ServicesHero can render the
   plain <Blueprint/> instead (see Blueprint.tsx). */

const CREW = [
  { name: 'layout', c: '#5377b6' }, { name: 'ink', c: '#141414' }, { name: 'color', c: '#e0795b' },
  { name: 'type', c: '#6aa37a' }, { name: 'grid', c: '#8a6fd1' }, { name: 'motion', c: '#d9a441' },
];
const FRAME = .9;   // custom layouts: the browser frame is dragged out by a cursor while the crew starts building
const ERASE = .35, STEP = .28, TRAVEL = .45, DRAG = .55, FILL = .4;
const ease = (x: number) => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
const clamp = (x: number) => Math.max(0, Math.min(1, x));

/** `layout`/`label` swap in a custom wireframe (e.g. a website built around a 3D model); `chrome={false}` hides the figure caption */
export default function CursorBuild({ active, className = '', layout, label, chrome = true, crew, tight, frame = [880, 510] }: { active: number; className?: string; layout?: B[]; label?: string; chrome?: boolean; crew?: string[]; tight?: boolean; frame?: [number, number] }) {
  const [FW, FH] = frame;
  const L = layout ?? LAYOUTS[active], name = label ?? LABEL[active];
  const rects = useRef<(SVGRectElement | null)[]>([]), curs = useRef<(SVGGElement | null)[]>([]);
  const frameEl = useRef<SVGRectElement>(null), chromeEl = useRef<SVGGElement>(null);
  const dim = useRef<SVGGElement>(null), dimLine = useRef<SVGLineElement>(null), dimEnd = useRef<SVGLineElement>(null), dimTxt = useRef<SVGTextElement>(null);
  const st = useRef({ t0: -1, prev: L, cur: L });
  useEffect(() => { const s = st.current; s.prev = s.cur; s.cur = L; s.t0 = performance.now() / 1000; }, [active, L]);

  useEffect(() => {
    const pos = CREW.map((_, i) => ({ x: 200 + i * 120, y: 600, vx: 0, vy: 0 }));
    let raf = 0;
    const loop = () => {
      const now = performance.now() / 1000, s = st.current, tr = s.t0 < 0 ? 99 : now - s.t0;
      // custom layouts: the 'layout' cursor first traces the browser window, then the crew builds inside it
      // custom layouts start fresh (nothing to erase), don't wait for the frame, and build at a quicker tempo
      const t = tr, fr = frameEl.current;
      const ER = layout ? 0 : ERASE, SP = layout ? 1.7 : 1, STP = STEP / SP, TRV = TRAVEL / SP, DRG = DRAG / SP, FIL = FILL / SP;
      let framePt: { x: number; y: number } | null = null;
      if (fr) {
        // custom layouts: the cursor drags the frame out like a marquee selection, top-left to bottom-right
        const k = layout ? ease(clamp(tr / FRAME)) : 1;
        const w = FW * Math.max(k, .002), h = FH * Math.max(k, .002);
        fr.setAttribute('width', `${w}`); fr.setAttribute('height', `${h}`);
        fr.setAttribute('rx', `${Math.min(18, w / 2, h / 2)}`);
        fr.style.strokeOpacity = `${layout ? clamp(tr / .15) * .7 : .7}`;
        fr.style.fillOpacity = `${clamp((tr - FRAME * .8) / .4)}`;
        if (layout && tr < FRAME) framePt = { x: 60 + w, y: 60 + h };
        if (chromeEl.current) chromeEl.current.style.opacity = `${layout ? clamp((tr - FRAME * .85) / .35) : 1}`;
      }
      // build order: top-to-bottom, left-to-right; each block gets a crew member
      const order = s.cur.map((b, j) => ({ b, j })).filter(o => o.b[2] > 0).sort((p, q) => p.b[1] - q.b[1] || p.b[0] - q.b[0]);
      const task: ({ x: number; y: number } | null)[] = CREW.map(() => null);
      s.cur.forEach((_, j) => {
        const el = rects.current[j]; if (!el) return;
        const oi = order.findIndex(o => o.j === j);
        let x: number, y: number, w: number, h: number, k: string, fill = 1, who = 0;
        if (t < 0) { x = y = w = h = 0; k = 'o'; }
        else if (t < ER) {                                      // erase: old blocks shrink into their centres
          const [px, py, pw, ph, pk] = s.prev[j], e = 1 - ease(t / ER);
          x = px + pw * (1 - e) / 2; y = py + ph * (1 - e) / 2; w = pw * e; h = ph * e; k = pk;
        } else if (oi < 0) { x = y = w = h = 0; k = 'o'; }
        else {
          const [bx, by, bw, bh, bk] = s.cur[j]; who = oi % CREW.length; k = bk;
          const t1 = t - ER - oi * STP, g = ease(clamp((t1 - TRV) / DRG)); fill = clamp((t1 - TRV - DRG) / FIL);
          x = bx; y = by; w = bw * g; h = bh * g;
          if (t1 >= 0 && t1 < TRV) task[who] = { x: bx, y: by };
          else if (t1 >= TRV && t1 < TRV + DRG) task[who] = { x: bx + w, y: by + h };
          else if (t1 >= TRV + DRG && t1 < TRV + DRG + FIL) task[who] = { x: bx + bw / 2 + Math.cos(t1 * 18) * 8, y: by + bh / 2 + Math.sin(t1 * 18) * 8 };
        }
        const col = CREW[who].c, round = k === 'c' ? w / 2 : k === 't' ? 4 : 10;
        el.setAttribute('x', `${x}`); el.setAttribute('y', `${y}`); el.setAttribute('width', `${Math.max(0, w)}`); el.setAttribute('height', `${Math.max(0, h)}`);
        el.setAttribute('rx', `${Math.max(0, Math.min(round, w / 2, h / 2))}`);
        el.setAttribute('stroke', k === 't' ? 'none' : col);
        el.setAttribute('fill', k === 'h' || k === 'c' ? `url(#cb-h${who})` : k === 't' ? '#141414' : col);
        el.setAttribute('fill-opacity', `${(k === 't' ? .16 : k === 'o' ? .1 : 1) * (t < ER ? 1 : fill)}`);
      });
      // cursors: work on their task, otherwise drift around their own patch of the canvas
      CREW.forEach((_, i) => {
        const g = curs.current[i]; if (!g) return;
        const p = pos[i], tk = task[i];
        const tk2 = i === 0 && framePt ? framePt : tk;
        const tx = tk2 ? tk2.x : 60 + FW * (.11 + (i % 3) * .34) + Math.sin(now * .5 + i * 2) * FW * .1, ty = tk2 ? tk2.y : 60 + FH * (.24 + Math.floor(i / 3) * .45) + Math.cos(now * .43 + i) * FH * .13;
        const kk = tk2 ? 14 : 2.5;
        p.vx += (tx - p.x) * kk * .016; p.vy += (ty - p.y) * kk * .016; p.vx *= tk2 ? .55 : .85; p.vy *= tk2 ? .55 : .85;
        p.x += p.vx * (tk2 ? .6 : .2); p.y += p.vy * (tk2 ? .6 : .2);
        g.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
      });
      // the dimension call-out appears once the build is done
      const done = layout ? 0 : clamp((t - ERASE - order.length * STEP - TRAVEL - DRAG) / .5), d = s.cur[k0(active)];
      if (dim.current && d) {
        dim.current.setAttribute('transform', `translate(${d[0]} ${d[1] - 22})`); dim.current.setAttribute('opacity', `${done}`);
        dimLine.current!.setAttribute('x2', `${d[2]}`); dimEnd.current!.setAttribute('x1', `${d[2]}`); dimEnd.current!.setAttribute('x2', `${d[2]}`);
        dimTxt.current!.setAttribute('x', `${d[2] / 2}`); dimTxt.current!.textContent = `${Math.round(d[2] * 1.6)} PX`;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [active, layout, FW, FH]);

  return (
    <svg viewBox={tight ? `50 50 ${FW + 20} ${FH + 20}` : '0 0 1000 640'} className={`overflow-visible ${className}`}>
      <defs>
        {CREW.map((m, i) => (
          <pattern key={i} id={`cb-h${i}`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="8" stroke={m.c} strokeWidth="1.4" strokeOpacity=".8" />
          </pattern>
        ))}
        <pattern id="cb-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#5377b6" strokeOpacity=".09" /></pattern>
      </defs>
      <rect ref={frameEl} x="60" y="60" width={FW} height={FH} rx="18" fill="url(#cb-grid)" stroke="#141414" strokeOpacity=".7" strokeWidth="1.5" />
      <g ref={chromeEl}>
      <line x1="60" y1="98" x2={60 + FW} y2="98" stroke="#141414" strokeOpacity=".25" />
      {[84, 104, 124].map(x => <circle key={x} cx={x} cy="79" r="5" fill="none" stroke="#141414" strokeOpacity=".5" />)}
      <rect x={60 + FW / 2 - Math.min(120, FW / 2 - 90)} y="70" width={Math.min(240, FW - 180)} height="18" rx="9" fill="none" stroke="#141414" strokeOpacity=".2" />
      <text x={60 + FW / 2} y="83" textAnchor="middle" className="mono" fontSize={FW < 600 ? 8 : 10} fill="#141414" fillOpacity=".45" letterSpacing="2">BYDATTU.COM/{name.toUpperCase().replace(' ', '-')}</text>
      </g>

      {Array.from({ length: 10 }, (_, j) => <rect key={j} ref={el => { rects.current[j] = el; }} strokeWidth="1.6" />)}

      <g ref={dim} opacity="0">
        <line ref={dimLine} x1="0" y1="0" x2="0" y2="0" stroke="#5377b6" />
        <line x1="0" y1="-5" x2="0" y2="5" stroke="#5377b6" />
        <line ref={dimEnd} y1="-5" y2="5" stroke="#5377b6" />
        <text ref={dimTxt} y="-8" textAnchor="middle" className="mono" fontSize="10" fill="#5377b6" letterSpacing="1.5" />
      </g>

      {/* the crew */}
      {CREW.map((m, i) => (
        <g key={m.name} ref={el => { curs.current[i] = el; }} style={{ pointerEvents: 'none' }}>
          <path d="M0 0 L0 20 L5.5 15 L9.5 24 L13 22.5 L9 14 L16 14 Z" fill={m.c} stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
          <rect x="14" y="22" rx="9" height="18" width={(crew?.[i] ?? m.name).length * 7.4 + 16} fill={m.c} />
          <text x="22" y="35" className="mono" fontSize="10.5" fill="#fff" letterSpacing=".5">{crew?.[i] ?? m.name}</text>
        </g>
      ))}

      {chrome && <>
      <text x="60" y="604" className="mono" fontSize="11" fill="#5377b6" letterSpacing="2.5">FIG. {SERVICES[active]?.n ?? '0' + (active + 1)}</text>
      <text x="130" y="604" className="mono" fontSize="11" fill="#141414" fillOpacity=".55" letterSpacing="2.5">{name.toUpperCase()} · LIVE BUILD</text>
      </>}
    </svg>
  );
}
