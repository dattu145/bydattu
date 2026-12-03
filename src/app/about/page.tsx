'use client';
import { ContourField, Lazy, ParticleField, Reveal, Rise, ScrollWords, VelocityMarquee } from '@/components/ui/Shell';
import { SITE } from '@/content/site';
import PenDrawing from '@/components/ui/PenDrawing';

const STACK = [
  { label: 'WebGL', icon: '/icons/stack/webgl-cube.svg' }, 'GLSL',
  { label: 'Next.js', icon: '/icons/stack/nextdotjs.svg' }, { label: 'Three.js', icon: '/icons/stack/threedotjs.svg' },
  { label: 'React', icon: '/icons/stack/react.svg' }, { label: 'TypeScript', icon: '/icons/stack/typescript.svg' },
  { label: 'Shopify', icon: '/icons/stack/shopify.svg' }, { label: 'AI Systems', icon: '/icons/stack/ai.svg' },
  { label: 'Motion', icon: '/icons/stack/framer.svg' }, { label: 'Blender', icon: '/icons/stack/blender.svg' },
];
const PRINCIPLES = [
  ['Craft over templates', 'Everything is built for the project. Nothing comes off the shelf.'],
  ['Fast is a feature', 'Rich visuals and a fast, accessible site are not mutually exclusive.'],
  ['One point of contact', 'You talk to the person writing the code. Always.'],
];
const FACTS = [
  ['Based in', 'India · IST'],
  ['Working', SITE.location],
  ['Focus', 'Web · Commerce · Software · AI'],
  ['Status', SITE.status.label],
];

export default function About() {
  return (
    <>
      {/* hero: the hand behind the work. The sketched pen draws one continuous line, live */}
      <section className="relative min-h-[92vh] px-6 md:px-[4vw] pt-36 pb-16 flex items-end overflow-hidden">
        <Lazy className="absolute right-[5vw] top-[14vh] w-full md:w-[56vw] aspect-[1000/640]"><PenDrawing className="h-full w-full" /></Lazy>
        <div className="relative z-10 pointer-events-none max-w-[60rem]">
          <p className="mono text-[11px] uppercase tracking-[.18em] text-black/50 flex items-center gap-4 mb-8"><span className="h-px w-10 bg-black/25" />About</p>
          <Rise lines={['Behind', <span key="v" className="serif">the work.</span>]} className="display text-[13vw] md:text-[6.4vw] !leading-[1.08] tracking-[-.03em]" />
          <Reveal delay={.4}><p className="mt-8 max-w-md text-lg text-black/60 leading-relaxed">{SITE.role}. Every project starts as a single line, then becomes a shape, then the detail that makes it feel alive.</p></Reveal>
        </div>
      </section>

      {/* intro: who, in the home page's two-column rhythm */}
      <section className="px-6 md:px-[4vw] py-24 grid md:grid-cols-[1fr_1.25fr] gap-14 items-center">
        <Reveal>
          <div className="relative aspect-[4/5] overflow-hidden rounded-[28px] border border-black/10 bg-[#f3f1ec] shadow-[0_40px_80px_-50px_rgba(31,49,96,.55)]">
            <Lazy><ContourField /></Lazy>
            <div className="absolute inset-x-0 bottom-0 p-8">
              <p className="display text-[13vw] md:text-[5.2vw] leading-[.95] tracking-[-.03em]">Developer<br /><span className="serif">× designer.</span></p>
              <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-black/10 pt-6">
                {FACTS.map(([k, v]) => <div key={k}><dt className="mono text-[10px] uppercase tracking-[.18em] text-black/40 mb-1">{k}</dt><dd className="text-[15px]">{v}</dd></div>)}
              </dl>
            </div>
          </div>
        </Reveal>
        <div>
          <ScrollWords className="display text-3xl md:text-5xl !leading-[1.1]"
            text="I'm a developer who thinks like a designer. I care about how a site loads, how it moves, and how it feels in your hand." />
          <Reveal delay={.1}><p className="mt-10 text-lg text-black/60 leading-relaxed max-w-xl">Through <b className="text-black/80">bydattu</b> I partner with founders, studios and brands to build things that stand out: immersive marketing sites, commerce, software and AI systems. I write the shaders and the database queries, so nothing gets lost between design and engineering.</p></Reveal>
        </div>
      </section>

      {/* particles: same light palette, blue points */}
      <section className="relative h-[90vh]">
        <Lazy><ParticleField /></Lazy>
        <div className="relative h-full px-6 md:px-[4vw] flex items-end pb-16 pointer-events-none">
          <Rise lines={['12,000 particles.', <span key="o" className="serif">One cursor.</span>]} className="display text-5xl md:text-[6.4vw] !leading-[1.08] tracking-[-.03em]" />
        </div>
      </section>

      <VelocityMarquee items={STACK} />

      <section className="px-6 md:px-[4vw] py-24">
        <Reveal><p className="mono text-[11px] uppercase tracking-[.18em] text-black/50 flex items-center gap-4 mb-10"><span className="h-px w-10 bg-black/25" />How I work</p></Reveal>
        <div className="grid md:grid-cols-3 gap-4">
          {PRINCIPLES.map(([t, d], i) => (
            <Reveal key={t} delay={i * .08}>
              <div className="group h-full rounded-[28px] border border-black/10 bg-[#f3f1ec]/70 backdrop-blur-md p-8 transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_30px_60px_-40px_rgba(31,49,96,.55)]">
                <p className="display text-5xl text-[#5377b6]/70 mb-12">0{i + 1}</p>
                <h3 className="display text-3xl mb-3">{t}</h3><p className="text-black/55 leading-relaxed">{d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
