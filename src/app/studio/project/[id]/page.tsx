import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/supabase/server';
import MediaManager from './MediaManager';
import FileList from './FileList';
import { loadProject, signDownloads, signAll, money, stamp, day, daysLeft, linkOpen, previewHref, type Comment, type Item, type Activity } from '@/lib/portal';
import Live from '@/components/ui/Live';
import StudioChat from './StudioChat';
import { Summary } from '@/app/p/[token]/BriefWizard';
import { siteUrl } from '@/lib/brevo';
import Header from '../../Header';
import { Att, Card, Eyebrow, Pill, ago, btn, btnGhost, input, label } from '../../ui';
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
            {c.attachments.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{c.attachments.map(a => <Att key={a} path={a} url={urls[a]} />)}</div>}
          </div>
          <p className="mt-1 font-mono text-[10px] text-[#999]">{c.author === 'admin' ? 'You' : 'Client'} · {stamp(c.created_at)}{c.author === 'client' && !c.seen && <span className="text-[#e5322d]"> · new</span>}</p>
        </div>
      ))}
      <form action={A.adminComment} className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="item_id" value={item.id} /><input type="hidden" name="project_id" value={projectId} />
        <textarea name="body" rows={1} placeholder="Reply…" className={`${input} min-w-0 flex-1 resize-y text-[14px]`} />
        <label className="cursor-pointer px-2 py-2.5 text-[18px]" title="Attach images">📎<input type="file" name="files" accept="image/*,application/pdf" multiple className="hidden" /></label>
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
      <div className="col-span-2 md:col-span-1"><label className={label}>Target date</label><input type="date" name="due_date" defaultValue={item?.due_date || ''} className={input} /></div>
      <div className="col-span-2 md:col-span-1"><label className={label}>Preview link</label><input name="preview_url" defaultValue={item?.preview_url || ''} placeholder="/about  (added to the staging URL)" className={input} /></div>
      <div className="col-span-2"><Submit className={btn}>{item ? 'Save' : 'Add'}</Submit></div>
    </form>
  );
}

export default async function ProjectPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ view?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const chatView = (await searchParams).view === 'chat';
  const data = await loadProject({ id }, true);
  if (!data) notFound();
  const { project: p, client: c, items, updates, comments, urls, messages, requests, activity } = data;
  const dl = await signDownloads(requests.flatMap(r => r.attachments));
  const qrUrl = p.pay_qr ? (await signAll([p.pay_qr]))[p.pay_qr] : null;
  const unreadChat = messages.filter(m => m.author === 'client' && !m.seen).length;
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
          <div className="flex flex-col items-end gap-2"><Live topic={`p-${p.id}`} /><Pill s={p.status} />
            <span className="font-mono text-[11px] text-[#6b6b6b]">{p.client_last_seen ? `Client last opened ${stamp(p.client_last_seen)}` : 'Client hasn’t opened the link yet'}</span></div>
        </div>


        <Card className="mb-10 p-5">
          <div className="mb-4 flex flex-wrap items-center gap-2 border-b border-[#eeebe4] pb-4">
            <span className={`${label} !mb-0 mr-1`}>Client sees</span>
            <span className="rounded-full bg-[#141414] px-3 py-1.5 text-[13px] text-white">Overview</span>
            {(['brief', 'pages', 'chat'] as const).map(t => {
              const on = !(p.hidden_tabs || []).includes(t);
              return <form key={t} action={A.toggleTab.bind(null, p.id, t, on)}><Submit pending="…" className={`rounded-full border-[1.5px] px-3 py-1.5 text-[13px] capitalize transition ${on ? 'border-[#141414] bg-[#141414] text-white' : 'border-dashed border-[#bdb7ab] text-[#999] line-through'}`}>{t}</Submit></form>;
            })}
            <span className="text-[12px] text-[#999]">tap to show / hide</span>
          </div>
          <p className={label}>Client link {p.token_active ? '' : '(disabled)'}</p>
          <div className={p.token_active ? '' : 'opacity-40'}><CopyLink url={link} phone={c.phone} name={c.name} /></div>
          <div className="mt-3 flex flex-wrap gap-4">
            <form action={A.toggleLink.bind(null, p.id, !p.token_active)}><Submit className={small}>{p.token_active ? 'Disable link' : 'Enable link'}</Submit></form>
            <form action={A.rotateLink.bind(null, p.id)}><Submit className={small} confirm="Make a new link? The old one stops working.">New link</Submit></form>
          </div>
        </Card>

        <nav className="mb-8 flex gap-1 border-b border-[#d9d4c9]">
          {([['work', 'Project'], ['chat', 'Chat']] as const).map(([v, name]) => (
            <Link key={v} href={`/studio/project/${p.id}${v === 'chat' ? '?view=chat' : ''}`} scroll={false}
              className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-[15px] ${(v === 'chat') === chatView ? 'border-[#141414] font-medium' : 'border-transparent text-[#6b6b6b] hover:text-[#141414]'}`}>
              {name}{v === 'chat' && unreadChat > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#e5322d] px-1 text-[11px] text-white">{unreadChat}</span>}
            </Link>
          ))}
        </nav>

        {chatView ? (
            <div id="chat" className="mx-auto max-w-[820px]">
                            <StudioChat projectId={p.id} client={c.name.split(' ')[0]} options={[
                ...items.map(i => ({ ref: `item:${i.id}`, label: i.title, kind: i.kind === 'feature' ? 'Feature' : 'Page' })),
                ...requests.map(r => ({ ref: `req:${r.id}`, label: r.title, kind: 'Needed' })),
                ...((p.hidden_tabs || []).includes('brief') ? [] : [{ ref: 'brief', label: 'Brief', kind: 'Brief' }]),
              ]} messages={messages.map(m => ({ id: m.id, author: m.author, body: m.body, date: day(m.created_at), reply: m.reply_to,
                refs: (m.refs || []).map(r => r.startsWith('item:') ? { href: `?view=work#item-${r.slice(5)}`, label: items.find(i => i.id === r.slice(5))?.title } : r.startsWith('req:') ? { href: '?view=work#requests', label: requests.find(x => x.id === r.slice(4))?.title } : { href: '?view=work#brief', label: 'Brief' }).filter((x): x is { href: string; label: string } => !!x.label), seen: m.seen, files: m.attachments.map(a => ({ path: a, url: urls[a] })).filter(f => f.url) }))} />
            </div>
        ) : (
        <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
          {/* pages & features */}
          <section>
            {(!(p.hidden_tabs || []).includes('brief') || p.brief_status !== 'todo') && <details id="brief" className="mb-10 scroll-mt-24 border border-[#d9d4c9] bg-white" open={p.brief_status === 'submitted' || p.brief_status === 'call'}>
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 p-5">
                <span className="text-[20px] font-medium tracking-[-.02em]">Brief</span>
                <span className={`rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-[.14em] ${p.brief_status === 'submitted' ? 'bg-[#141414] text-white' : p.brief_status === 'call' ? 'bg-[#e5322d] text-white' : 'bg-[#e9e6df] text-[#555]'}`}>
                  {{ todo: 'Not started', draft: 'In progress', submitted: 'Received', call: 'Wants a call' }[p.brief_status]}</span>
                {p.brief_at && <span className="font-mono text-[10px] text-[#999]">{stamp(p.brief_at)}</span>}
                {p.brief_status === 'call' && c.phone && <a href={`tel:${c.phone}`} className="ml-auto text-[14px] text-[#5377b6]">Call {c.phone}</a>}
              </summary>
              <div className="border-t border-[#eeebe4]">
                <Summary data={p.brief || {}} files={(Array.isArray(p.brief?.files) ? (p.brief.files as string[]) : []).map(f => ({ path: f, url: urls[f] })).filter(f => f.url)} />
              </div>
            </details>}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[24px] font-medium tracking-[-.03em]">Pages & features <span className="font-mono text-[12px] tracking-normal text-[#6b6b6b]">{approved}/{items.length} approved</span></h2>
              {pending ? <form action={A.notifyClient.bind(null, p.id)}>
                <Submit className={btn} pending="Emailing…" confirm={`Email ${c.name} about ${pending} item(s) waiting for review?`}>Notify client · {pending}</Submit>
              </form> : <span className="font-mono text-[11px] uppercase tracking-[.14em] text-[#999]">Nothing new to notify</span>}
            </div>
            <div className="space-y-4">
              {items.map(i => {
                const th = comments.filter(x => x.item_id === i.id);
                const fresh = th.filter(x => x.author === 'client' && !x.seen).length;
                return (
                  <div key={i.id} id={`item-${i.id}`} className="scroll-mt-24 border border-[#d9d4c9] bg-white p-5 target:ring-[3px] target:ring-[#5377b6]">
                    <div className="flex gap-4">
                      
                      <div className="min-w-0 flex-1">
                        <div className="mb-1 flex flex-wrap items-center gap-2"><Pill s={i.status} /><span className="font-mono text-[10px] uppercase tracking-[.16em] text-[#999]">{i.kind}</span>{fresh > 0 && <span className="font-mono text-[10px] uppercase tracking-[.14em] text-[#e5322d]">● {fresh} new</span>}{i.status === 'review' && (i.client_notified_at ? <span className="font-mono text-[10px] text-[#999]">emailed {stamp(i.client_notified_at)}</span> : <span className="font-mono text-[10px] text-[#5377b6]">not emailed yet</span>)}
                          {i.status === 'approved' && i.decided_at && <span className="font-mono text-[10px] text-[#2f7d3f]">✓ approved {stamp(i.decided_at)}</span>}
                          {i.status === 'changes' && i.decided_at && <span className="font-mono text-[10px] text-[#e5322d]">changes asked {stamp(i.decided_at)}</span>}
                          {i.due_date && i.status !== 'approved' && <span className="font-mono text-[10px] text-[#999]">target {i.due_date}</span>}</div>
                        <p className="text-[18px] font-medium tracking-[-.02em]">{i.title}</p>
                        {i.description && <p className="mt-1 whitespace-pre-wrap text-[14px] text-[#555]">{i.description}</p>}
                        {previewHref(i.preview_url, p.live_url) ? <a href={previewHref(i.preview_url, p.live_url)!} target="_blank" rel="noreferrer" className="mt-1 inline-block text-[13px] text-[#5377b6]">Preview {i.preview_url} ↗</a> : i.preview_url && <span className="mt-1 inline-block text-[13px] text-[#e5322d]">{i.preview_url}: add a live / staging URL first</span>}
                        <MediaManager itemId={i.id} projectId={p.id} media={(i.media || []).map(m => ({ path: m, url: urls[m] })).filter(m => m.url)} />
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
            {p.status === 'paid' && p.support_until && <Card className="p-5">
              <Eyebrow>Support</Eyebrow>
              {linkOpen(p)
                ? <p className="text-[15px]">Support until <b>{day(p.support_until)}</b> <span className="text-[#5377b6]">· {daysLeft(p.support_until)} days left</span></p>
                : <p className="text-[15px] text-[#e5322d]">Support ended {day(p.support_until)} · link closed</p>}
              <form action={A.extendSupportForm} className="mt-3 flex gap-2">
                <input type="hidden" name="id" value={p.id} />
                <input name="days" inputMode="numeric" defaultValue={15} className={`${input} !w-16 shrink-0 text-center`} aria-label="Days" />
                <Submit className={`${btnGhost} flex-1 whitespace-nowrap`} pending="…">{linkOpen(p) ? 'Extend by days' : 'Reopen for days'}</Submit>
              </form>
              {linkOpen(p) && <form action={A.endSupport.bind(null, p.id)} className="mt-2"><Submit className={small} confirm="End support now? The client link closes immediately.">End support now</Submit></form>}
            </Card>}

            <Card className="p-5">
              <Eyebrow>Payment</Eyebrow>
              <div className="mb-4 grid grid-cols-3 gap-2 text-center">
                {[['Total', p.total_amount], ['Paid', p.advance_paid], ['Due', balance]].map(([k, v]) => <div key={k as string} className="bg-[#faf9f6] py-3"><p className={label}>{k}</p><p className="break-all px-1 text-[13px] font-medium sm:text-[17px]">{money(Number(v), p.currency)}</p></div>)}
              </div>
              <form action={A.updateProject} className="grid grid-cols-2 gap-3">
                <input type="hidden" name="id" value={p.id} />
                <div className="col-span-2"><label className={label}>Project name</label><input name="name" defaultValue={p.name} className={input} /></div>
                <div className="col-span-2"><label className={label}>Live / staging URL</label><input name="live_url" defaultValue={p.live_url || ''} className={input} /></div>
                <div><label className={label}>Total ₹</label><input name="total" defaultValue={Number(p.total_amount) || ''} className={input} /></div>
                <div><label className={label}>Paid ₹</label><input name="advance" defaultValue={Number(p.advance_paid) || ''} className={input} /></div>
                <div><label className={label}>Target launch</label><input type="date" name="launch_date" defaultValue={p.launch_date || ''} className={input} /></div>
                <div><label className={label}>Support days</label><input name="support_days" inputMode="numeric" defaultValue={p.support_days} className={input} /></div>
                <div className="col-span-2"><label className={label}>UPI ID (QR made automatically)</label><input name="upi_id" defaultValue={p.upi_id || ''} placeholder="yourname@okhdfcbank" className={input} /></div>
                <div className="col-span-2">
                  <label className={label}>Or upload your own QR (optional)</label>
                  {qrUrl && <div className="mb-2 flex items-center gap-3"><img src={qrUrl} alt="Payment QR" className="h-20 w-20 border border-[#d9d4c9] object-contain" /><label className="flex items-center gap-1.5 text-[13px] text-[#6b6b6b]"><input type="checkbox" name="remove_qr" value="1" /> Remove, use the UPI QR</label></div>}
                  <input type="file" name="pay_qr" accept="image/*" className="block w-full min-w-0 text-[13px] file:mr-3 file:rounded-full file:border file:border-[#141414] file:bg-transparent file:px-3 file:py-1.5" />
                </div>
                <div className="col-span-2"><label className={label}>Payment note (optional, shown at the end)</label><textarea name="payment_note" rows={2} defaultValue={p.payment_note || ''} placeholder="Bank transfer details, or anything else" className={input} /></div>
                <Submit className={`${btnGhost} col-span-2`}>Save</Submit>
              </form>
              <div className="mt-5 border-t border-[#eeebe4] pt-5">
                {p.status === 'active' && <form action={A.completeProject.bind(null, p.id)}><Submit className={`${btn} w-full`} pending="Closing…" confirm={`Close the project and email ${c.name} that ${money(balance, p.currency)} is due?${p.live_at ? '' : ` This also starts the ${p.support_days}-day support period.`}`}>Close project & request balance</Submit></form>}
                {p.status === 'completed' && p.pay_claimed_at && <p className="mb-3 border border-[#5377b6] bg-[#eef2f9] p-3 text-[14px]">{c.name} says the balance is paid ({ago(p.pay_claimed_at)}). Check your account, then confirm below. Support ({p.support_days} days) starts when you do.</p>}
                {p.status === 'completed' && <form action={A.markPaid.bind(null, p.id)}><Submit className={`${btn} w-full`} confirm={`Payment verified? This starts ${p.support_days} days of support and emails ${c.name}.`}>Payment verified · start support</Submit></form>}
                {p.status !== 'active' && <form action={A.reopenProject.bind(null, p.id)} className="mt-3 text-center"><Submit className={small}>Reopen project</Submit></form>}
              </div>
            </Card>

            <section>
              <h3 id="requests" className="mb-3 scroll-mt-24 text-[18px] font-medium tracking-[-.02em]">Needed from client <span className="font-mono text-[11px] font-normal text-[#6b6b6b]">{requests.filter(r => r.status === 'open').length} open</span></h3>
              <div className="mb-3 space-y-2">
                {requests.map(r => (
                  <div key={r.id} className={`border bg-white p-3 ${r.status === 'submitted' ? 'border-[#5377b6]' : 'border-[#d9d4c9]'}`}>
                    <div className="flex items-start justify-between gap-2">
                      <p className={`font-medium ${r.status === 'done' ? 'text-[#999] line-through' : ''}`}>{r.title}</p>
                      <span className={`shrink-0 font-mono text-[10px] uppercase ${r.status === 'open' ? 'text-[#e5322d]' : r.status === 'submitted' ? 'text-[#5377b6]' : 'text-[#999]'}`}>{r.status === 'submitted' ? 'received' : r.status}</span>
                    </div>
                    {r.submitted_at && <p className="font-mono text-[10px] text-[#999]">sent {stamp(r.submitted_at)}</p>}
                    {r.response && <p className="mt-1 whitespace-pre-wrap text-[13px] text-[#444]">{r.response}</p>}
                    <FileList files={r.attachments.filter(a => urls[a] && dl[a]).map(a => ({ path: a, view: urls[a], dl: dl[a] }))} />
                    <div className="mt-2 flex gap-3">
                      {r.status !== 'done' && <form action={A.setRequestStatus.bind(null, r.id, p.id, 'done')}><Submit className={small}>Mark done</Submit></form>}
                      {r.status === 'done' && <form action={A.setRequestStatus.bind(null, r.id, p.id, 'open')}><Submit className={small}>Reopen</Submit></form>}
                      <form action={A.deleteRequest.bind(null, r.id, p.id)}><Submit className="font-mono text-[10px] text-[#bbb] hover:text-[#e5322d]" confirm="Delete this request?">delete</Submit></form>
                    </div>
                  </div>
                ))}
              </div>
              <details className="border border-dashed border-[#bdb7ab] p-3">
                <summary className="cursor-pointer list-none text-[14px] font-medium">+ Ask the client for something</summary>
                <form action={A.addRequest} className="mt-3 space-y-2">
                  <input type="hidden" name="project_id" value={p.id} />
                  <input name="title" required placeholder="e.g. Logo files (SVG or PNG)" className={input} />
                  <textarea name="description" rows={2} placeholder="Details" className={input} />
                  <input type="date" name="due_date" className={input} />
                  <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" name="email" value="1" defaultChecked /> Email the client now</label>
                  <Submit className={btnGhost} pending="Adding…">Add request</Submit>
                </form>
              </details>
            </section>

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

            <ActivityLog activity={activity} />

            <form action={A.deleteProject.bind(null, p.id)} className="text-center"><Submit className="font-mono text-[10px] uppercase tracking-[.14em] text-[#bbb] hover:text-[#e5322d]" confirm="Delete this project, all its pages, comments and images permanently? This cannot be undone.">Delete project permanently</Submit></form>
          </aside>
        </div>
        )}
      </div>
    </div>
  );
}

const KIND: Record<string, string> = {
  opened: 'opened the portal', mention: 'mentioned', live: 'Site live · support started:', extended: 'Support extended', ended: 'Support ended', brief: 'sent the project brief', call: 'wants to discuss the brief in person', approved: 'approved', changes: 'asked for changes on', commented: 'commented on', delivered: 'sent', submitted: 'You submitted for review:',
  notified: 'You emailed', requested: 'You asked for', completed: 'You closed the project ·', paid: 'Balance received', phase: 'Phase →',
};
function ActivityLog({ activity }: { activity: Activity[] }) {
  return (
    <details className="border border-[#d9d4c9] bg-white p-5" open>
      <summary className="cursor-pointer list-none font-medium">Activity</summary>
      {!activity.length ? <p className="mt-3 text-[14px] text-[#999]">Nothing yet.</p> : (
        <ul className="mt-3 max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
          {activity.map(a => (
            <li key={a.id} className="text-[13px] leading-snug">
              <span className={a.actor === 'client' ? 'font-medium text-[#5377b6]' : 'text-[#444]'}>{a.actor === 'client' ? 'Client ' : ''}{KIND[a.kind] || a.kind}</span>
              {a.detail && <span className="text-[#444]"> {a.kind === 'opened' ? '' : `“${a.detail}”`}</span>}
              <span className="block font-mono text-[10px] text-[#999]">{stamp(a.created_at)}</span>
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
