'use client';
import { useRef, type ReactNode } from 'react';

/** Paper panel engraved with the home blob's blue diagonal line screen. The lines live inside a soft
 *  blob-shaped mask that drifts toward the cursor, with a giant thin initial behind. Pure CSS, no WebGL,
 *  so a page can show several at once for free. */
export function Engraved({ letter, seed = 0, className = '', children }: { letter: string; seed?: number; className?: string; children?: ReactNode }) {
  const el = useRef<HTMLDivElement>(null);
  // each panel gets its own resting blob position
  const bx = [62, 34, 70, 42][seed % 4], by = [42, 58, 36, 52][seed % 4];
  const move = (e: React.PointerEvent) => {
    const r = el.current!.getBoundingClientRect();
    el.current!.style.setProperty('--x', `${((e.clientX - r.left) / r.width) * 100}%`);
    el.current!.style.setProperty('--y', `${((e.clientY - r.top) / r.height) * 100}%`);
  };
  const leave = () => { el.current!.style.setProperty('--x', `${bx}%`); el.current!.style.setProperty('--y', `${by}%`); };
  // three overlapping lobes around the cursor point make an organic, metaball-like blob with a crisp rim
  const lobe = (w: number, h: number, dx: number, dy: number) => `radial-gradient(ellipse ${w}% ${h}% at calc(var(--x) + ${dx}%) calc(var(--y) + ${dy}%), #000 0 62%, transparent 66%)`;
  const blob = [lobe(26, 34, 0, 4), lobe(17, 24, [-11, 12, -13, 10][seed % 4], -14), lobe(15, 20, [13, -12, 11, -14][seed % 4], 12)].join(',');
  return (
    <div ref={el} onPointerMove={move} onPointerLeave={leave}
      className={`relative overflow-hidden bg-[#eef0f3] ${className}`}
      style={{ ['--x' as string]: `${bx}%`, ['--y' as string]: `${by}%` }}>
      {/* soft wash */}
      <div className="absolute inset-0 transition-[background-position] duration-700"
        style={{ background: 'radial-gradient(60% 70% at var(--x) var(--y), rgba(83,119,182,.22), transparent 70%), linear-gradient(160deg,#f3f1ec,#e8ecf2)' }} />
      {/* giant thin initial */}
      <span className="pointer-events-none absolute -bottom-[14%] right-[4%] display font-[200] leading-none text-[#5377b6]/15 text-[44vw] md:text-[22vw] select-none">{letter}</span>
      {/* engraved line screen inside the drifting blob */}
      <div className="absolute inset-0 transition-[mask-position,-webkit-mask-position] duration-700 ease-out"
        style={{
          background: 'repeating-linear-gradient(135deg, rgba(42,66,120,.55) 0 1.2px, transparent 1.2px 6px), radial-gradient(ellipse 30% 40% at calc(var(--x) - 4%) calc(var(--y) - 8%), #b7c9e6, #5377b6 55%, #2a4377 95%)',
          WebkitMaskImage: blob, maskImage: blob,
        }} />
      {/* highlight streak across the blob, like the hero's glossy rim */}
      <div className="absolute inset-0 mix-blend-screen opacity-70"
        style={{ background: 'radial-gradient(ellipse 18% 8% at calc(var(--x) - 6%) calc(var(--y) - 18%), rgba(220,232,255,.9), transparent 70%)' }} />
      {children}
    </div>
  );
}
