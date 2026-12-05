'use client';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { AnimatePresence, motion, useScroll, useSpring, useMotionValueEvent } from 'framer-motion';
import { SERVICES, mediaFor } from '@/content/site';
import type { Item } from '@/components/three/SlideModel';
import CursorBuild from '@/components/ui/CursorBuild';
import CapsBackdrop from '@/components/ui/CapsBackdrop';
import type { B } from '@/components/ui/Blueprint';

// Immersive Websites: a website wireframe the cursor crew builds around the room, which sits in its hero frame
const SITE: B[] = [
  [90, 112, 80, 16, 't'], [700, 114, 210, 12, 't'],            // logo, nav
  [280, 132, 440, 22, 't'],                                     // headline
  [190, 170, 620, 320, 'o'],                                    // hero frame: the 3D room lives here
  [80, 190, 84, 84, 'c'], [836, 190, 84, 84, 'h'],              // side ornaments
  [80, 300, 84, 180, 'o'], [836, 300, 84, 180, 't'],            // side cards
  [380, 510, 112, 34, 'o'], [508, 510, 112, 34, 'h'],           // buttons
];
// Commerce: a storefront the crew assembles around the booth, which stands in as the featured product
const SHOP: B[] = [
  [80, 112, 70, 16, 't'], [320, 108, 360, 22, 'o'],             // logo, search bar (centred)
  [80, 150, 130, 14, 't'], [80, 176, 130, 200, 'o'],            // filters title + panel
  [230, 150, 540, 330, 'o'],                                    // featured product: the 3D booth, dead centre
  [790, 150, 130, 70, 'h'], [790, 232, 130, 70, 'h'],           // cart drawer items
  [790, 420, 130, 50, 'c'],                                     // checkout
  [80, 396, 130, 84, 't'], [300, 500, 400, 30, 'o'],            // promo card, product strip
];
// phones: the same two sites as tall portrait screens (frame 500 x 640), the 3D hero box centred in it
const PORTRAIT: [number, number] = [500, 640];
const SITE_P: B[] = [
  [80, 112, 70, 14, 't'], [420, 112, 120, 12, 't'],            // logo, nav
  [110, 140, 400, 22, 't'], [170, 172, 280, 10, 't'],           // headline, sub
  [80, 200, 460, 380, 'o'],                                     // hero frame: the room
  [80, 595, 34, 34, 'c'], [190, 595, 110, 32, 'o'], [320, 595, 110, 32, 'h'],   // ornament, buttons
  [80, 648, 460, 36, 'h'],                                      // strip
];
const SHOP_P: B[] = [
  [80, 112, 60, 14, 't'], [500, 106, 40, 24, 'h'],              // logo, cart
  [80, 142, 460, 24, 'o'], [80, 176, 160, 12, 't'],             // search, breadcrumb
  [80, 200, 460, 380, 'o'],                                     // featured product: the booth
  [80, 596, 180, 14, 't'],                                      // price
  [80, 622, 220, 36, 'c'], [320, 622, 220, 36, 'o'],            // add to cart, checkout
  [80, 672, 460, 14, 't'],                                      // promo line
];
const SHOP_CREW = ['buyer', 'merchant', 'pricing', 'stock', 'checkout', 'promo'];
const SlideModel = dynamic<{ items: Item[]; id: number; zoom?: number; fx?: 'paint'; lift?: number; lite?: boolean }>(() => import('@/components/three/SlideModel'), { ssr: false });

/* Capabilities: a horizontal slide like the approach section, with a twist. The text panels slide sideways
   on the left while one shared 3D stage on the right swaps in each capability's models as you scroll
   through it. Each panel carries two real frames from client work. */

const M = (n: string) => `/models/sf/${n}.glb`;
// one composed scene per capability: [model, position (floor at y=0), size, turn]
const SCENES: Item[][] = [
  [{ src: M('room90s'), pos: [0, 0, 0], size: 3.1, rotY: -Math.PI / 2 }],
  [{ src: M('eventstand'), pos: [-.3, 0, -.6], size: 2.6 }, { src: M('fabric'), pos: [-.3, 2.2, -.5], size: 1.4, pin: true },
   { src: M('cart'), pos: [-1.6, 0, .7], size: 1, rotY: .6 }, { src: M('shoes'), pos: [1.2, 0, .6], size: .6, rotY: -.6 }],
  [{ src: M('gamingpc'), pos: [.6, 0, -.35], size: 2.1, rotY: -.2 }, { src: M('retropc'), pos: [-.55, 0, .45], size: 1.4, rotY: Math.PI / 2 + .35, plain: true }   /* quarter turn + undo the stage sway so the screen looks straight at you; no wire so it isn't see-through */],
  [{ src: M('robot'), pos: [0, 0, 0], size: 3.6, rotY: Math.PI / 2 + .35, rig: 'robot', look: 'pencil' }   /* face the viewer (undoes the stage's -.35 sway offset) */],
  [{ src: M('studio'), pos: [-.4, 0, -.2], size: 2.6 }, { src: M('spray'), pos: [.85, 0, .75], size: .5, rotY: -.4 }],
];
// how much each set fills the stage (Software and the robot read small, so they get more)
const ZOOM = [.9, .76, 1.4, 1.6, 1.15];
// each capability has its own backdrop
const BG = Array(5).fill('#f3f1ec');   // site stone on every slide, so the section blends into the page (was pastels: #dfe6f2 #efe5d6 #e2e9e1 #e9e2f0 #f1e0da)
const WORK = [['theos', 'gummy-rituals'], ['burnlab', 'dogobow'], ['niraj-public-school', 'sri-sai'], ['am-aha', 'athisa'], ['vana-ekantha', 'the-curing-tree']];
const CREDIT = ['javiercarmona3d', 'DavidAlmanza · Drfreshdr · dirtybarn · kenprol', 'Yolala3d · Urpo', 'Hadrien59', 'HaadiyahUmar · Isuk'];

/** the copy for one capability; built in place with GSAP whenever it becomes the active slide */
function Panel({ i }: { i: number }) {
  const s = SERVICES[i], N = SERVICES.length;
  const root = useRef<HTMLDivElement>(null);
  const imgs = WORK[i].map(slug => mediaFor(slug).images[0]?.src).filter(Boolean) as string[];
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
      tl.from('[data-meta]', { y: 14, opacity: 0, duration: .6 })
        .from('[data-ch]', { yPercent: 115, rotate: 6, duration: 1, stagger: .022 }, '<.05')
        .from('[data-w]', { y: 18, opacity: 0, duration: .7, stagger: .018 }, '<.35')
        .from('[data-tag]', { scale: .6, opacity: 0, duration: .6, stagger: .06, ease: 'back.out(2)' }, '<.25')
        .from('[data-img]', { clipPath: 'inset(100% 0 0 0)', y: 30, duration: 1.1, stagger: .1 }, '<.1');
    }, root);
    return () => ctx.revert();
  }, []);
  return (
    <div ref={root} className="h-full px-6 md:pl-[4vw] md:pr-[3vw] pt-[68px] md:pt-[16vh] pb-4 md:pb-10 flex flex-col">
      <div data-meta className="flex items-center gap-4 mono text-[10px] md:text-[11px] uppercase tracking-[.2em] text-black/50">
        <span className="text-[#5377b6]">{s.n} / 0{N}</span><span className="h-px w-10 bg-black/20" />Capabilities
      </div>
      <h3 className="display mt-2 md:mt-4 leading-[.98] tracking-[-.04em] text-[9vw] md:text-[4.8vw]">
        {s.title.split(' ').map((w, k) => (
          <span key={k} className="inline-block overflow-hidden align-top pb-[.1em] mr-[.25em]">
            {[...w].map((c, j) => <span key={j} data-ch className="inline-block">{c}</span>)}
            {k === s.title.split(' ').length - 1 && <span data-ch className="inline-block text-[#5377b6]">.</span>}
          </span>
        ))}
      </h3>
      <p className="mt-2 md:mt-3 max-w-md text-[13px] md:text-[17px] leading-relaxed text-black/65">
        {s.text.split(' ').map((w, k) => <span key={k} data-w className="inline-block mr-[.28em]">{w}</span>)}
      </p>
      <div className="mt-3 md:mt-4 flex flex-wrap gap-2">
        {s.tags.map(t => <span key={t} data-tag className="rounded-full border border-[#5377b6]/35 text-[#5377b6] px-3 py-1 mono text-[9px] md:text-[10px] uppercase">{t}</span>)}
      </div>
      <div className="mt-auto hidden md:grid grid-cols-2 gap-3 max-w-[36vw]">
        {imgs.map((src, k) => (
          <Link key={src} href={`/work/${WORK[i][k]}`} data-img className="group block overflow-hidden rounded-[10px] ring-1 ring-black/5">
            <img src={src} alt="" className="w-full aspect-video object-cover object-left-top transition-transform duration-700 group-hover:scale-105" />
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function CapabilityList() {
  const ref = useRef<HTMLDivElement>(null);
  const N = SERVICES.length;
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 28, restDelta: .0005 });
  const [cur, setCur] = useState(0);
  const [phone, setPhone] = useState(false);
  useEffect(() => { const m = matchMedia('(max-width: 767px)'); const on = () => setPhone(m.matches); on(); m.addEventListener('change', on); return () => m.removeEventListener('change', on); }, []);
  const ui = phone ? 'pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[93%] w-auto'
                   : 'pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 w-full';
  useMotionValueEvent(scrollYProgress, 'change', v => { const k = Math.min(N - 1, Math.round(v * (N - 1))); setCur(c => (c === k ? c : k)); });
  return (
    <div ref={ref} data-caps className="relative" style={{ height: `${N * 110}vh` }}>
      <div className="sticky top-0 h-screen overflow-hidden transition-colors duration-1000 flex flex-col-reverse justify-center md:block" style={{ backgroundColor: BG[cur] }}>
        <CapsBackdrop />
        {/* stage: its own half (bottom on phones), so models never cross the copy */}
        <div className={`relative flex-none transition-[height] duration-500 ${cur < 2 ? 'h-[min(54vh,420px)]' : 'h-[min(42vh,330px)]'} md:absolute md:inset-y-0 md:left-auto md:right-0 md:w-1/2 md:h-full`}>
          <div className="absolute inset-[4%] rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,.6),transparent)]" />
          {/* the two site interfaces (and their models) sit a little left so the browser frame clears the screen edge */}
          <div className={`absolute inset-0 transition-transform duration-700 ${cur < 2 ? 'md:-translate-x-[5%]' : ''}`}>
            {cur === 0 && <CursorBuild key={`s${+phone}`} active={0} layout={phone ? SITE_P : SITE} frame={phone ? PORTRAIT : undefined} label="Immersive" chrome={false} tight className={ui} />}
            {cur === 1 && <CursorBuild key={`p${+phone}`} active={0} layout={phone ? SHOP_P : SHOP} frame={phone ? PORTRAIT : undefined} label="Shop" crew={SHOP_CREW} chrome={false} tight className={ui} />}
            <SlideModel items={SCENES[cur]} id={cur} zoom={ZOOM[cur] * (phone ? 1.15 : 1)} lite={phone} fx={cur === 4 ? 'paint' : undefined} lift={(cur === 1 ? .3 : 0) + (phone && cur > 1 ? .45 : 0)} />
          </div>
          {CREDIT[cur] && <p className="hidden md:block absolute right-6 md:right-[4vw] bottom-6 md:bottom-[8vh] text-right mono text-[9px] md:text-[10px] uppercase tracking-[.16em] text-black/40">
            <span className="hidden md:inline">Models via Sketchfab · {CREDIT[cur]}</span></p>}
        </div>
        {/* copy: clipped to the left half (top on phones) */}
        <div className="relative shrink-0 h-[292px] md:absolute md:inset-x-0 md:top-0 md:h-full md:w-1/2 overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div key={cur} className="h-full" exit={{ opacity: 0, y: -24, transition: { duration: .3, ease: [.5, 0, .75, 0] } }}><Panel i={cur} /></motion.div>
          </AnimatePresence>
        </div>
        <div className="absolute left-6 right-6 md:left-[4vw] md:right-[4vw] bottom-3 md:bottom-6 h-px bg-black/10">
          <motion.span style={{ scaleX: p }} className="block h-full bg-[#5377b6] origin-left" />
        </div>
      </div>
    </div>
  );
}
