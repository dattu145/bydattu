import 'server-only';
/** Send one transactional mail through Brevo. */
export async function sendMail(to: { email: string; name?: string }, subject: string, html: string, replyTo?: { email: string; name?: string }) {
  const from = process.env.BREVO_SENDER_EMAIL, key = process.env.BREVO_API_KEY;
  if (!from || !key) throw new Error('Brevo not configured');
  const r = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': key, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ sender: { email: from, name: process.env.BREVO_SENDER_NAME || 'bydattu.' }, to: [to], subject, htmlContent: html, ...(replyTo ? { replyTo } : {}) }),
  });
  if (!r.ok) throw new Error(`Brevo ${r.status}: ${await r.text()}`);
}
export const ownerEmail = () => process.env.CONTACT_TO_EMAIL || process.env.BREVO_SENDER_EMAIL!;
export const siteUrl = () => (process.env.SITE_URL || 'https://bydattu.vercel.app').replace(/\/$/, '');
