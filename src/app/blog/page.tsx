import Link from 'next/link';
import { PageHeader, Reveal } from '@/components/ui/Shell';
import { blogPosts } from '@/content/blog';

export const metadata = { title: 'Journal' };

export default function Blog() {
  return (
    <>
      <PageHeader eyebrow={`Journal · ${blogPosts.length} notes`} lines={['Notes from', <span key="s" className="serif">the studio.</span>]}
        sub="Thoughts on building for the web, automation and craft." />
      <section className="px-6 md:px-[4vw] pb-10">
        <div className="border-t border-black/12">
          {blogPosts.map((p, i) => (
            <Reveal key={p.slug} delay={i * .04}>
              <Link href={`/blog/${p.slug}`} className="group relative grid md:grid-cols-[9rem_1fr_auto] gap-4 md:gap-12 py-10 border-b border-black/12 items-start">
                {/* soft blue wash slides in on hover */}
                <span className="pointer-events-none absolute inset-y-0 -inset-x-[4vw] origin-left scale-x-0 bg-gradient-to-r from-[#5377b6]/[.07] to-transparent transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-x-100" />
                <span className="relative mono text-xs text-[#5377b6] pt-2">{String(i + 1).padStart(2, '0')} · {p.date}</span>
                <div className="relative">
                  <span className="rounded-full border border-[#5377b6]/30 text-[#5377b6] px-3.5 py-1 mono text-[10px] uppercase">{p.category}</span>
                  <h2 className="display mt-5 text-3xl md:text-[3.2vw] leading-[1.08] tracking-[-.02em] transition-transform duration-500 group-hover:translate-x-2">{p.title}</h2>
                  <p className="mt-4 text-black/55 max-w-2xl leading-relaxed">{p.excerpt}</p>
                </div>
                <div className="relative flex md:flex-col items-center md:items-end justify-between gap-6 h-full">
                  <span className="mono text-[11px] uppercase tracking-[.18em] text-black/45">{p.readTime}</span>
                  <span className="w-12 h-12 rounded-full border hairline grid place-items-center -rotate-45 transition-all duration-500 group-hover:rotate-0 group-hover:bg-[#5377b6] group-hover:border-[#5377b6] group-hover:text-white">→</span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
