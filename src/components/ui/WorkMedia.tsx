'use client';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

type Item = { kind: 'video' | 'image'; src: string; poster?: string; label: string };
const Lightbox = createContext<(i: Item) => void>(() => {});

/** wrap a page (or section) once; tiles inside open full-screen on click */
export function MediaLightbox({ children }: { children: ReactNode }) {
  const [item, setItem] = useState<Item | null>(null);
  useEffect(() => {
    if (!item) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setItem(null);
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [item]);
  return (
    <Lightbox.Provider value={setItem}>
      {children}
      {item && (
        <div className="fixed inset-0 z-[200] bg-[#0b0d14]/92 backdrop-blur-sm grid place-items-center p-4 md:p-10 animate-[fadeUp_.35s_ease_both]" onClick={() => setItem(null)}>
          {item.kind === 'video'
            ? <video src={item.src} poster={item.poster} controls autoPlay muted loop playsInline className="max-h-[88vh] max-w-full rounded-2xl shadow-2xl" onClick={e => e.stopPropagation()} />
            : <img src={item.src} alt={item.label} className="max-h-[88vh] max-w-full rounded-2xl shadow-2xl" />}
          <button className="absolute top-5 right-6 mono text-[11px] uppercase tracking-[.18em] text-white/70 hover:text-white">Close ✕</button>
        </div>
      )}
    </Lightbox.Provider>
  );
}

/** plays only while on screen, so a page full of recordings stays light */
function useInView<T extends Element>(margin = '0px') {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false), [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { setOn(e.isIntersecting); if (e.isIntersecting) setSeen(true); }, { rootMargin: margin, threshold: .15 });
    io.observe(el); return () => io.disconnect();
  }, [margin]);
  return { ref, seen, on };
}

export function VideoTile({ src, poster, label, className = '', caption = true }: { src: string; poster: string; label: string; className?: string; caption?: boolean }) {
  const open = useContext(Lightbox);
  const { ref, seen, on } = useInView<HTMLButtonElement>('200px');
  const v = useRef<HTMLVideoElement>(null);
  useEffect(() => { const el = v.current; if (!el) return; if (on) el.play().catch(() => {}); else el.pause(); }, [on, seen]);
  return (
    <button ref={ref} onClick={() => open({ kind: 'video', src, poster, label })}
      className={`group relative block overflow-hidden rounded-[8px] bg-[#141414] text-left cursor-zoom-in ${className}`}>
      {seen
        ? <video ref={v} src={src} poster={poster} muted loop playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.4s] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.04]" />
        : <img src={poster} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />}
      {caption && <span className="absolute left-4 bottom-4 rounded-full bg-[#0b0d14]/65 backdrop-blur px-3 py-1.5 mono text-[10px] uppercase tracking-[.16em] text-white/85 flex items-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full bg-[#5377b6] animate-pulse" />{label}
      </span>}
    </button>
  );
}

export function ImageTile({ src, label, className = '', caption = false }: { src: string; label: string; className?: string; caption?: boolean }) {
  const open = useContext(Lightbox);
  return (
    <button onClick={() => open({ kind: 'image', src, label })} className={`group relative block overflow-hidden rounded-[8px] bg-[#e9e6df] text-left cursor-zoom-in ${className}`}>
      <img src={src} alt={label} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.4s] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.04]" />
      {caption && <span className="absolute left-4 bottom-4 rounded-full bg-[#f3f1ec]/80 backdrop-blur px-3 py-1.5 mono text-[10px] uppercase tracking-[.16em] text-[#141414]/75 opacity-0 group-hover:opacity-100 transition-opacity">{label}</span>}
    </button>
  );
}
