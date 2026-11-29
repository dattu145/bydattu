import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Reveal } from '@/components/ui/Shell';
import { blogPosts } from '@/content/blog';

export function generateStaticParams() { return blogPosts.map(p => ({ slug: p.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = blogPosts.find(x => x.slug === slug);
  return { title: p?.title ?? 'Journal', description: p?.excerpt };
}

/** Tiny markdown renderer for the post format used in content/blog.ts. */
function inline(s: string) {
  return s.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part);
}

export default async function Post({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = blogPosts.find(x => x.slug === slug);
  if (!post) notFound();
  const blocks = post.content.trim().split(/\n\s*\n/);
  return (
    <article className="max-w-3xl mx-auto px-6 pt-44">
      <Reveal><Link href="/blog" className="text-sm text-fg/50 hover:text-fg">← Journal</Link></Reveal>
      <Reveal delay={0.05}><p className="eyebrow mt-10 mb-5">{post.category} · {post.date} · {post.readTime}</p></Reveal>
      <Reveal delay={0.1}><h1 className="display text-5xl md:text-7xl">{post.title}</h1></Reveal>
      <div className="prose-dark mt-16 text-lg">
        {blocks.map((b, i) => {
          const t = b.trim();
          if (t.startsWith('## ')) return <h2 key={i}>{t.slice(3)}</h2>;
          if (/^\d+\./.test(t)) return <ol key={i}>{t.split('\n').map((l, k) => <li key={k}>{inline(l.replace(/^\d+\.\s*/, ''))}</li>)}</ol>;
          return <p key={i}>{t.split('\n').map((l, k) => <span key={k}>{k > 0 && <br />}{inline(l.trim())}</span>)}</p>;
        })}
      </div>
    </article>
  );
}
