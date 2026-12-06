import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/supabase/server';
import { loadProject, money, type Comment, type Item } from '@/lib/portal';
import { siteUrl } from '@/lib/brevo';
import Header from '../../Header';
import { Card, Eyebrow, Pill, ago, btn, btnGhost, input, label } from '../../ui';
import { Submit, CopyLink } from '../../client-bits';
import * as A from '../../actions';

export const metadata = { title: 'Project · Studio', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

const small = 'font-mono text-[11px] uppercase tracking-[.14em] text-[#6b6b6b] hover:text-[#141414]';

function Thread({ item, comments, urls, projectId }: { item: Item; comments: Comment[]; urls: Record<string, string>; projectId: string }) {
  return (
    <div className="mt-4 border-t border-[#eeebe4] pt-4">
      {comments.map(c => (
        <div key={c.id} className={`mb-3 max-w-[90%] ${c.author === 'admin' ? 'ml-auto text-right' : ''}`}>
          <div className={`inline-block px-4 py-2.5 text-left text-[14px] leading-relaxed ${c.author === 'admin' ? 'bg-[#141414] text-white' : 'bg-[#eef2f9]'}`}>
            {c.body && <p className="whitespace-pre-wrap">{c.body}</p>}
            {c.attachments.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{c.attachments.map(a => urls[a] && <a key={a} href={urls[a]} target="_blank" rel="noreferrer">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={urls[a]} alt="" className="h-20 w-20 object-cover" /></a>)}</div>}
          </div>
          <p className="mt-1 font-mono text-[10px] text-[#999]">{c.author === 'admin' ? 'You' : 'Client'} · {ago(c.created_at)}{c.author === 'client' && !c.seen && <span className="text-[#e5322d]"> · new</span>}</p>
        </div>
      ))}
      <form action={A.adminComment} className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="item_id" value={item.id} /><input type="hidden" name="project_id" value={projectId} />
        <textarea name="body" rows={1} placeholder="Reply…" className={`${input} min-w-0 flex-1 resize-y text-[14px]`} />
        <label className="cursor-pointer px-2 py-2.5 text-[18px]" title="Attach images">📎<input type="file" name="files" accept="image/*" multiple className="hidden" /></label>
        <Submit className={btn} pending="Sending…">Send</Submit>
      </form>
    </div>
  );
}

function ItemForm({ projectId, item }: { projectId: string; item?: Item }) {
  return (
    <form action={A.saveItem} className="grid grid-cols-2 gap-3">
      <input type="hidden" name="project_id" value={projectId} />{item && <input type="hidden" name="id" value={item.id} />}
      <div className="col-span-2 md:col-span-1"><label className={label}>Title *</label><input name="title" required defaultValue={item?.title} placeholder="Home page" className={input} /></div>
      <div className="grid grid-cols-2 gap-3 col-span-2 md:col-span-1">
        <div><label className={label}>Type</label><select name="kind" defaultValue={item?.kind || 'page'} className={input}><option value="page">Page</option><option value="feature">Feature</option></select></div>
        <div><label className={label}>Status</label><select name="status" defaultValue={item?.status || 'planned'} className={input}>
          <option value="planned">Planned</option><option value="building">Building</option><option value="review">In review</option><option value="changes">Changes requested</option><option value="approved">Approved</option></select></div>
      </div>
      <div className="col-span-2"><label className={label}>What&apos;s in it</label><textarea name="description" rows={3} defaultValue={item?.description || ''} className={input} /></div>
      <div className="col-span-2 md:col-span-1"><label className={label}>Preview link</label><input name="preview_url" defaultValue={item?.preview_url || ''} placeholder="https://…/about" className={input} /></div>
      <div className="col-span-2 md:col-span-1"><label className={label}>Screenshot</label><input type="file" name="image" accept="image/*" className={`${input} py-2 text-[13px]`} /></div>
      <div className="col-span-2"><Submit className={btn}>{item ? 'Save' : 'Add'}</Submit></div>
    </form>
  );
}

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const data = await loadProject({ id });
  if (!data) notFound();
  const { project: p, client: c, items, updates, comments, urls } = data;
  await A.markSeen(p.id); // badges above were computed from the pre-read state
  const link = `${siteUrl()}/p/${p.token}`;
  const pending = items.filter(i => i.status === 'review' && !i.client_notified_at).length;
  const balance = Number(p.total_amount) - Number(p.advance_paid);
  const approved = items.filter(i => i.status === 'approved').length;

  return (
    <div className="min-h-[100svh] bg-[#f3f1ec] text-[#141414]">
      <Header />
      <div className="mx-auto max-w-[1200px] px-5 py-8 md:px-8 md:py-12">
        <Link href="/studio" className={small}>← All projects</Link>
        <div className="mb-8 mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Eyebrow>{c.name}{c.company ? ` · ${c.company}` : ''}</Eyebrow>
            <h1 className="text-[34px] font-medium leading-[1.05] tracking-[-.04em] md:text-[48px]">{p.name}</h1>
          </div>
          <Pill s={p.status} />
        </div>

        <Card className="mb-10 p-5">
          <p className={label}>Client link {p.token_active ? '' : '(disabled)'}</p>
          <div className={p.token_active ? '' : 'opacity-40'}><CopyLink url={link} phone={c.phone} name={c.name} /></div>
          <div className="mt-3 flex flex-wrap gap-4">
            <form action={A.toggleLink.bind(null, p.id, !p.token_active)}><Submit className={small}>{p.token_active ? 'Disable link' : 'Enable link'}</Submit></form>
            <form action={A.rotateLink.bind(null, p.id)}><Submit className={small} confirm="Make a new link? The old one stops working.">New link</Submit></form>
          </div>
        </Card>

        <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
          {/* pages & features */}
          <section>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[24px] font-medium tracking-[-.03em]">Pages & features <span className="font-mono text-[12px] tracking-normal text-[#6b6b6b]">{approved}/{items.length} approved</span></h2>
              <form action={A.notifyClient.bind(null, p.id)}>
                <Submit className={btn} pending="Emailing…" confirm={`Email ${c.name} about ${pending} item(s) waiting for review?`}>{pending ? `Notify client · ${pending}` : 'Nothing new to notify'}</Submit>
              </form>
            </div>
            <div className="space-y-4">
              {items.map(i => {
                const th = comments.filter(x => x.item_id === i.id);
                const fresh = th.filter(x => x.author === 'client' && !x.seen).length;
                return (
                  <div key={i.id} className="border border-[#d9d4c9] bg-white p-5">
                    <div className="flex gap-4">
                      {i.image_path && urls[i.image_path] && <a href={urls[i.image_path]} target="_blank" rel="noreferrer" className="shrink-0">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={urls[i.image_path]} alt="" className="h-20 w-28 border border-[#eeebe4] object-cover object-top" /></a>}
                      <div className="min-w-0 flex-1">
                        <div className="mb-1 flex flex-wrap items-center gap-2"><Pill s={i.status} /><span className="font-mono text-[10px] uppercase tracking-[.16em] text-[#999]">{i.kind}</span>{fresh > 0 && <span className="font-mono text-[10px] uppercase tracking-[.14em] text-[#e5322d]">● {fresh} new</span>}{i.status === 'review' && (i.client_notified_at ? <span className="font-mono text-[10px] text-[#999]">notified {ago(i.client_notified_at)}</span> : <span className="font-mono text-[10px] text-[#5377b6]">not notified yet</span>)}</div>
                        <p className="text-[18px] font-medium tracking-[-.02em]">{i.title}</p>
                        {i.description && <p className="mt-1 whitespace-pre-wrap text-[14px] text-[#555]">{i.description}</p>}
                        {i.preview_url && <a href={i.preview_url} target="_blank" rel="noreferrer" className="mt-1 inline-block text-[13px] text-[#5377b6]">{i.preview_url.replace(/^https?:\/\//, '')} ↗</a>}
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-4">
                      {!['review', 'approved'].includes(i.status) && <form action={A.submitForReview.bind(null, i.id, p.id)}><Submit className={btnGhost} pending="…">Submit for review</Submit></form>}
                      <details className="group w-full"><summary className={`${small} cursor-pointer list-none`}>Edit</summary><div className="mt-3"><ItemForm projectId={p.id} item={i} /></div></details>
                    </div>
                    <details open={th.length > 0} className="mt-1"><summary className={`${small} cursor-pointer list-none pt-2`}>Conversation ({th.length})</summary><Thread item={i} comments={th} urls={urls} projectId={p.id} /></details>
                    <form action={A.deleteItem.bind(null, i.id, p.id)} className="mt-3 text-right"><Submit className="font-mono text-[10px] uppercase tracking-[.14em] text-[#bbb] hover:text-[#e5322d]" confirm={`Delete “${i.title}” and its conversation?`}>Delete</Submit></form>
                  </div>
                );
              })}
              <details className="border border-dashed border-[#bdb7ab] p-5" open={!items.length}>
                <summary className="cursor-pointer list-none font-medium">+ Add a page or feature</summary>
                <div className="mt-4"><ItemForm projectId={p.id} /></div>
              </details>
            </div>
          </section>

          {/* side */}
          <aside className="space-y-8">
            <Card className="p-5">
              <Eyebrow>Payment</Eyebrow>
              <div className="mb-4 grid grid-cols-3 gap-2 text-center">
                {[['Total', p.total_amount], ['Paid', p.advance_paid], ['Due', balance]].map(([k, v]) => <div key={k as string} className="bg-[#faf9f6] py-3"><p className={label}>{k}</p><p className="text-[17px] font-medium">{money(Number(v), p.currency)}</p></div>)}
              </div>
              <form action={A.updateProject} className="grid grid-cols-2 gap-3">
                <input type="hidden" name="id" value={p.id} />
                <div className="col-span-2"><label className={label}>Project name</label><input name="name" defaultValue={p.name} className={input} /></div>
                <div className="col-span-2"><label className={label}>Live / staging URL</label><input name="live_url" defaultValue={p.live_url || ''} className={input} /></div>
                <div><label className={label}>Total ₹</label><input name="total" defaultValue={Number(p.total_amount) || ''} className={input} /></div>
                <div><label className={label}>Paid ₹</label><input name="advance" defaultValue={Number(p.advance_paid) || ''} className={input} /></div>
                <div className="col-span-2"><label className={label}>How to pay (shown at the end)</label><textarea name="payment_note" rows={2} defaultValue={p.payment_note || ''} placeholder="UPI: yourname@upi" className={input} /></div>
                <Submit className={`${btnGhost} col-span-2`}>Save</Submit>
              </form>
              <div className="mt-5 border-t border-[#eeebe4] pt-5">
                {p.status === 'active' && <form action={A.completeProject.bind(null, p.id)}><Submit className={`${btn} w-full`} pending="Closing…" confirm={`Close the project and email ${c.name} that ${money(balance, p.currency)} is due?`}>Close project & request balance</Submit></form>}
                {p.status === 'completed' && <form action={A.markPaid.bind(null, p.id)}><Submit className={`${btn} w-full`} confirm="Mark the balance as received?">Mark balance received</Submit></form>}
                {p.status !== 'active' && <form action={A.reopenProject.bind(null, p.id)} className="mt-3 text-center"><Submit className={small}>Reopen project</Submit></form>}
              </div>
            </Card>

            <section>
              <h3 className="mb-3 text-[18px] font-medium tracking-[-.02em]">Progress updates</h3>
              <form action={A.addUpdate} className="mb-4 space-y-2">
                <input type="hidden" name="project_id" value={p.id} />
                <input name="title" required placeholder="e.g. Contact form connected" className={input} />
                <textarea name="body" rows={2} placeholder="Details (optional)" className={input} />
                <Submit className={btnGhost} pending="Posting…">Post update</Submit>
              </form>
              <ol className="border-l border-[#d9d4c9]">
                {updates.map(u => (
                  <li key={u.id} className="relative mb-4 pl-4">
                    <span className="absolute -left-[4px] top-2 h-[7px] w-[7px] rounded-full bg-[#5377b6]" />
                    <p className="font-medium">{u.title}</p>{u.body && <p className="whitespace-pre-wrap text-[14px] text-[#555]">{u.body}</p>}
                    <div className="flex gap-3"><span className="font-mono text-[10px] text-[#999]">{ago(u.created_at)}</span>
                      <form action={A.deleteUpdate.bind(null, u.id, p.id)}><Submit className="font-mono text-[10px] text-[#bbb] hover:text-[#e5322d]" confirm="Delete this update?">delete</Submit></form></div>
                  </li>
                ))}
              </ol>
            </section>

            <details className="border border-[#d9d4c9] bg-white p-5">
              <summary className="cursor-pointer list-none font-medium">Client details</summary>
              <form action={A.updateClient} className="mt-4 space-y-3">
                <input type="hidden" name="id" value={c.id} /><input type="hidden" name="project_id" value={p.id} />
                {(['name', 'email', 'phone', 'company'] as const).map(k => <div key={k}><label className={label}>{k}</label><input name={k} defaultValue={c[k] || ''} className={input} /></div>)}
                <div><label className={label}>Private notes</label><textarea name="notes" rows={3} defaultValue={c.notes || ''} className={input} /></div>
                <Submit className={btnGhost}>Save</Submit>
              </form>
            </details>

            <form action={A.deleteProject.bind(null, p.id)} className="text-center"><Submit className="font-mono text-[10px] uppercase tracking-[.14em] text-[#bbb] hover:text-[#e5322d]" confirm="Delete this project, all its pages, comments and images permanently? This cannot be undone.">Delete project permanently</Submit></form>
          </aside>
        </div>
      </div>
    </div>
  );
}
