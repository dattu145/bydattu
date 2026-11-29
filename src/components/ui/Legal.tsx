import { Reveal } from './Shell';

export default function Legal({ title, sections }: { title: string; sections: [string, string][] }) {
  return (
    <article className="max-w-3xl mx-auto px-6 pt-44">
      <Reveal><p className="eyebrow mb-5">Last updated · November 2026</p></Reveal>
      <Reveal delay={0.05}><h1 className="display text-[12vw] md:text-[6vw] leading-[.82] mb-16">{title}</h1></Reveal>
      <div className="prose-dark text-lg">
        {sections.map(([h, p]) => <div key={h}><h2>{h}</h2><p>{p}</p></div>)}
      </div>
    </article>
  );
}
