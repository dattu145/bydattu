import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DepthParallax, Reveal } from '@/components/ui/Shell';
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
      <section className="relative h-screen">
        <DepthParallax image={p.image} depth={p.depth} accent={p.accent} strength={0.06} className="absolute inset-0" />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-black/20 to-black/30" />
        <div className="absolute bottom-0 inset-x-0 max-w-7xl mx-auto px-6 pb-20">
          <Reveal><p className="eyebrow mb-5">{p.client} · {p.year}</p></Reveal>
          <Reveal delay={0.1}><h1 className="display text-[12vw] md:text-[7vw]">{p.title}</h1></Reveal>
        </div>
      </section>
      <section className="max-w-7xl mx-auto px-6 py-28 grid md:grid-cols-[1fr_2fr] gap-16">
        <Reveal>
          <dl className="space-y-6 text-sm">
            <div><dt className="eyebrow mb-2">Client</dt><dd>{p.client}</dd></div>
            <div><dt className="eyebrow mb-2">Year</dt><dd>{p.year}</dd></div>
            <div><dt className="eyebrow mb-2">Stack</dt><dd>{p.tags.join(', ')}</dd></div>
            {p.url && <div><dt className="eyebrow mb-2">Live</dt><dd><a className="underline" href={p.url} target="_blank" rel="noreferrer">Visit site ↗</a></dd></div>}
          </dl>
        </Reveal>
        <div>
          <Reveal><p className="text-3xl md:text-5xl font-semibold tracking-[-0.03em] leading-[1.1]">{p.summary}</p></Reveal>
          {p.body.map((b, k) => <Reveal key={k} delay={0.1}><p className="mt-8 text-lg text-fg/60 leading-relaxed">{b}</p></Reveal>)}
        </div>
      </section>
      <Link href={`/work/${next.slug}`} className="group block max-w-7xl mx-auto px-6">
        <div className="border-t hairline pt-10 flex items-end justify-between">
          <div><p className="eyebrow mb-3">Next project</p><p className="display text-[12vw] md:text-[6vw] leading-[.82] group-hover:translate-x-4 transition-transform duration-700">{next.title}</p></div>
          <span className="text-4xl">→</span>
        </div>
      </Link>
    </article>
  );
}
