'use client';
import Link from 'next/link';
import { useState } from 'react';
import { PROJECTS, siteLabel, type HomeShot } from '@/content/site';

// back, middle, front: a tilted cascade; the hovered window comes forward flat and the others step back
const POS = ['left-[26%] top-[4%]', 'left-[14%] top-[18%]', 'left-[3%] top-[32%]'];
const TILT = ['rotateY(-18deg) rotateX(8deg) translateZ(-80px)', 'rotateY(-18deg) rotateX(8deg) translateZ(-40px)', 'rotateY(-18deg) rotateX(8deg)'];

/** Three real frames from one client site, as browser windows in perspective. Hover a window to bring it to the front. */
export default function ShotStack({ shot, label, className = '' }: { shot: HomeShot; label?: string; className?: string }) {
  const p = PROJECTS.find(x => x.slug === shot.slug);
  const [on, setOn] = useState<number | null>(null);
  return (
    <Link href={`/work/${shot.slug}`} className={`group relative block [perspective:1400px] ${className}`} onPointerLeave={() => setOn(null)}>
      {shot.frames.slice(0, 3).map((src, k) => {
        const lift = on === k, back = on !== null && !lift;
        return (
          <div key={src} onPointerEnter={() => setOn(k)}
            className={`absolute w-[70%] rounded-[8px] overflow-hidden bg-white ring-1 ring-black/5 transition-[transform,opacity,box-shadow] duration-700 ease-[cubic-bezier(.16,1,.3,1)] ${POS[k]} ${lift ? 'shadow-[0_40px_80px_-24px_rgba(20,20,20,.55)]' : 'shadow-[0_24px_50px_-24px_rgba(20,20,20,.4)]'}`}
            style={{ zIndex: lift ? 5 : k + 1, opacity: back ? .55 : 1, transform: lift ? 'rotateY(0) rotateX(0) translateZ(60px) scale(1.08)' : TILT[k] }}>
            <div className="h-5 flex items-center gap-1 px-2 bg-[#f3f1ec] border-b border-black/5">
              {[0, 1, 2].map(d => <span key={d} className="w-1.5 h-1.5 rounded-full bg-black/15" />)}
              {p && <span className="ml-2 mono text-[8px] tracking-[.08em] text-black/40 truncate">{siteLabel(p)}</span>}
            </div>
            <img src={src} alt={p?.title ?? ''} className="block w-full aspect-video object-cover" />
          </div>
        );
      })}
      <span className="absolute z-10 bottom-0 left-1 right-1 flex justify-between mono text-[10px] uppercase tracking-widest text-black/60">
        <span>{label}</span><span className="transition-colors group-hover:text-[#141414]">{p?.title} →</span>
      </span>
    </Link>
  );
}
