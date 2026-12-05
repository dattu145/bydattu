'use client';
import { useRef } from 'react';
import { motion, useScroll, useTransform, useSpring, type MotionValue } from 'framer-motion';

/* The approach: the section pins and three full-screen panels (stone → ink → blue) slide sideways
   as you scroll down. Each panel's copy drifts slightly against the slide for depth. */

const STEPS = [
  { k: 'Think', t: 'Strategy & story', d: 'Find what makes the brand rare, then build every screen around it.', bg: '#e9e6df', fg: '#141414', ac: '#5377b6' },
  { k: 'Craft', t: 'Design & motion', d: 'Type, colour, 3D and interaction tuned until they feel inevitable.', bg: '#141414', fg: '#f3f1ec', ac: '#9db6e3' },
  { k: 'Ship', t: 'Engineering & AI', d: 'Fast, accessible, measurable builds, with AI where it earns its place.', bg: '#5377b6', fg: '#f3f1ec', ac: '#141414' },
];

function Panel({ s, i, p }: { s: typeof STEPS[number]; i: number; p: MotionValue<number> }) {
  // 0 when this panel is centred; ±1 one panel away
  const off = useTransform(p, v => v * (STEPS.length - 1) - i);
  const x = useTransform(off, [-1, 0, 1], ['12vw', '0vw', '-12vw']);
  const op = useTransform(off, [-.7, 0, .7], [0, 1, 0]);
  return (
    <div className="relative h-full shrink-0 overflow-hidden" style={{ width: `${100 / STEPS.length}%`, background: s.bg, color: s.fg }}>
      <div className="h-full px-6 md:px-[6vw] pt-24 pb-14 md:py-[14vh] flex flex-col justify-between">
        <div className="flex justify-between mono text-[10px] md:text-[11px] uppercase tracking-[.2em] opacity-60">
          <span>The approach</span><span>0{i + 1} / 0{STEPS.length}</span>
        </div>
        <motion.div style={{ x, opacity: op }}>
          <p className="mono text-[11px] uppercase tracking-[.22em]" style={{ color: s.ac }}>{s.t}</p>
          <p className="display mt-3 leading-[.88] tracking-[-.045em] text-[26vw] md:text-[17vw]">{s.k}<span style={{ color: s.ac }}>.</span></p>
        </motion.div>
        <motion.p style={{ opacity: op }} className="max-w-[26rem] text-[16px] md:text-[20px] leading-relaxed md:self-end pb-6">{s.d}</motion.p>
      </div>
    </div>
  );
}

export default function ProcessSteps() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  // slides finish at 85% of the pinned scroll, so the last card sits fully in view before the section moves on
  // (the spring lags fast phone flicks; without the hold, Ship was still sliding in when the pin let go)
  const p = useTransform(useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: .0005 }), [0, .85], [0, 1]);
  const x = useTransform(p, v => `${-v * (STEPS.length - 1) / STEPS.length * 100}%`);
  return (
    <section ref={ref} className="relative" style={{ height: `${STEPS.length * 100}vh` }}>
      <div className="sticky top-0 h-screen overflow-hidden">
        <motion.div className="flex h-full will-change-transform" style={{ x, width: `${STEPS.length * 100}%` }}>
          {STEPS.map((s, i) => <Panel key={s.k} s={s} i={i} p={p} />)}
        </motion.div>
        <div className="absolute left-6 right-6 md:left-[6vw] md:right-[6vw] bottom-8 h-[2px] bg-black/10 mix-blend-difference">
          <motion.span style={{ scaleX: p }} className="block h-full bg-[#f3f1ec] origin-left" />
        </div>
      </div>
    </section>
  );
}
