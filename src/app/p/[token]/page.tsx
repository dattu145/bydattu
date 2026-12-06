import { notFound } from 'next/navigation';
import { loadProject, money } from '@/lib/portal';
import { Card, Eyebrow, Logo, Pill, ago, label } from '@/app/studio/ui';
import { SITE } from '@/content/site';
import ReviewItem from './ReviewItem';

export const metadata = { title: 'Your project', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function Portal({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[a-f0-9]{48}$/.test(token)) notFound();
  const data = await loadProject({ token });
  if (!data) notFound();
  const { project: p, client: c, items, updates, comments, urls } = data;
  const review = items.filter(i => i.status === 'review');
  const rest = items.filter(i => i.status !== 'review');
  const approved = items.filter(i => i.status === 'approved').length;
  const pct = items.length ? Math.round((approved / items.length) * 100) : 0;
  const due = Number(p.total_amount) - Number(p.advance_paid);
  const first = c.name.split(' ')[0];
  const view = (i: (typeof items)[number]) => ({ ...i, image: i.image_path ? urls[i.image_path] : null, thread: comments.filter(x => x.item_id === i.id).map(x => ({ ...x, files: x.attachments.map(a => urls[a]).filter(Boolean) })) });

  return (
    <div className="min-h-[100svh] bg-[#f3f1ec] text-[#141414]">
      <header className="border-b border-[#e2ded5]">
        <div className="mx-auto flex h-16 max-w-[1000px] items-center justify-between px-5 md:px-8">
          <Logo />
          <span className="font-mono text-[10px] uppercase tracking-[.2em] text-[#6b6b6b]">Project portal</span>
        </div>
      </header>

      <div className="mx-auto max-w-[1000px] px-5 py-10 md:px-8 md:py-16">
        <Eyebrow>Hi {first}</Eyebrow>
        <h1 className="text-[38px] font-medium leading-[1.02] tracking-[-.045em] md:text-[64px]">{p.name}<span className="font-light text-[#5377b6]">.</span></h1>

        <div className="mt-8 grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <div className="mb-2 flex justify-between font-mono text-[11px] uppercase tracking-[.14em] text-[#6b6b6b]"><span>Progress</span><span>{approved}/{items.length} approved · {pct}%</span></div>
            <div className="h-2 bg-[#e6e2da]"><div className="h-full bg-[#5377b6] transition-all" style={{ width: `${pct}%` }} /></div>
          </div>
          {p.live_url && <a href={p.live_url} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center rounded-full bg-[#141414] px-6 py-3 text-[14px] font-medium text-white hover:bg-[#5377b6]">View live site ↗</a>}
        </div>

        {p.status === 'completed' && (
          <Card className="mt-10 p-6 md:p-8">
            <Eyebrow>Project complete</Eyebrow>
            <p className="mb-2 text-[26px] font-medium tracking-[-.03em]">Balance due: {money(due, p.currency)}</p>
            {p.payment_note && <p className="whitespace-pre-wrap text-[15px] text-[#444]">{p.payment_note}</p>}
          </Card>
        )}
        {p.status === 'paid' && <Card className="mt-10 p-6 md:p-8"><Eyebrow>Delivered</Eyebrow><p className="text-[24px] font-medium tracking-[-.03em]">All done and fully paid. Thank you, {first}.</p></Card>}

        {review.length > 0 && (
          <section className="mt-14" id="review">
            <div className="mb-5 flex items-center gap-3">
              <span className="grid h-8 min-w-8 place-items-center rounded-full bg-[#e5322d] px-2 text-[14px] font-medium text-white">{review.length}</span>
              <h2 className="text-[26px] font-medium tracking-[-.03em]">Waiting for your review</h2>
            </div>
            <div className="space-y-6">{review.map(i => <ReviewItem key={i.id} token={token} item={view(i)} highlight />)}</div>
          </section>
        )}

        <section className="mt-14">
          <h2 className="mb-5 text-[26px] font-medium tracking-[-.03em]">All pages & features</h2>
          {!rest.length && !review.length && <p className="border border-dashed border-[#d9d4c9] p-8 text-center text-[#6b6b6b]">The plan will appear here shortly.</p>}
          <div className="space-y-3">{rest.map(i => <ReviewItem key={i.id} token={token} item={view(i)} />)}</div>
        </section>

        <div className="mt-14 grid gap-10 md:grid-cols-[1fr_300px]">
          <section>
            <h2 className="mb-5 text-[26px] font-medium tracking-[-.03em]">Updates</h2>
            {!updates.length ? <p className="text-[#6b6b6b]">No updates yet.</p> : (
              <ol className="border-l border-[#d9d4c9]">
                {updates.map(u => (
                  <li key={u.id} className="relative mb-6 pl-5">
                    <span className="absolute -left-[4px] top-2 h-[7px] w-[7px] rounded-full bg-[#5377b6]" />
                    <p className="text-[17px] font-medium">{u.title}</p>
                    {u.body && <p className="mt-1 whitespace-pre-wrap text-[15px] leading-relaxed text-[#555]">{u.body}</p>}
                    <p className="mt-1 font-mono text-[10px] uppercase tracking-[.12em] text-[#999]">{ago(u.created_at)}</p>
                  </li>
                ))}
              </ol>
            )}
          </section>
          <aside>
            <div className="border border-[#d9d4c9] bg-white p-5">
              <p className={label}>Payment</p>
              <div className="space-y-2 text-[15px]">
                <div className="flex justify-between"><span className="text-[#6b6b6b]">Total</span><span>{money(Number(p.total_amount), p.currency)}</span></div>
                <div className="flex justify-between"><span className="text-[#6b6b6b]">Paid</span><span>{money(Number(p.advance_paid), p.currency)}</span></div>
                <div className="flex justify-between border-t border-[#eeebe4] pt-2 font-medium"><span>Remaining</span><span>{money(due, p.currency)}</span></div>
              </div>
              <div className="mt-4"><Pill s={p.status} /></div>
            </div>
            <div className="mt-4 border border-[#d9d4c9] bg-white p-5 text-[14px] leading-relaxed">
              <p className={label}>Questions?</p>
              <p>Comment on any page above, or reach me at <a className="text-[#5377b6]" href={`mailto:${SITE.email}`}>{SITE.email}</a>.</p>
            </div>
          </aside>
        </div>
        <p className="mt-16 text-center font-mono text-[10px] uppercase tracking-[.2em] text-[#999]">This page is private to your project</p>
      </div>
    </div>
  );
}
