'use client';
import { useEffect, useState } from 'react';
import { ContourField, Lazy, PageHeader, Reveal } from '@/components/ui/Shell';
import { SITE } from '@/content/site';
import confetti from 'canvas-confetti';

const TYPES = ['Website', 'Commerce', 'Software', 'AI system', 'Something else'];
const BUDGETS = ['Let’s negotiate', 'Below ₹10k', '₹10k – ₹50k', '₹50k – ₹2L', '₹2L+'];
const NEXT = [
  ['You write', 'A few lines about the idea is plenty. Links and references help.'],
  ['I reply', 'Within a day, with first thoughts and a few questions.'],
  ['We scope it', 'A short call, then a tailored proposal with timeline and price.'],
];

/** technical-drawing annotations around the sketched telephone: leader line + mono label */
const CALLOUTS: { x: string; y: string; side: 'l' | 'r'; k: string; v: string }[] = [
  { x: '57%', y: '20%', side: 'l', k: 'Fig. 01', v: 'The line is open' },
  { x: '83%', y: '30%', side: 'r', k: 'Response', v: 'Within a day' },
  { x: '84%', y: '64%', side: 'r', k: 'Studio', v: 'India · GMT+5:30' },
  { x: '56%', y: '78%', side: 'l', k: 'Status', v: SITE.status.next },
];
function Callouts() {
  return (
    <div className="pointer-events-none absolute inset-0 hidden md:block z-[2]">
      {CALLOUTS.map((c, i) => (
        <div key={c.k} className="absolute" style={{ left: c.x, top: c.y, transform: c.side === 'l' ? 'translateX(-100%)' : undefined }}>
          <div className="flex items-center gap-3 opacity-0 animate-[fadeUp_.9s_cubic-bezier(.16,1,.3,1)_forwards]"
            style={{ animationDelay: `${1.2 + i * .15}s`, flexDirection: c.side === 'l' ? 'row' : 'row-reverse' }}>
            <div className={c.side === 'l' ? 'text-right' : ''}>
              <p className="mono text-[10px] uppercase tracking-[.18em] text-[#5377b6]">{c.k}</p>
              <p className="text-[15px] text-black/65 whitespace-nowrap">{c.v}</p>
            </div>
            <span className={`flex items-center ${c.side === 'l' ? '' : 'flex-row-reverse'}`}><span className="h-px w-16 bg-black/25" /><span className="h-1.5 w-1.5 rounded-full border border-[#5377b6] bg-[#f3f1ec]" /></span>
          </div>
        </div>
      ))}
    </div>
  );
}

/** live clock in the studio's timezone, so people know when to expect a reply */
function useLocalTime(tz: string) {
  const [t, setT] = useState('');
  useEffect(() => {
    const f = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: tz });
    const tick = () => setT(f.format(new Date()));
    tick(); const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, [tz]);
  return t;
}

export default function Contact() {
  const [type, setType] = useState(TYPES[0]);
  const [budget, setBudget] = useState(BUDGETS[0]);
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [err, setErr] = useState(''), [who, setWho] = useState('');
  const time = useLocalTime(SITE.timezone);
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (state === 'sending') return;
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setState('sending'); setErr('');
    try {
      const r = await fetch('/api/contact', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...f, type, budget }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || 'Could not send right now. Please try again.');
      setWho((f.name || '').split(' ')[0]); setState('sent');
      // celebrate in the theme colours
      const colors = ['#5377b6', '#141414', '#e5322d', '#f3f1ec'];
      confetti({ particleCount: 140, spread: 80, origin: { y: .6 }, colors });
      setTimeout(() => confetti({ particleCount: 80, angle: 60, spread: 60, origin: { x: 0, y: .7 }, colors }), 250);
      setTimeout(() => confetti({ particleCount: 80, angle: 120, spread: 60, origin: { x: 1, y: .7 }, colors }), 400);
    } catch (x) { setErr((x as Error).message); setState('error'); }
  };
  const field = 'peer w-full bg-transparent border-b border-black/15 pt-7 pb-3 text-xl outline-none transition-colors focus:border-[#5377b6] placeholder-transparent';
  const label = 'pointer-events-none absolute left-0 top-7 text-xl text-black/35 transition-all duration-300 peer-focus:top-0 peer-focus:text-[11px] peer-focus:tracking-[.18em] peer-focus:uppercase peer-focus:text-[#5377b6] peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:text-[11px] peer-[:not(:placeholder-shown)]:tracking-[.18em] peer-[:not(:placeholder-shown)]:uppercase';
  const chip = (on: boolean) => `rounded-full px-5 py-2.5 text-sm border transition-all duration-300 ${on ? 'bg-[#5377b6] text-white border-[#5377b6] shadow-[0_8px_24px_-10px_rgba(83,119,182,.8)]' : 'border-black/12 text-black/65 hover:border-[#5377b6]/50 hover:text-[#5377b6]'}`;

  return (
    <>
      <PageHeader eyebrow="Contact" lines={['Say', <span key="h" className="serif">hello.</span>]}
        sub="Tell me what you're building. Every message is read and answered personally."
        model={{ file: '/models/telephone.glb', rotation: [.18, -.65, 0], fit: 3.4 }} backdrop
        aside={<Callouts />} />

      <section className="relative px-6 md:px-[4vw] pb-6">
        {/* topographic lines drifting behind the form, as behind the home page's approach cards */}
        <div className="pointer-events-none absolute -inset-x-[4vw] -top-20 bottom-0 [mask-image:linear-gradient(to_bottom,transparent,#000_15%,#000_80%,transparent)]"><Lazy><ContourField /></Lazy></div>

        <div className="relative grid lg:grid-cols-[1fr_1.45fr] gap-6">
          {/* left: the studio, right now */}
          <div className="flex flex-col gap-6">
            <Reveal>
              <div className="rounded-[28px] border border-black/10 bg-[#f3f1ec]/70 backdrop-blur-md p-8 shadow-[0_30px_60px_-40px_rgba(31,49,96,.45)]">
                <p className="mono text-[11px] uppercase tracking-[.18em] text-black/45 mb-6">Right now</p>
                <div className="flex items-center gap-3 text-lg">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#5377b6] opacity-60" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#5377b6]" />
                  </span>
                  {SITE.status.label}
                </div>
                <p className="mt-2 text-black/50">{SITE.status.next}</p>
                <div className="mt-8 grid grid-cols-2 gap-6 border-t border-black/10 pt-6">
                  <div><p className="mono text-[10px] uppercase tracking-[.18em] text-black/40 mb-2">Studio time</p><p className="display text-4xl tabular-nums">{time || '··:··'}</p><p className="text-sm text-black/45 mt-1">IST · GMT+5:30</p></div>
                  <div><p className="mono text-[10px] uppercase tracking-[.18em] text-black/40 mb-2">Response</p><p className="display text-4xl"><span className="serif">24h</span></p><p className="text-sm text-black/45 mt-1">{SITE.location}</p></div>
                </div>
              </div>
            </Reveal>
            <Reveal delay={.08}>
              <div className="rounded-[28px] border border-black/10 bg-[#f3f1ec]/70 backdrop-blur-md p-8">
                <p className="mono text-[11px] uppercase tracking-[.18em] text-black/45 mb-6">What happens next</p>
                <ol className="space-y-6">
                  {NEXT.map(([t, d], i) => (
                    <li key={t} className="grid grid-cols-[2.5rem_1fr] gap-2">
                      <span className="display text-2xl text-[#5377b6]/70">0{i + 1}</span>
                      <div><p className="text-lg">{t}</p><p className="text-black/50 text-[15px] leading-relaxed">{d}</p></div>
                    </li>
                  ))}
                </ol>
              </div>
            </Reveal>
          </div>

          {/* right: the form */}
          <Reveal delay={.12}>
            {state === 'sent' ? (
              <div role="status" className="h-full rounded-[28px] border border-black/10 bg-[#f3f1ec]/75 backdrop-blur-md p-8 md:p-12 shadow-[0_40px_80px_-50px_rgba(31,49,96,.55)] flex flex-col justify-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#5377b6] text-white text-2xl">✓</span>
                <p className="mono text-[11px] uppercase tracking-[.18em] text-[#5377b6] mt-8">Request sent</p>
                <h2 className="display text-[10vw] md:text-[3.6vw] leading-[1.05] tracking-[-.03em] mt-3">Thank you{who ? `, ${who}` : ''}<span className="serif">.</span></h2>
                <p className="mt-5 max-w-[30rem] text-lg leading-relaxed text-black/65">Your request is in. <b className="text-[#141414] font-medium">I&apos;ll call you within a day</b> to talk it through. A confirmation with a copy of your message is on its way to your inbox.</p>
                <button type="button" onClick={() => setState('idle')} className="mt-10 self-start rounded-full border border-black/15 px-6 py-3 text-sm text-black/65 transition-colors hover:border-[#5377b6] hover:text-[#5377b6]">Send another message</button>
              </div>
            ) : (
            <form onSubmit={submit} className="h-full rounded-[28px] border border-black/10 bg-[#f3f1ec]/75 backdrop-blur-md p-8 md:p-12 shadow-[0_40px_80px_-50px_rgba(31,49,96,.55)] space-y-10">
              <div>
                <p className="mono text-[11px] uppercase tracking-[.18em] text-black/45 mb-4">I&apos;m interested in</p>
                <div className="flex flex-wrap gap-2">{TYPES.map(t => <button type="button" key={t} onClick={() => setType(t)} className={chip(type === t)}>{t}</button>)}</div>
              </div>
              <div className="grid md:grid-cols-3 gap-8">
                <label className="relative block"><input required name="name" placeholder="Your name" className={field} /><span className={label}>Your name</span></label>
                <label className="relative block"><input required type="email" name="email" placeholder="Email" className={field} /><span className={label}>Email</span></label>
                <label className="relative block"><input type="tel" name="phone" inputMode="tel" autoComplete="tel" pattern="[0-9+()\s-]{7,}" title="Digits, spaces, +, - and brackets" placeholder="Phone" className={field} /><span className={label}>Phone</span></label>
              </div>
              <label className="relative block"><textarea required name="message" rows={4} placeholder="Tell me about the project" className={`${field} resize-none`} /><span className={label}>Tell me about the project</span></label>
              <div>
                <p className="mono text-[11px] uppercase tracking-[.18em] text-black/45 mb-4">Budget</p>
                <div className="flex flex-wrap gap-2">{BUDGETS.map(b => <button type="button" key={b} onClick={() => setBudget(b)} className={chip(budget === b)}>{b}</button>)}</div>
              </div>
              <div className="flex flex-wrap items-center gap-6 pt-2">
                <button disabled={state === 'sending'} className="group inline-flex items-center gap-3 rounded-full bg-[#141414] text-white px-9 py-4 font-medium transition-colors duration-300 hover:bg-[#5377b6] disabled:opacity-60 disabled:cursor-wait">
                  {state === 'sending' ? 'Sending…' : 'Send message'}
                  <span className={`transition-transform duration-300 group-hover:translate-x-1 ${state === 'sending' ? 'animate-pulse' : ''}`}>→</span>
                </button>
                {state === 'error'
                  ? <p role="alert" className="text-sm text-[#e5322d]">{err}</p>
                  : <p className="text-sm text-black/45">I&apos;ll call you within a day.</p>}
              </div>
              {/* honeypot: hidden from people, bots fill it */}
              <input name="company" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
            </form>
            )}
          </Reveal>
        </div>

        <Reveal>
          <div className="relative mt-24">
            <p className="mono text-[11px] uppercase tracking-[.18em] text-black/45 flex items-center gap-4 mb-6"><span className="h-px w-10 bg-black/25" />Or just write</p>
            <a href={`mailto:${SITE.email}`} className="group relative inline-block display text-[9vw] md:text-[6.4vw] leading-[1.05] tracking-[-.03em]">
              {SITE.email.split('@')[0]}<span className="serif">@</span>{SITE.email.split('@')[1]}
              <span className="absolute left-0 -bottom-1 h-[3px] w-0 bg-[#5377b6] transition-all duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:w-full" />
            </a>
            <div className="mt-8 flex flex-wrap gap-3">
              {SITE.socials.map(s => <a key={s.label} href={s.href} target="_blank" rel="noreferrer" className="rounded-full border border-black/12 px-5 py-2.5 text-sm text-black/65 transition-colors hover:border-[#5377b6] hover:text-[#5377b6]">{s.label} ↗</a>)}
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
