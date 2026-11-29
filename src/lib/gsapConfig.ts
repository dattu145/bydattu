import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

export { gsap, ScrollTrigger };

export function syncLenisWithScrollTrigger(lenis: Lenis) {
  lenis.on('scroll', ScrollTrigger.update);

  const update = (time: number) => {
    lenis.raf(time * 1000);
  };
  gsap.ticker.add(update);
  gsap.ticker.lagSmoothing(0);

  return () => {
    gsap.ticker.remove(update);
  };
}
