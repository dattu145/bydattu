'use client';
import { useRef, useState, useTransition } from 'react';
import confetti from 'canvas-confetti';
import { BRIEF, PALETTES, HAVE, type BriefData } from '@/lib/brief';
import { Card, Eyebrow, btn, btnGhost, input, label } from '@/app/studio/ui';
import { saveBrief, briefFiles, briefCall } from './actions';

type F = { path: string; url: string };
type Status = 'todo' | 'draft' | 'submitted' | 'call';

const arr = (v: unknown) => (Array.isArray(v) ? v : []) as string[];
const str = (v: unknown) => (typeof v === 'string' ? v : '');

export default function BriefWizard({ token, first, initial, status: s0, files: f0 }: { token: string; first: string; initial: BriefData; status: Status; files: F[] }) {
  const [data, setData] = useState<BriefData>(initial);
  const [status, setStatus] = useState<Status>(s0);
  const [step, setStep] = useState(-1); // -1 = intro / summary screen
  const [files, setFiles] = useState<F[]>(f0);
  const [pending, start] = useTransition();
  const [err, setErr] = useState('');
  const fileIn = useRef<HTMLInputElement>(null);

  const set = (k: string, v: string | string[]) => setData(d => ({ ...d, [k]: v }));
  const toggle = (k: string, v: string, multi = true, max = 99) => {
    const cur = arr(data[k]);
    if (!multi) return set(k, str(data[k]) === v ? '' : v);
    set(k, cur.includes(v) ? cur.filter(x => x !== v) : cur.length >= max ? [...cur.slice(1), v] : [...cur, v]);
  };

  // background autosave: never blocks moving between steps
  const autosave = (d: BriefData) => { saveBrief(token, d, false).then(r => { if (r.ok) setStatus(st => (st === 'todo' || st === 'call' ? 'draft' : st)); }); };
  const save = (submit = false) => start(async () => {
    setErr('');
    const r = await saveBrief(token, data, submit);
    if (!r.ok) { setErr(r.error || 'Could not save.'); return; }
    if (submit) {
      setStatus('submitted'); setStep(-1);
      confetti({ particleCount: 120, spread: 80, origin: { y: .6 }, colors: ['#5377b6', '#141414', '#e5322d', '#f3f1ec'] });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
  const go = (n: number) => { autosave(data); setStep(n); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const upload = (fd: FormData) => start(async () => {
    setErr('');
    try {
      const r = await briefFiles(token, fd);
      if (!r.ok) { setErr(r.error || 'Upload failed.'); return; }
      setFiles(r.files);
    } catch { setErr('Files are too large. Keep each batch under 4 MB.'); }
    if (fileIn.current) fileIn.current.value = '';
  });
  const call = () => start(async () => {
    const r = await briefCall(token);
    if (r.ok) setStatus('call'); else setErr(r.error || 'Something went wrong.');
  });

  /* ── intro / call / summary ── */
  if (step === -1) {
    if (status === 'submitted') return (
      <div className="space-y-6">
        <Card className="p-6 md:p-8">
          <Eyebrow>Brief received ✓</Eyebrow>
          <h2 className="mb-2 text-[28px] font-medium leading-[1.1] tracking-[-.03em] md:text-[36px]">Thanks, {first}. I have everything I need to start.</h2>
          <p className="text-[15px] text-[#555]">You can change your answers anytime. I&apos;ll see the update.</p>
          <button onClick={() => setStep(0)} className={`${btnGhost} mt-5`}>Edit answers</button>
        </Card>
        <Summary data={data} files={files} />
      </div>
    );
    if (status === 'call') return (
      <Card className="p-6 md:p-10">
        <Eyebrow>Let&apos;s talk</Eyebrow>
        <h2 className="mb-3 text-[28px] font-medium leading-[1.1] tracking-[-.03em] md:text-[40px]">I&apos;ll reach out to discuss it in person.</h2>
        <p className="mb-6 text-[16px] text-[#555]">Expect a call within a day. Keep any references or ideas handy.</p>
        <button onClick={() => setStep(0)} className={btnGhost}>Prefer to fill it in instead?</button>
      </Card>
    );
    return (
      <div>
        <Eyebrow>Project brief</Eyebrow>
        <h2 className="mb-3 text-[32px] font-medium leading-[1.05] tracking-[-.04em] md:text-[48px]">Let&apos;s shape your website<span className="font-light text-[#5377b6]">.</span></h2>
        <p className="mb-8 max-w-[560px] text-[16px] leading-relaxed text-[#555]">A few quick questions, mostly taps. Skip anything you&apos;re unsure about. Your answers save as you go.</p>
        <div className="grid gap-4 md:grid-cols-2">
          <button onClick={() => setStep(0)} className="group border-2 border-[#141414] bg-white p-6 text-left shadow-[6px_6px_0_#5377b6] transition hover:-translate-y-0.5">
            <p className="mb-6 text-[30px]">✍️</p>
            <p className="text-[20px] font-medium tracking-[-.02em]">{status === 'draft' ? 'Continue the brief' : 'Fill it in'}</p>
            <p className="text-[14px] text-[#6b6b6b]">About 3 minutes · {BRIEF.length} short steps</p>
          </button>
          <button onClick={call} disabled={pending} className="border border-[#d9d4c9] bg-white p-6 text-left transition hover:border-[#141414]">
            <p className="mb-6 text-[30px]">☎️</p>
            <p className="text-[20px] font-medium tracking-[-.02em]">Discuss in person</p>
            <p className="text-[14px] text-[#6b6b6b]">I&apos;ll call you and we&apos;ll go through it together</p>
          </button>
        </div>
        {err && <p className="mt-4 text-[14px] text-[#e5322d]">{err}</p>}
      </div>
    );
  }

  /* ── one step ── */
  const S = BRIEF[step], last = step === BRIEF.length - 1;
  return (
    <div className="mx-auto max-w-[720px]">
      <div className="mb-8 flex items-center gap-3">
        <div className="flex flex-1 gap-1">{BRIEF.map((b, i) => <button key={b.id} onClick={() => go(i)} aria-label={b.title} className={`h-1.5 flex-1 transition ${i <= step ? 'bg-[#5377b6]' : 'bg-[#e2ded5]'}`} />)}</div>
        <span className="font-mono text-[11px] text-[#6b6b6b]">{step + 1}/{BRIEF.length}</span>
      </div>
      <h2 className="text-[30px] font-medium leading-[1.08] tracking-[-.035em] md:text-[42px]">{S.title}</h2>
      <p className="mb-8 mt-1 text-[16px] text-[#6b6b6b]">{S.sub}</p>

      <div className="space-y-7">
        {S.qs.map(q => (
          <div key={q.key}>
            <p className={label}>{q.label}</p>
            {q.type === 'text' && (q.long
              ? <textarea rows={4} value={str(data[q.key])} onChange={e => set(q.key, e.target.value)} placeholder={q.placeholder} className={`${input} text-[16px]`} />
              : <input value={str(data[q.key])} onChange={e => set(q.key, e.target.value)} placeholder={q.placeholder} className={`${input} text-[16px]`} />)}

            {q.type === 'chips' && (<>
              <div className="flex flex-wrap gap-2">
                {q.options.map(o => {
                  const on = q.multi ? arr(data[q.key]).includes(o) : str(data[q.key]) === o;
                  return <button key={o} type="button" onClick={() => toggle(q.key, o, !!q.multi)} className={`rounded-full border-[1.5px] px-4 py-2.5 text-[15px] transition ${on ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#d9d4c9] bg-white hover:border-[#141414]'}`}>{on && '✓ '}{o}</button>;
                })}
              </div>
              {q.other && <input value={str(data[q.key + '_other'])} onChange={e => set(q.key + '_other', e.target.value)} placeholder="Something else? Type it here" className={`${input} mt-3`} />}
            </>)}

            {q.type === 'cards' && (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                {q.options.map(o => {
                  const on = arr(data[q.key]).includes(o.v);
                  return (
                    <button key={o.v} type="button" onClick={() => toggle(q.key, o.v, true, q.max)} className={`overflow-hidden text-left transition ${on ? 'ring-[3px] ring-[#5377b6] ring-offset-2' : 'border border-[#d9d4c9] hover:-translate-y-0.5'}`}>
                      <div className={`grid h-24 place-items-center text-[22px] ${o.look}`}>Aa</div>
                      <div className="bg-white p-3"><p className="text-[14px] font-medium">{on && '✓ '}{o.v}</p><p className="text-[12px] text-[#6b6b6b]">{o.hint}</p></div>
                    </button>
                  );
                })}
              </div>
            )}

            {q.type === 'palette' && (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                {PALETTES.map(p => {
                  const on = str(data[q.key]) === p.name;
                  return (
                    <button key={p.name} type="button" onClick={() => toggle(q.key, p.name, false)} className={`bg-white p-2 text-left transition ${on ? 'ring-[3px] ring-[#5377b6] ring-offset-2' : 'border border-[#d9d4c9] hover:-translate-y-0.5'}`}>
                      <div className="flex h-14">{p.c.map(c => <span key={c} className="flex-1" style={{ background: c }} />)}</div>
                      <p className="mt-2 text-[13px] font-medium">{on && '✓ '}{p.name}</p>
                    </button>
                  );
                })}
                <button type="button" onClick={() => toggle(q.key, 'Surprise me', false)} className={`grid min-h-[88px] place-items-center bg-white p-2 text-[14px] transition ${str(data[q.key]) === 'Surprise me' ? 'ring-[3px] ring-[#5377b6] ring-offset-2' : 'border border-dashed border-[#bdb7ab]'}`}>✨ Surprise me</button>
              </div>
            )}

            {q.type === 'files' && (
              <form action={upload}>
                <div className="flex flex-wrap gap-3">
                  {files.map(f => (
                    <div key={f.path} className="relative">
                      {/\.pdf$/i.test(f.path) ? <a href={f.url} target="_blank" rel="noreferrer" className="grid h-24 w-24 place-items-center border border-[#d9d4c9] bg-white font-mono text-[11px] text-[#e5322d]">PDF</a>
                        : /* eslint-disable-next-line @next/next/no-img-element */ <img src={f.url} alt="" className="h-24 w-24 border border-[#d9d4c9] object-cover" />}
                      <button type="button" onClick={() => { const fd = new FormData(); fd.set('remove', f.path); upload(fd); }} className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-[#141414] text-[12px] text-white" aria-label="Remove">×</button>
                    </div>
                  ))}
                  <label className={`grid h-24 w-24 cursor-pointer place-items-center border border-dashed border-[#bdb7ab] bg-white text-center text-[12px] text-[#6b6b6b] hover:border-[#141414] ${pending ? 'opacity-50' : ''}`}>
                    {pending ? 'Uploading…' : <span><span className="block text-[22px]">+</span>Add</span>}
                    <input ref={fileIn} type="file" name="files" multiple accept="image/*,application/pdf" className="hidden" onChange={e => e.target.form?.requestSubmit()} />
                  </label>
                </div>
              </form>
            )}

            {q.type === 'have' && (
              <div className="divide-y divide-[#eeebe4] border border-[#d9d4c9] bg-white">
                {q.things.map(t => {
                  const cur = arr(data[q.key]).find(x => x.startsWith(t + ': '))?.slice(t.length + 2);
                  const pick = (h: string) => set(q.key, [...arr(data[q.key]).filter(x => !x.startsWith(t + ': ')), ...(cur === h ? [] : [`${t}: ${h}`])]);
                  return (
                    <div key={t} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                      <span className="text-[16px] font-medium">{t}</span>
                      <span className="flex gap-2">{HAVE.map(h => <button key={h} type="button" onClick={() => pick(h)} className={`rounded-full border-[1.5px] px-3.5 py-1.5 text-[14px] transition ${cur === h ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#d9d4c9] hover:border-[#141414]'}`}>{h}</button>)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>

      {err && <p className="mt-6 text-[14px] text-[#e5322d]">{err}</p>}
      <div className="mt-10 flex items-center gap-3 border-t border-[#e2ded5] pt-6">
        <button onClick={() => (step === 0 ? (autosave(data), setStep(-1)) : go(step - 1))} className="font-mono text-[11px] uppercase tracking-[.16em] text-[#6b6b6b] hover:text-[#141414]">← Back</button>
        {!last && <button onClick={() => go(step + 1)} className="ml-auto font-mono text-[11px] uppercase tracking-[.16em] text-[#6b6b6b] hover:text-[#141414]">Skip</button>}
        <button onClick={() => (last ? save(true) : go(step + 1))} disabled={last && pending} className={`${btn} ${last ? 'ml-auto' : ''} px-7 py-3`}>{last ? (pending ? 'Sending…' : 'Send brief ✓') : 'Next →'}</button>
      </div>
    </div>
  );
}

/** read-only answers; also used in the studio */
export function Summary({ data, files }: { data: BriefData; files: F[] }) {
  const rows = BRIEF.flatMap(s => s.qs).map(q => {
    if (q.type === 'files') return null;
    let v = data[q.key];
    const other = str(data[q.key + '_other']);
    if (Array.isArray(v)) v = [...v, ...(other ? [other] : [])].join(', ');
    else if (other) v = [v, other].filter(Boolean).join(', ');
    return v ? { k: q.label, v: String(v) } : null;
  }).filter(Boolean) as { k: string; v: string }[];
  return (
    <div className="border border-[#d9d4c9] bg-white">
      {rows.map(r => <div key={r.k} className="grid gap-1 border-b border-[#eeebe4] px-5 py-3 md:grid-cols-[200px_1fr]"><p className={label}>{r.k}</p><p className="whitespace-pre-wrap text-[15px]">{r.v}</p></div>)}
      {files.length > 0 && <div className="px-5 py-4"><p className={label}>References</p><div className="flex flex-wrap gap-2">{files.map(f => <a key={f.path} href={f.url} target="_blank" rel="noreferrer">{/\.pdf$/i.test(f.path) ? <span className="grid h-20 w-20 place-items-center border border-[#d9d4c9] font-mono text-[11px] text-[#e5322d]">PDF</span> : /* eslint-disable-next-line @next/next/no-img-element */ <img src={f.url} alt="" className="h-20 w-20 border border-[#eeebe4] object-cover" />}</a>)}</div></div>}
      {!rows.length && !files.length && <p className="p-5 text-[#999]">No answers yet.</p>}
    </div>
  );
}
