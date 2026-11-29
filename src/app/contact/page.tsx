'use client';
import { useState } from 'react';
import { PageHeader, Reveal } from '@/components/ui/Shell';
import { MODELS, SITE } from '@/content/site';

const TYPES = ['Website', 'Commerce', 'Software', 'AI system', 'Something else'];

export default function Contact() {
  const [type, setType] = useState(TYPES[0]);
  const [sent, setSent] = useState(false);
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = `Name: ${f.get('name')}\nEmail: ${f.get('email')}\nProject: ${type}\n\n${f.get('message')}`;
    window.location.href = `mailto:${SITE.email}?subject=${encodeURIComponent(`New project: ${type}`)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };
  const field = 'w-full bg-transparent border-b hairline py-4 text-xl outline-none focus:border-signal transition-colors placeholder:text-fg/25';
  return (
    <>
      <PageHeader eyebrow="Contact" lines={['Say', <span key="h" className="signal serif">hello.</span>]} sub={`${SITE.location}. I reply within one working day.`} model={{ file: MODELS.phone.file, rotation: [.2, -.5, 0] }} />
      <section className="max-w-4xl mx-auto px-6">
        <Reveal>
          <form onSubmit={submit} className="space-y-10">
            <div>
              <p className="eyebrow mb-4">I&apos;m interested in</p>
              <div className="flex flex-wrap gap-2">
                {TYPES.map(t => (
                  <button type="button" key={t} onClick={() => setType(t)}
                    className={`rounded-full px-5 py-2.5 text-sm border transition ${type === t ? 'bg-signal text-bone border-fg' : 'hairline text-fg/70 hover:border-fg/40'}`}>{t}</button>
                ))}
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-10">
              <input required name="name" placeholder="Your name" className={field} />
              <input required type="email" name="email" placeholder="Email" className={field} />
            </div>
            <textarea required name="message" rows={4} placeholder="Tell me about the project" className={field} />
            <button className="rounded-full bg-signal text-bone px-10 py-4 font-medium hover:brightness-110 transition">{sent ? 'Opening your mail app…' : 'Send message'}</button>
          </form>
        </Reveal>
        <Reveal><a href={`mailto:${SITE.email}`} className="block mt-24 display text-4xl md:text-7xl">{SITE.email}</a></Reveal>
      </section>
    </>
  );
}
