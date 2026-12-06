import { NextResponse } from 'next/server';
import { clientEmail, ownerEmail, type Lead } from '@/lib/contactEmails';
import { db } from '@/lib/supabase/admin';

/* Contact form → Brevo: one confirmation to the client, one requirement mail to the owner. */

const BREVO = 'https://api.brevo.com/v3/smtp/email';
const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

async function send(payload: object) {
  const r = await fetch(BREVO, {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY!, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!r.ok) throw new Error(`Brevo ${r.status}: ${await r.text()}`);
}

export async function POST(req: Request) {
  const key = process.env.BREVO_API_KEY, from = process.env.BREVO_SENDER_EMAIL;
  if (!key || !from) return NextResponse.json({ ok: false, error: 'Email is not configured.' }, { status: 500 });

  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ ok: false, error: 'Bad request.' }, { status: 400 }); }
  if (clean(b.company, 200)) return NextResponse.json({ ok: true });   // honeypot: bots fill the hidden field

  const lead: Lead = {
    name: clean(b.name, 120), email: clean(b.email, 200), phone: clean(b.phone, 40),
    type: clean(b.type, 60) || 'Project', budget: clean(b.budget, 60) || 'Let’s negotiate', message: clean(b.message, 5000),
  };
  if (!lead.name || !lead.message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email))
    return NextResponse.json({ ok: false, error: 'Please fill in your name, a valid email and a message.' }, { status: 400 });

  // keep every lead in Supabase; a database hiccup must never block the emails
  try {
    const { error } = await db().from('leads').insert({ name: lead.name, email: lead.email, phone: lead.phone || null, type: lead.type, budget: lead.budget, message: lead.message });
    if (error) console.error('[contact] lead save', error.message);
  } catch (e) { console.error('[contact] lead save', e); }

  const sender = { email: from, name: process.env.BREVO_SENDER_NAME || 'bydattu.' };
  const owner = process.env.CONTACT_TO_EMAIL || from;
  const phone = process.env.CONTACT_PHONE || '', linktree = process.env.CONTACT_LINKTREE || 'https://linktr.ee/bydattu';
  try {
    await Promise.all([
      send({ sender, to: [{ email: owner, name: 'bydattu.' }], replyTo: { email: lead.email, name: lead.name },
        subject: `New ${lead.type.toLowerCase()} request from ${lead.name}`, htmlContent: ownerEmail(lead) }),
      send({ sender, to: [{ email: lead.email, name: lead.name }], replyTo: { email: owner, name: 'bydattu.' },
        subject: 'Your request has been received · bydattu.', htmlContent: clientEmail(lead, phone, linktree) }),
    ]);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('[contact]', e);
    return NextResponse.json({ ok: false, error: 'Could not send right now. Please try again in a moment.' }, { status: 502 });
  }
}
