import Link from 'next/link';
import { ServicesHero } from '@/components/ui/Blueprint';
import { ContourField, Lazy, Reveal } from '@/components/ui/Shell';
import { SERVICES } from '@/content/site';

export const metadata = { title: 'Capabilities' };

/** what each engagement typically includes, keyed by service number */
const INCLUDES: Record<string, string[]> = {
  '01': ['Art direction & motion design', 'Custom WebGL scenes & shaders', 'CMS so you can edit content', 'Performance & accessibility pass'],
  '02': ['Storefront design & build', '3D / AR product viewers', 'Checkout & conversion tuning', 'Apps, payments & integrations'],
  '03': ['Product & UX design', 'Web apps, dashboards & tools', 'APIs, auth & databases', 'Hosting, monitoring & handover'],
  '04': ['Assistants & chat interfaces', 'Search over your own content', 'Automations & workflows', 'Evaluation & guard rails'],
  '05': ['Prototypes & experiments', 'Interactive installations', 'Generative visuals', 'Launch campaigns & microsites'],
};

const PROCESS = [
  ['Listen', 'A call to understand the goal, the audience and what success looks like.'],
  ['Shape', 'Moodboards, motion studies and a clickable prototype before a line of production code.'],
  ['Build', 'Weekly builds you can open on your phone. No black boxes.'],
  ['Launch', 'Performance, SEO and analytics checked, then handed over with documentation.'],
];

export default function Services() {
  return (
    <>
      <ServicesHero />

      <section className="px-6 md:px-[4vw] pb-16 space-y-4">
        {SERVICES.map((s, i) => (
          <Reveal key={s.n} delay={.04}>
            <article className="group relative overflow-hidden rounded-[28px] border hairline bg-[#f6f4f0] p-7 md:p-12 grid md:grid-cols-[1.1fr_1fr] gap-10 transition-all duration-500 hover:-translate-y-1 hover:border-[#5377b6]/40 hover:shadow-[0_24px_60px_-30px_rgba(31,49,96,.4)]">
              <span className="pointer-events-none absolute -bottom-[12%] right-[2%] display font-[200] leading-none text-[#5377b6] opacity-[.07] text-[40vw] md:text-[15vw] transition-opacity duration-500 group-hover:opacity-[.14]">{s.n}</span>
              <div className="relative">
                <span className="mono text-xs text-[#5377b6]">{s.n} / 0{SERVICES.length}</span>
                <h2 className="display text-[11vw] md:text-[4.2vw] leading-[1.02] tracking-[-.03em] mt-6">{s.title}</h2>
                <p className="mt-5 max-w-md text-lg leading-relaxed text-black/60">{s.text}</p>
                <div className="mt-8 flex flex-wrap gap-2">
                  {s.tags.map(t => <span key={t} className="rounded-full border border-[#5377b6]/30 text-[#5377b6] px-3.5 py-1 mono text-[10px] uppercase">{t}</span>)}
                </div>
              </div>
              <div className="relative md:pt-12">
                <p className="mono text-[11px] uppercase tracking-[.18em] text-black/45 mb-5">What you get</p>
                <ul className="divide-y divide-black/10 border-y border-black/10">
                  {(INCLUDES[s.n] ?? []).map(x => (
                    <li key={x} className="flex items-center justify-between py-4 text-[17px]">
                      {x}<span className="text-[#5377b6] opacity-0 -translate-x-2 transition-all duration-500 group-hover:opacity-100 group-hover:translate-x-0">✺</span>
                    </li>
                  ))}
                </ul>
                <Link href="/contact" className="mt-8 inline-flex items-center gap-3 text-[15px]">
                  <span className="w-10 h-10 rounded-full border hairline grid place-items-center -rotate-45 transition-all duration-500 group-hover:rotate-0 group-hover:bg-[#5377b6] group-hover:border-[#5377b6] group-hover:text-white">→</span>
                  Talk about {s.title}
                </Link>
              </div>
            </article>
          </Reveal>
        ))}
      </section>

      {/* process over drifting contour lines */}
      <section className="relative px-6 md:px-[4vw] pt-20 pb-6">
        <div className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,transparent,#000_20%,#000_80%,transparent)]"><Lazy><ContourField /></Lazy></div>
        <div className="relative">
          <Reveal><p className="mono text-[11px] uppercase tracking-[.18em] text-black/50 flex items-center gap-4 mb-6"><span className="h-px w-10 bg-black/25" />Process</p></Reveal>
          <Reveal><h2 className="display text-[13vw] md:text-[5.6vw] leading-[1.08] tracking-[-.03em] mb-14">How it <span className="serif">works.</span></h2></Reveal>
          <div className="grid md:grid-cols-4 gap-4">
            {PROCESS.map(([t, d], i) => (
              <Reveal key={t} delay={i * .08}>
                <div className="h-full rounded-[28px] border border-black/10 bg-[#f3f1ec]/70 backdrop-blur-md p-7">
                  <p className="display text-5xl text-[#5377b6]/70 mb-10">0{i + 1}</p>
                  <h3 className="display text-2xl mb-2">{t}</h3>
                  <p className="text-black/55 leading-relaxed">{d}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal>
            <Link href="/contact" className="group mt-14 inline-flex items-center gap-3 rounded-full bg-[#141414] text-white px-9 py-4 font-medium transition-colors duration-300 hover:bg-[#5377b6]">
              Start a project <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
            </Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
