import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Reveal } from '@/components/ui/Shell';
import { Engraved } from '@/components/ui/Engraved';
import { PROJECTS } from '@/content/site';

export function generateStaticParams() { return PROJECTS.map(p => ({ slug: p.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = PROJECTS.find(x => x.slug === slug);
  return { title: p?.title ?? 'Project', description: p?.summary };
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const i = PROJECTS.findIndex(x => x.slug === slug);
  if (i < 0) notFound();
  const p = PROJECTS[i], next = PROJECTS[(i + 1) % PROJECTS.length];
  return (
    <article>
      <section className="px-6 md:px-[4vw] pt-32">
        <Reveal><Link href="/work" className="mono text-[11px] uppercase tracking-[.18em] text-black/50 hover:text-[#5377b6] transition-colors">← All work</Link></Reveal>
        <div className="mt-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <Reveal><p className="mono text-[11px] uppercase tracking-[.18em] text-black/50 flex items-center gap-4 mb-6"><span className="h-px w-10 bg-black/25" />{p.client} · {p.year}</p></Reveal>
            <Reveal delay={.08}><h1 className="display text-[15vw] md:text-[7.4vw] leading-[1.02] tracking-[-.03em]">{p.title}<span className="serif">.</span></h1></Reveal>
          </div>
          <Reveal delay={.12}><div className="flex flex-wrap gap-2 md:pb-4">{p.tags.map(t => <span key={t} className="rounded-full border border-[#5377b6]/30 text-[#5377b6] px-3.5 py-1 mono text-[10px] uppercase">{t}</span>)}</div></Reveal>
        </div>
        <Reveal delay={.15}>
          <Engraved letter={p.title.charAt(0)} seed={i} className="mt-10 aspect-[16/9] md:aspect-[21/9] rounded-[28px] border hairline" />
        </Reveal>
      </section>

      <section className="px-6 md:px-[4vw] py-24 grid md:grid-cols-[1fr_2fr] gap-16">
        <Reveal>
          <dl className="rounded-[28px] border border-black/10 bg-[#f3f1ec]/70 backdrop-blur-md p-8 space-y-6">
            <div><dt className="mono text-[10px] uppercase tracking-[.18em] text-black/40 mb-2">Client</dt><dd className="text-lg">{p.client}</dd></div>
            <div><dt className="mono text-[10px] uppercase tracking-[.18em] text-black/40 mb-2">Year</dt><dd className="text-lg">{p.year}</dd></div>
            <div><dt className="mono text-[10px] uppercase tracking-[.18em] text-black/40 mb-2">Stack</dt><dd className="text-lg">{p.tags.join(', ')}</dd></div>
            {p.url && <div><dt className="mono text-[10px] uppercase tracking-[.18em] text-black/40 mb-2">Live</dt><dd><a className="text-lg text-[#5377b6] underline underline-offset-4" href={p.url} target="_blank" rel="noreferrer">Visit site ↗</a></dd></div>}
          </dl>
        </Reveal>
        <div>
          <Reveal><p className="display text-3xl md:text-5xl leading-[1.12] tracking-[-.02em]">{p.summary}</p></Reveal>
          {p.body.map((b, k) => <Reveal key={k} delay={.08}><p className="mt-8 text-lg text-black/60 leading-relaxed max-w-2xl">{b}</p></Reveal>)}
        </div>
      </section>

      <Link href={`/work/${next.slug}`} className="group block px-6 md:px-[4vw] pb-10">
        <div className="border-t hairline pt-10 flex items-end justify-between gap-6">
          <div>
            <p className="mono text-[11px] uppercase tracking-[.18em] text-black/50 mb-4">Next project</p>
            <p className="display text-[13vw] md:text-[6.4vw] leading-[1.02] tracking-[-.03em] transition-transform duration-700 group-hover:translate-x-4">{next.title}<span className="serif">.</span></p>
          </div>
          <span className="w-14 h-14 shrink-0 rounded-full border hairline grid place-items-center -rotate-45 text-xl transition-all duration-500 group-hover:rotate-0 group-hover:bg-[#5377b6] group-hover:border-[#5377b6] group-hover:text-white">→</span>
        </div>
      </Link>
    </article>
  );
}
