import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ScrollTrigger } from '../../lib/gsapConfig';

interface FrameScrubberProps {
    frameCount: number;
    basePath: string;
    /** zero-padded digit count in filenames, e.g. 3 -> frame-001.webp */
    pad?: number;
    ext?: string;
    /** extra scroll distance the pin holds for, as a viewport-height multiple */
    scrollLengths?: number;
    className?: string;
    children?: ReactNode;
    onProgress?: (progress: number) => void;
}

const frameName = (basePath: string, index: number, pad: number, ext: string) =>
    `${basePath}/frame-${String(index).padStart(pad, '0')}.${ext}`;

const FrameScrubber = ({
    frameCount,
    basePath,
    pad = 3,
    ext = 'webp',
    scrollLengths = 3,
    className = '',
    children,
    onProgress,
}: FrameScrubberProps) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const imagesRef = useRef<HTMLImageElement[]>([]);
    const currentFrameRef = useRef(0);
    const [ready, setReady] = useState(false);
    const [loadProgress, setLoadProgress] = useState(0);

    // Preload all frames once
    useEffect(() => {
        let cancelled = false;
        const images: HTMLImageElement[] = new Array(frameCount);
        let loaded = 0;

        const draw = (idx: number) => {
            const canvas = canvasRef.current;
            const img = images[idx];
            if (!canvas || !img || !img.complete || img.naturalWidth === 0) return;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;

            const cw = canvas.width;
            const ch = canvas.height;
            const ir = img.naturalWidth / img.naturalHeight;
            const cr = cw / ch;
            let dw = cw, dh = ch, dx = 0, dy = 0;
            if (ir > cr) {
                dh = ch;
                dw = ch * ir;
                dx = (cw - dw) / 2;
            } else {
                dw = cw;
                dh = cw / ir;
                dy = (ch - dh) / 2;
            }
            ctx.clearRect(0, 0, cw, ch);
            ctx.drawImage(img, dx, dy, dw, dh);
        };

        for (let i = 0; i < frameCount; i++) {
            const img = new Image();
            img.src = frameName(basePath, i + 1, pad, ext);
            img.onload = () => {
                if (cancelled) return;
                loaded++;
                setLoadProgress(loaded / frameCount);
                if (i === currentFrameRef.current) draw(i);
                if (loaded === frameCount) setReady(true);
                // Reveal early once a healthy first chunk is in, rest keep loading in background
                if (loaded === Math.min(24, frameCount)) setReady(true);
            };
            images[i] = img;
        }
        imagesRef.current = images;

        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [basePath, frameCount, pad, ext]);

    // Resize canvas to container
    useEffect(() => {
        const canvas = canvasRef.current;
        const container = containerRef.current;
        if (!canvas || !container) return;

        const resize = () => {
            const rect = container.getBoundingClientRect();
            canvas.width = rect.width * Math.min(window.devicePixelRatio || 1, 2);
            canvas.height = rect.height * Math.min(window.devicePixelRatio || 1, 2);
            const img = imagesRef.current[currentFrameRef.current];
            if (img && img.complete) {
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    const cw = canvas.width, ch = canvas.height;
                    const ir = img.naturalWidth / img.naturalHeight;
                    const cr = cw / ch;
                    let dw = cw, dh = ch, dx = 0, dy = 0;
                    if (ir > cr) { dh = ch; dw = ch * ir; dx = (cw - dw) / 2; }
                    else { dw = cw; dh = cw / ir; dy = (ch - dh) / 2; }
                    ctx.clearRect(0, 0, cw, ch);
                    ctx.drawImage(img, dx, dy, dw, dh);
                }
            }
        };
        resize();
        window.addEventListener('resize', resize);
        return () => window.removeEventListener('resize', resize);
    }, []);

    // Scroll-driven scrubbing
    useEffect(() => {
        const el = containerRef.current;
        const canvas = canvasRef.current;
        if (!el || !canvas) return;

        const drawFrame = (idx: number) => {
            const clamped = Math.max(0, Math.min(frameCount - 1, idx));
            currentFrameRef.current = clamped;
            const img = imagesRef.current[clamped];
            const ctx = canvas.getContext('2d');
            if (!img || !img.complete || img.naturalWidth === 0 || !ctx) return;
            const cw = canvas.width, ch = canvas.height;
            const ir = img.naturalWidth / img.naturalHeight;
            const cr = cw / ch;
            let dw = cw, dh = ch, dx = 0, dy = 0;
            if (ir > cr) { dh = ch; dw = ch * ir; dx = (cw - dw) / 2; }
            else { dw = cw; dh = cw / ir; dy = (ch - dh) / 2; }
            ctx.clearRect(0, 0, cw, ch);
            ctx.drawImage(img, dx, dy, dw, dh);
        };

        const trigger = ScrollTrigger.create({
            trigger: el,
            start: 'top top',
            end: `+=${scrollLengths * 100}%`,
            pin: true,
            pinSpacing: true,
            scrub: 0.5,
            onUpdate: (self) => {
                const idx = Math.round(self.progress * (frameCount - 1));
                drawFrame(idx);
                onProgress?.(self.progress);
            },
        });

        return () => {
            trigger.kill();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [frameCount, scrollLengths]);

    return (
        <div ref={containerRef} className={`relative w-full h-screen overflow-hidden ${className}`}>
            <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

            {!ready && (
                <div className="absolute inset-0 flex items-center justify-center bg-brand-bg z-20">
                    <div className="flex flex-col items-center gap-3">
                        <div className="w-10 h-10 rounded-full border-2 border-accent-blue/25 border-t-accent-blue animate-spin" />
                        <span className="text-[10px] uppercase tracking-widest text-brand-text-muted/60 font-bold">
                            Loading {Math.round(loadProgress * 100)}%
                        </span>
                    </div>
                </div>
            )}

            {children && (
                <div className="absolute inset-0 z-10 pointer-events-none">
                    {children}
                </div>
            )}
        </div>
    );
};

export default FrameScrubber;
