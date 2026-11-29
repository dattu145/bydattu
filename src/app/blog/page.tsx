import Link from 'next/link';
import { PageHeader, Reveal } from '@/components/ui/Shell';
import { blogPosts } from '@/content/blog';

export const metadata = { title: 'Journal' };

export default function Blog() {
  return (
    <>
      <PageHeader theme="light" eyebrow="Journal" lines={['Notes from', <span key="s" className="signal serif">the studio.</span>]} sub="Thoughts on building for the web, automation and craft." />
      <section className="max-w-7xl mx-auto px-6 border-t hairline">
        {blogPosts.map((p, i) => (
          <Reveal key={p.slug} delay={i * 0.04}>
            <Link href={`/blog/${p.slug}`} className="group grid md:grid-cols-[10rem_1fr_auto] gap-4 md:gap-10 py-10 border-b hairline items-baseline">
              <span className="text-sm text-fg/40">{p.date}</span>
              <div>
                <p className="eyebrow mb-3">{p.category}</p>
                <h2 className="text-2xl md:text-4xl font-semibold tracking-tight group-hover:translate-x-2 transition-transform duration-500">{p.title}</h2>
                <p className="mt-3 text-fg/50 max-w-2xl">{p.excerpt}</p>
              </div>
              <span className="text-sm text-fg/40">{p.readTime}</span>
            </Link>
          </Reveal>
        ))}
      </section>
    </>
  );
}
