import { notFound } from 'next/navigation';
import QRCode from 'qrcode';
import { loadProject, signAll, money, day, daysLeft, previewHref } from '@/lib/portal';
import { clientText, CLIENT_KINDS } from '@/lib/notify';
import { db } from '@/lib/supabase/admin';
import { Logo } from '@/app/studio/ui';
import { SITE } from '@/content/site';
import PortalApp, { type PortalData } from './PortalApp';

export const metadata = { title: 'Your project', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function Portal({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { token } = await params;
  const { tab } = await searchParams;
  if (!/^[a-f0-9]{48}$/.test(token)) notFound();
  const d = await loadProject({ token });
  if (!d) {
    const { data: x } = await db().from('projects').select('name').eq('token', token).maybeSingle();
    if (!x) notFound();
    return (
      <div className="grid min-h-[100svh] place-items-center bg-[#f3f1ec] px-6 text-center text-[#141414]">
        <div className="max-w-[440px]">
          <div className="mb-8 flex justify-center"><Logo /></div>
          <h1 className="mb-3 text-[30px] font-medium leading-[1.1] tracking-[-.03em]">This project link is closed.</h1>
          <p className="text-[16px] leading-relaxed text-[#555]">The support period for <b>{x.name}</b> has ended. Need changes or help? Write to <a className="text-[#5377b6]" href={`mailto:${SITE.email}`}>{SITE.email}</a> and I&apos;ll reopen it.</p>
        </div>
      </div>
    );
  }
  const { project: p, client: c, urls } = d;
  const { data: acts } = await db().from('activity').select('id,kind,detail,seen').eq('project_id', p.id).eq('actor', 'admin').in('kind', CLIENT_KINDS).order('created_at', { ascending: false }).limit(25);
  const notifs = (acts || []).map(a => ({ a, t: clientText(a) })).filter(x => x.t && !(p.hidden_tabs || []).includes(x.t.tab))
    .map(({ a, t }) => ({ id: a.id, text: t!.text, href: t!.tab, unread: !a.seen, reply: a.kind === 'message' }));
  // closing the project shows the balance with a QR: your uploaded one, or one made from the UPI ID
  const due = Number(p.total_amount) - Number(p.advance_paid);
  let checkout: PortalData['checkout'] = null;
  if (p.status === 'completed' && due > 0) {
    const upi = p.upi_id ? `upi://pay?pa=${encodeURIComponent(p.upi_id)}&pn=${encodeURIComponent(SITE.name)}&am=${due.toFixed(2)}&cu=${p.currency || 'INR'}&tn=${encodeURIComponent(p.name.slice(0, 40))}` : null;
    const qr = p.pay_qr ? (await signAll([p.pay_qr]))[p.pay_qr] || null : null;
    const svg = !qr && upi ? await QRCode.toString(upi, { type: 'svg', margin: 1, color: { dark: '#141414', light: '#ffffff' } }) : null;
    checkout = { due: money(due, p.currency), upiId: p.upi_id, upi, qr, svg, note: p.payment_note, claimed: !!p.pay_claimed_at };
  }
  const files = (paths: string[]) => paths.map(path => ({ path, url: urls[path] })).filter(f => f.url);

  // only what the client should see: no internal timestamps (submitted/notified/seen), no notes
  const data: PortalData = {
    token, projectId: p.id, notifs, checkout, tab: tab || 'overview',
    name: p.name, client: c.name, first: c.name.split(' ')[0],
    supportDays: p.support_days, support: p.status === 'paid' && p.support_until ? { until: day(p.support_until), left: daysLeft(p.support_until), days: p.support_days } : null, email: SITE.email, live: p.live_url, status: p.status,
    hidden: p.hidden_tabs || [], launch: p.launch_date ? day(p.launch_date) : null,
    pay: { total: money(Number(p.total_amount), p.currency), paid: money(Number(p.advance_paid), p.currency), due: money(Number(p.total_amount) - Number(p.advance_paid), p.currency), note: p.status === 'completed' ? p.payment_note : null },
    items: d.items.map(i => ({
      id: i.id, title: i.title, kind: i.kind, status: i.status, description: i.description, preview_url: previewHref(i.preview_url, p.live_url),
      media: (i.media || []).map(m => ({ path: m, url: urls[m] })).filter(m => m.url), due: i.due_date ? day(i.due_date) : null,
      thread: d.comments.filter(x => x.item_id === i.id).map(x => ({ id: x.id, author: x.author, body: x.body, files: files(x.attachments) })),
    })),
    brief: p.brief || {}, briefStatus: p.brief_status, briefFiles: files(Array.isArray(p.brief?.files) ? (p.brief.files as string[]) : []),
    messages: d.messages.map(m => ({ id: m.id, author: m.author, body: m.body, refs: m.refs || [], reply: m.reply_to, date: day(m.created_at), files: files(m.attachments), unread: m.author === 'admin' && !m.seen })),
    requests: d.requests.map(r => ({ id: r.id, title: r.title, description: r.description, due: r.due_date ? day(r.due_date) : null, status: r.status, response: r.response, files: files(r.attachments) })),
    updates: d.updates.map(u => ({ id: u.id, title: u.title, body: u.body, date: day(u.created_at) })),
  };
  return <PortalApp d={data} />;
}
