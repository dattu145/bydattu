'use client';
import { DepthParallax, PageHeader, ParticleField, Reveal, Rise, ScrollWords, VelocityMarquee, Zone } from '@/components/ui/Shell';
import { MODELS, SITE } from '@/content/site';

const STACK = ['Next.js', 'Three.js', 'GLSL', 'WebGL', 'R3F', 'Blender', 'Shopify', 'TypeScript', 'LLMs'];
const PRINCIPLES = [
  ['Craft over templates', 'Everything is built for the project. Nothing comes off the shelf.'],
  ['Fast is a feature', 'Rich visuals and a perfect Lighthouse score are not mutually exclusive.'],
  ['One point of contact', 'You talk to the person writing the code. Always.'],
];

export default function About() {
  return (
    <>
      <PageHeader eyebrow="About · hover the bust to x-ray it" lines={['Datta', <span key="v" className="signal serif">Vignesh.</span>]}
        sub={SITE.role} model={{ file: MODELS.hand.file }} />

      <Zone theme="light" className="py-40">
        <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-[1fr_1.2fr] gap-16 items-center">
          <Reveal>
            <DepthParallax image="/images/about-studio.jpg" depth="/images/about-studio-depth.png" strength={.04} accent="#2997ff" className="ticks aspect-[4/5] border hairline" />
          </Reveal>
          <div>
            <ScrollWords className="display text-3xl md:text-5xl !leading-[1.05]"
              text="I'm a developer who thinks like a designer. I care about how a site loads, how it moves, and how it feels in your hand." />
            <Reveal delay={.1}><p className="mt-10 text-lg opacity-70 leading-relaxed max-w-xl">Through <b>bydattu</b> I partner with founders, studios and brands to build things that stand out: immersive marketing sites, commerce, software and AI systems. I write the shaders and the database queries, so nothing gets lost between design and engineering.</p></Reveal>
          </div>
        </div>
      </Zone>

      <Zone theme="dark">
        <div className="relative h-screen">
          <div className="absolute inset-0"><ParticleField /></div>
          <div className="relative h-full max-w-7xl mx-auto px-6 flex items-end pb-20 pointer-events-none">
            <Rise lines={['12,000 particles.', <span key="o" className="signal serif">One cursor.</span>]} className="display text-5xl md:text-[6vw]" />
          </div>
        </div>
      </Zone>

      <Zone theme="light"><VelocityMarquee items={STACK} /></Zone>

      <Zone theme="light" className="py-40">
        <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-3 gap-6">
          {PRINCIPLES.map(([t, d], i) => (
            <Reveal key={t} delay={i * .1}>
              <div className="ticks border hairline p-8 h-full">
                <p className="mono text-xs signal mb-10">0{i + 1}</p>
                <h3 className="display text-3xl mb-3">{t}</h3><p className="opacity-70">{d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </Zone>
    </>
  );
}
