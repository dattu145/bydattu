import Link from 'next/link';
import { PageHeader, Reveal, Zone } from '@/components/ui/Shell';
import { MODELS, SERVICES } from '@/content/site';

export const metadata = { title: 'Capabilities' };

const PROCESS = [
  ['Listen', 'A call to understand the goal, the audience and what success looks like.'],
  ['Shape', 'Moodboards, motion studies and a clickable prototype before a line of production code.'],
  ['Build', 'Weekly builds you can open on your phone. No black boxes.'],
  ['Launch', 'Performance, SEO and analytics checked, then handed over with documentation.'],
];

export default function Services() {
  return (
    <>
      <PageHeader theme="light" eyebrow="Capabilities" lines={['What I', <span key="m" className="signal serif">make.</span>]}
        sub="Every project is scoped to what it needs. Tell me the idea and I'll send a tailored proposal." model={{ file: MODELS.mac.file, rotation: [0, Math.PI + .6, 0] }} />
      <section className="max-w-7xl mx-auto px-6 grid md:grid-cols-2 gap-5">
        {SERVICES.map((s, i) => (
          <Reveal key={s.n} delay={(i % 2) * 0.1} className={i === 0 ? 'md:col-span-2' : ''}>
            <div className="group relative h-full ticks border hairline bg-fg/[.04] p-10 overflow-hidden">
              <div className="absolute -right-20 -top-20 w-72 h-72 rounded-full bg-signal/10 blur-3xl group-hover:bg-signal/25 transition-colors duration-700" />
              <span className="text-fg/30 text-sm">{s.n}</span>
              <h2 className="mt-10 text-4xl md:text-5xl font-semibold tracking-tight">{s.title}</h2>
              <p className="mt-5 text-fg/55 max-w-lg text-lg">{s.text}</p>
              <div className="mt-8 flex flex-wrap gap-2">{s.tags.map(t => <span key={t} className="rounded-full border hairline px-3 py-1 text-xs text-fg/60">{t}</span>)}</div>
            </div>
          </Reveal>
        ))}
      </section>
      <Zone theme="dark" className="max-w-7xl mx-auto px-6 py-40 mt-32">
        <Reveal><h2 className="display text-[12vw] md:text-[6vw] leading-[.82] mb-16">How it <span className="signal serif">works</span></h2></Reveal>
        <div className="grid md:grid-cols-4 gap-10">
          {PROCESS.map(([t, d], i) => (
            <Reveal key={t} delay={i * 0.08}>
              <p className="signal text-sm mb-4">0{i + 1}</p>
              <h3 className="text-2xl font-semibold mb-3">{t}</h3>
              <p className="text-fg/55">{d}</p>
            </Reveal>
          ))}
        </div>
        <Reveal><Link href="/contact" className="inline-flex mt-20 rounded-full bg-signal text-bone px-8 py-4 font-medium hover:brightness-110">Start a project</Link></Reveal>
      </Zone>
    </>
  );
}
