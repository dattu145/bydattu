import { Reveal } from './Shell';

export default function Legal({ title, sections }: { title: string; sections: [string, string][] }) {
  return (
    <article className="px-6 md:px-[4vw] pt-40 pb-16 grid md:grid-cols-[1fr_2fr] gap-12">
      <div className="md:sticky md:top-32 self-start">
        <Reveal><p className="mono text-[11px] uppercase tracking-[.18em] text-black/50 flex items-center gap-4 mb-6"><span className="h-px w-10 bg-black/25" />Last updated · November 2026</p></Reveal>
        <Reveal delay={0.05}><h1 className="display text-[15vw] md:text-[6.4vw] leading-[1.08] tracking-[-.03em]">{title}<span className="serif">.</span></h1></Reveal>
        <Reveal delay={0.1}>
          <ol className="mt-10 space-y-2">
            {sections.map(([h], i) => <li key={h}><a href={`#s${i}`} className="mono text-xs text-black/50 hover:text-[#5377b6] transition-colors"><span className="text-[#5377b6]">0{i + 1}</span>&nbsp;&nbsp;{h}</a></li>)}
          </ol>
        </Reveal>
      </div>
      <div className="space-y-4">
        {sections.map(([h, p], i) => (
          <Reveal key={h} delay={.04}>
            <section id={`s${i}`} className="scroll-mt-32 rounded-[28px] border border-black/10 bg-[#f3f1ec]/70 backdrop-blur-md p-8 md:p-10">
              <p className="display text-3xl text-[#5377b6]/70 mb-6">0{i + 1}</p>
              <h2 className="display text-3xl tracking-[-.02em] mb-3">{h}</h2>
              <p className="text-lg text-black/60 leading-relaxed">{p}</p>
            </section>
          </Reveal>
        ))}
      </div>
    </article>
  );
}
