import Link from 'next/link';
import WorkHero from '@/components/ui/WorkHero';
import { Reveal } from '@/components/ui/Shell';
import { Engraved } from '@/components/ui/Engraved';
import { PROJECTS } from '@/content/site';

export const metadata = { title: 'Work' };

export default function Work() {
  return (
    <>
      <WorkHero />

      <section className="px-6 md:px-[4vw] pb-10 space-y-4">
        {PROJECTS.map((p, i) => (
          <Reveal key={p.slug} delay={.04}>
            <Link href={`/work/${p.slug}`}
              className="group grid md:grid-cols-2 gap-0 overflow-hidden rounded-[28px] border hairline bg-[#f6f4f0] transition-all duration-500 hover:-translate-y-1 hover:border-[#5377b6]/40 hover:shadow-[0_30px_70px_-40px_rgba(31,49,96,.5)]">
              <Engraved letter={p.title.charAt(0)} seed={i} className={`aspect-[16/11] md:aspect-auto md:min-h-[460px] ${i % 2 ? 'md:order-2' : ''}`} />
              <div className="flex flex-col justify-between p-8 md:p-12">
                <div className="flex items-center justify-between">
                  <span className="mono text-xs text-[#5377b6]">{String(i + 1).padStart(2, '0')} / {String(PROJECTS.length).padStart(2, '0')}</span>
                  <span className="mono text-[11px] uppercase tracking-[.18em] text-black/45">{p.year}</span>
                </div>
                <div className="mt-16">
                  <p className="mono text-[11px] uppercase tracking-[.18em] text-black/45 mb-4">{p.client}</p>
                  <h2 className="display text-[12vw] md:text-[4.6vw] leading-[1.02] tracking-[-.03em]">{p.title}</h2>
                  <p className="mt-5 max-w-md text-lg leading-relaxed text-black/60">{p.summary}</p>
                  <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap gap-2">
                      {p.tags.map(t => <span key={t} className="rounded-full border border-[#5377b6]/30 text-[#5377b6] px-3.5 py-1 mono text-[10px] uppercase">{t}</span>)}
                    </div>
                    <span className="w-12 h-12 rounded-full border hairline grid place-items-center -rotate-45 transition-all duration-500 group-hover:rotate-0 group-hover:bg-[#5377b6] group-hover:border-[#5377b6] group-hover:text-white">→</span>
                  </div>
                </div>
              </div>
            </Link>
          </Reveal>
        ))}
      </section>
    </>
  );
}
