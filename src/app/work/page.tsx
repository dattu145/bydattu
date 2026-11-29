import { PageHeader, ProjectCard } from '@/components/ui/Shell';
import { PROJECTS } from '@/content/site';

export const metadata = { title: 'Work' };

export default function Work() {
  return (
    <>
      <PageHeader eyebrow={`Portfolio · ${PROJECTS.length} projects`} lines={['Selected', <span key="w" className="signal serif">work.</span>]}
        sub="Websites, stores, software and AI systems. Move your cursor over any project; the images have depth." />
      <section className="max-w-7xl mx-auto px-6 grid md:grid-cols-2 gap-6">
        {PROJECTS.map((p, i) => (
          <div key={p.slug} className={i % 3 === 0 ? 'md:col-span-2' : ''}>
            <ProjectCard p={p} i={i} large={i % 3 === 0} />
          </div>
        ))}
      </section>
    </>
  );
}
