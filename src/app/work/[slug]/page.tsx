import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Reveal } from '@/components/ui/Shell';
import { Engraved } from '@/components/ui/Engraved';
import { MediaLightbox, VideoTile, ImageTile } from '@/components/ui/WorkMedia';
import { PROJECTS, mediaFor, siteHref, siteLabel, type Project } from '@/content/site';

/** the brand card beside the hero recording: accent-washed, with a slowly turning "live site" stamp */
function BrandPanel({ p, n, total }: { p: Project; n: number; total: number }) {
  const ring = `Live site · ${siteLabel(p) ?? p.title} · ${p.client} · `;
  return (
    <aside className="relative overflow-hidden rounded-[28px] p-7 flex flex-col justify-between min-h-[420px] text-[#141414]"
      style={{ background: `radial-gradient(120% 80% at 100% 0%, ${p.accent}55, transparent 60%), radial-gradient(90% 70% at 0% 100%, ${p.accent}30, transparent 65%), #ebe8e1` }}>
      <div className="flex items-start justify-between">
        <p className="mono text-[10px] uppercase tracking-[.18em] text-black/55">Case {String(n + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</p>
        <span className="w-3 h-3 rounded-full" style={{ background: p.accent, boxShadow: `0 0 0 6px ${p.accent}33` }} />
      </div>

      <div className="relative mx-auto my-6 w-[190px] h-[190px]">
        <svg viewBox="0 0 200 200" className="absolute inset-0 animate-[spin_22s_linear_infinite]">
          <defs><path id={`ring-${p.slug}`} d="M100,100 m-82,0 a82,82 0 1,1 164,0 a82,82 0 1,1 -164,0" /></defs>
          <text className="mono" fontSize="11.5" letterSpacing="2.6" fill="#141414" style={{ textTransform: 'uppercase' }}>
            <textPath href={`#ring-${p.slug}`} textLength="512" lengthAdjust="spacingAndGlyphs">{ring}</textPath>
          </text>
        </svg>
        <span className="absolute inset-[46px] rounded-full grid place-items-center display text-[44px] tracking-[-.04em] text-white shadow-[0_20px_40px_-18px_rgba(0,0,0,.5)]" style={{ background: p.accent }}>
          {p.logo ? <img src={p.logo} alt={p.title} className="w-[68%] h-[68%] object-contain [filter:brightness(0)_invert(1)]" /> : p.title.split(' ').map(w => w[0]).join('').slice(0, 2)}
        </span>
      </div>

      <div>
        <dl className="grid grid-cols-3 gap-3 border-t border-black/15 pt-4 mb-5">
          <div><dt className="mono text-[9px] uppercase tracking-[.16em] text-black/45">Year</dt><dd className="display text-2xl">{p.year}</dd></div>
          <div><dt className="mono text-[9px] uppercase tracking-[.16em] text-black/45">Built as</dt><dd className="text-[14px] leading-tight mt-1.5">{p.tags[0]}</dd></div>
          <div><dt className="mono text-[9px] uppercase tracking-[.16em] text-black/45">Accent</dt><dd className="mono text-[12px] mt-2 uppercase">{p.accent}</dd></div>
        </dl>
        {siteHref(p) && (
          <a href={siteHref(p)} target="_blank" rel="noreferrer" className="group flex items-center justify-between rounded-full bg-[#141414] text-[#f3f1ec] pl-5 pr-1.5 py-1.5 text-[14px] hover:bg-[#5377b6] transition-colors">
            Visit {siteLabel(p)}
            <span className="w-9 h-9 rounded-full bg-[#f3f1ec] text-[#141414] grid place-items-center transition-transform duration-500 group-hover:rotate-45">↗</span>
          </a>
        )}
      </div>
    </aside>
  );
}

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
  const m = mediaFor(p.slug), [lead, ...vids] = m.videos;
  return (
    <MediaLightbox><article>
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
          <div className="mt-10 grid lg:grid-cols-[380px_1fr] gap-4">
            <BrandPanel p={p} n={i} total={PROJECTS.length} />
            {lead
              ? <VideoTile {...lead} caption={false} className="w-full aspect-video rounded-[28px]" />
              : m.images[0]
                ? <ImageTile {...m.images[0]} className="w-full aspect-video rounded-[28px]" />
                : <Engraved letter={p.title.charAt(0)} seed={i} className="aspect-video rounded-[28px] border hairline" />}
          </div>
        </Reveal>
      </section>

      <section className="px-6 md:px-[4vw] py-24 grid md:grid-cols-[1fr_2fr] gap-16">
        <Reveal>
          <dl className="rounded-[28px] border border-black/10 bg-[#f3f1ec]/70 backdrop-blur-md p-8 space-y-6">
            <div><dt className="mono text-[10px] uppercase tracking-[.18em] text-black/40 mb-2">Client</dt><dd className="text-lg">{p.client}</dd></div>
            <div><dt className="mono text-[10px] uppercase tracking-[.18em] text-black/40 mb-2">Year</dt><dd className="text-lg">{p.year}</dd></div>
            <div><dt className="mono text-[10px] uppercase tracking-[.18em] text-black/40 mb-2">Stack</dt><dd className="text-lg">{p.tags.join(', ')}</dd></div>
            {p.url && <div><dt className="mono text-[10px] uppercase tracking-[.18em] text-black/40 mb-2">Live</dt><dd><a className="text-lg text-[#5377b6] underline underline-offset-4" href={siteHref(p)} target="_blank" rel="noreferrer">{siteLabel(p)} ↗</a></dd></div>}
          </dl>
        </Reveal>
        <div>
          <Reveal><p className="display text-3xl md:text-5xl leading-[1.12] tracking-[-.02em]">{p.summary}</p></Reveal>
          {p.body.map((b, k) => <Reveal key={k} delay={.08}><p className="mt-8 text-lg text-black/60 leading-relaxed max-w-2xl">{b}</p></Reveal>)}
        </div>
      </section>

      {(vids.length > 0 || m.images.length > (lead ? 0 : 1)) && (
        <section className="px-6 md:px-[4vw] pb-24">
          <div className="flex items-end justify-between gap-6 border-b hairline pb-5 mb-6">
            <p className="mono text-[11px] uppercase tracking-[.18em] text-black/50 flex items-center gap-4"><span className="h-px w-10 bg-black/25" />From the live site</p>
            <p className="mono text-[11px] uppercase tracking-[.18em] text-black/40">{m.videos.length} recordings · {m.images.length} frames</p>
          </div>
          {vids.length > 0 && (
            <div className="grid md:grid-cols-2 gap-4">
              {vids.map((v, k) => <Reveal key={v.src} delay={(k % 2) * .06}><VideoTile {...v} className={`w-full ${vids.length % 2 && k === vids.length - 1 ? 'md:col-span-2 aspect-[21/9]' : 'aspect-[16/10]'}`} /></Reveal>)}
            </div>
          )}
          {m.images.length > (lead ? 0 : 1) && (
            <div className="mt-4 grid grid-cols-2 md:grid-cols-3 gap-4">
              {m.images.slice(lead ? 0 : 1).map((im, k) => <Reveal key={im.src} delay={(k % 3) * .05}><ImageTile {...im} className="w-full aspect-[16/10]" /></Reveal>)}
            </div>
          )}
        </section>
      )}

      <Link href={`/work/${next.slug}`} className="group block px-6 md:px-[4vw] pb-10">
        <div className="border-t hairline pt-10 flex items-end justify-between gap-6">
          <div>
            <p className="mono text-[11px] uppercase tracking-[.18em] text-black/50 mb-4">Next project</p>
            <p className="display text-[13vw] md:text-[6.4vw] leading-[1.02] tracking-[-.03em] transition-transform duration-700 group-hover:translate-x-4">{next.title}<span className="serif">.</span></p>
          </div>
          <span className="w-14 h-14 shrink-0 rounded-full border hairline grid place-items-center -rotate-45 text-xl transition-all duration-500 group-hover:rotate-0 group-hover:bg-[#5377b6] group-hover:border-[#5377b6] group-hover:text-white">→</span>
        </div>
      </Link>
    </article></MediaLightbox>
  );
}
