'use client';
import { useEffect, useState } from 'react';
import { browserClient } from '@/lib/supabase/browser';
import { Card, Eyebrow, Logo, btn, input, label } from '../ui';

type Stage = 'login' | 'verify' | 'enroll';

export default function Login({ stage: initial }: { stage: Stage }) {
  const sb = browserClient();
  const [stage, setStage] = useState<Stage>(initial);
  const [email, setEmail] = useState(''), [pw, setPw] = useState(''), [code, setCode] = useState('');
  const [qr, setQr] = useState(''), [secret, setSecret] = useState(''), [factor, setFactor] = useState('');
  const [busy, setBusy] = useState(false), [err, setErr] = useState('');

  // after password: find the verified authenticator, or start enrolling one
  async function nextStep() {
    const { data } = await sb.auth.mfa.listFactors();
    const done = data?.totp?.find(f => f.status === 'verified');
    if (done) { setFactor(done.id); setStage('verify'); return; }
    for (const f of data?.all?.filter(f => f.status === 'unverified') || []) await sb.auth.mfa.unenroll({ factorId: f.id });
    const { data: e, error } = await sb.auth.mfa.enroll({ factorType: 'totp', issuer: 'bydattu. studio', friendlyName: `studio-${Date.now()}` });
    if (error) throw error;
    setFactor(e.id); setQr(e.totp.qr_code); setSecret(e.totp.secret); setStage('enroll');
  }

  useEffect(() => { if (initial !== 'login') nextStep().catch(e => setErr(e.message)); /* eslint-disable-next-line */ }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      if (stage === 'login') {
        const { error } = await sb.auth.signInWithPassword({ email, password: pw });
        if (error) throw new Error('Wrong email or password.');
        await nextStep();
      } else {
        const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: factor, code: code.replace(/\s/g, '') });
        if (error) throw new Error('That code didn’t work. Try the newest one.');
        window.location.href = '/studio';
      }
    } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  }

  return (
    <div className="grid min-h-[100svh] place-items-center bg-[#f3f1ec] px-5 py-10">
      <div className="w-full max-w-[400px]">
        <div className="mb-8"><Logo /></div>
        <Card className="p-7 md:p-8">
          <form onSubmit={submit}>
            <Eyebrow>{stage === 'login' ? 'Studio' : stage === 'enroll' ? 'Set up two-step login' : 'Two-step login'}</Eyebrow>
            <h1 className="mb-6 text-[28px] font-medium leading-[1.1] tracking-[-.03em]">
              {stage === 'login' ? 'Sign in.' : stage === 'enroll' ? 'Scan with your authenticator.' : 'Enter your code.'}
            </h1>
            {stage === 'login' ? (<>
              <label className={label}>Email</label>
              <input className={`${input} mb-4`} type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required />
              <label className={label}>Password</label>
              <input className={`${input} mb-6`} type="password" autoComplete="current-password" value={pw} onChange={e => setPw(e.target.value)} required />
            </>) : (<>
              {stage === 'enroll' && qr && (
                <div className="mb-5">
                  <p className="mb-4 text-[14px] leading-relaxed text-[#555]">Open Google Authenticator, Authy or 1Password, add an account and scan this. You only do this once.</p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={qr} alt="Authenticator QR code" className="mx-auto h-48 w-48 border border-[#e2ded5] bg-white p-2" />
                  <p className="mt-3 break-all text-center font-mono text-[11px] text-[#6b6b6b]">{secret}</p>
                </div>
              )}
              <label className={label}>6-digit code</label>
              <input className={`${input} mb-6 text-center font-mono text-[22px] tracking-[.4em]`} inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={code} onChange={e => setCode(e.target.value)} autoFocus required />
            </>)}
            {err && <p className="mb-4 text-[14px] text-[#e5322d]">{err}</p>}
            <button className={`${btn} w-full`} disabled={busy}>{busy ? 'Checking…' : stage === 'login' ? 'Continue' : 'Verify'}</button>
          </form>
        </Card>
      </div>
    </div>
  );
}
