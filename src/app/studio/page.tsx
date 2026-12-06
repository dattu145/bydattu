import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase/server';
import { db } from '@/lib/supabase/admin';
import { money, type Project, type Client, type Item } from '@/lib/portal';
import Header from './Header';
import Live from '@/components/ui/Live';
import ProjectMenu from './ProjectMenu';
import { siteUrl } from '@/lib/brevo';
import { linkOpen, daysLeft } from '@/lib/portal';
import { Card, Eyebrow, Pill, ago, btn, input, label } from './ui';
import { convertLead, setLeadStatus, createClientProject } from './actions';

export const metadata = { title: 'Studio', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

type Lead = { id: string; created_at: string; name: string; email: string; phone: string | null; type: string | null; budget: string | null; message: string | null; status: string; client_id: string | null };

export default async function Studio() {
  await requireAdmin();
  const [{ data: projects }, { data: clients }, { data: items }, { data: leads }, { data: unread }] = await Promise.all([
    db().from('projects').select('*').order('created_at', { ascending: false }).returns<Project[]>(),
    db().from('clients').select('*').returns<Client[]>(),
    db().from('items').select('id,project_id,status').returns<Pick<Item, 'id' | 'project_id' | 'status'>[]>(),
    db().from('leads').select('*').neq('status', 'archived').order('created_at', { ascending: false }).limit(50).returns<Lead[]>(),
    db().from('comments').select('item_id').eq('author', 'client').eq('seen', false),
  ]);
  const [{ data: chat }, { data: reqs }] = await Promise.all([
    db().from('messages').select('project_id').eq('author', 'client').eq('seen', false),
    db().from('requests').select('project_id').eq('status', 'submitted'),
  ]);
  const cById = Object.fromEntries((clients || []).map(c => [c.id, c]));
  const itemProject = Object.fromEntries((items || []).map(i => [i.id, i.project_id]));
  const unreadBy: Record<string, number> = {};
  for (const u of unread || []) { const p = itemProject[u.item_id]; if (p) unreadBy[p] = (unreadBy[p] || 0) + 1; }
  for (const m of chat || []) unreadBy[m.project_id] = (unreadBy[m.project_id] || 0) + 1;
  const gotBy: Record<string, number> = {};
  for (const r of reqs || []) gotBy[r.project_id] = (gotBy[r.project_id] || 0) + 1;
  const stats = (pid: string) => {
    const its = (items || []).filter(i => i.project_id === pid);
    return { total: its.length, approved: its.filter(i => i.status === 'approved').length, review: its.filter(i => i.status === 'review').length, changes: its.filter(i => i.status === 'changes').length };
  };
  const active = (projects || []).filter(p => p.status === 'active');
  // money: Balance due = closed and asked to pay; Outstanding = everything not yet collected, closed or not
  const owe = (p: Project) => Math.max(0, Number(p.total_amount) - Number(p.advance_paid));
  const dueList = (projects || []).filter(p => p.status === 'completed' && owe(p) > 0);
  const outList = (projects || []).filter(p => p.status !== 'paid' && p.status !== 'archived' && owe(p) > 0);
  const sum = (l: Project[]) => l.reduce((a, p) => a + owe(p), 0);
  const newLeads = (leads || []).filter(l => l.status === 'new').length;

  return (
    <div className="min-h-[100svh] bg-[#f3f1ec] text-[#141414]">
      <Header />
      <div className="mx-auto max-w-[1200px] px-5 py-10 md:px-8 md:py-14">
        <div className="flex items-center justify-between"><Eyebrow>Overview</Eyebrow><Live topic="studio-all" /></div>
        <h1 className="mb-8 text-[40px] font-medium leading-[1] tracking-[-.04em] md:text-[56px]">Studio<span className="font-light text-[#5377b6]">.</span></h1>

        <div className="mb-12 grid grid-cols-2 border-l border-t border-[#d9d4c9] sm:grid-cols-3 lg:grid-cols-5">
          {([['Active projects', active.length], ['New leads', newLeads], ['Unread', Object.values(unreadBy).reduce((a, b) => a + b, 0)]] as const).map(([k, v]) => (
            <div key={k} className="border-b border-r border-[#d9d4c9] p-5">
              <p className={label}>{k}</p>
              <p className="text-[28px] font-medium tracking-[-.03em] md:text-[34px]">{v}</p>
            </div>
          ))}
          {([['Outstanding', outList, 'Not collected yet'], ['Balance due', dueList, 'Closed, awaiting payment']] as const).map(([k, list, hint]) => (
            <div key={k} tabIndex={0} className="group relative border-b border-r border-[#d9d4c9] p-5 outline-none focus-within:bg-white hover:bg-white">
              <p className={label}>{k}</p>
              <p className="text-[28px] font-medium tracking-[-.03em] md:text-[34px]">{money(sum(list))}</p>
              <p className="mt-1 font-mono text-[10px] text-[#999]">{list.length ? `${list.length} client${list.length > 1 ? 's' : ''} · ${hint.toLowerCase()}` : hint}</p>
              {list.length > 0 && (
                <div className="invisible absolute right-0 top-full z-30 w-[min(280px,80vw)] border-2 border-[#141414] bg-white py-1 opacity-0 shadow-[5px_5px_0_#5377b6] transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                  {list.map(p => (
                    <Link key={p.id} href={`/studio/project/${p.id}`} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[14px] hover:bg-[#f3f1ec]">
                      <span className="min-w-0"><span className="block truncate font-medium">{cById[p.client_id]?.name}</span><span className="block truncate text-[12px] text-[#6b6b6b]">{p.name}{p.pay_claimed_at ? ' · says paid' : ''}</span></span>
                      <span className="shrink-0">{money(owe(p), p.currency)}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <section className="mb-14">
          <div className="mb-4 flex items-end justify-between gap-4">
            <h2 className="text-[24px] font-medium tracking-[-.03em]">Projects</h2>
            <details className="group relative">
              <summary className={`${btn} cursor-pointer list-none`}>+ New client</summary>
              <div className="absolute right-0 z-10 mt-3 w-[min(92vw,420px)]">
                <Card className="p-5">
                  <form action={createClientProject} className="grid grid-cols-2 gap-3">
                    <div className="col-span-2"><label className={label}>Client name *</label><input name="name" required className={input} /></div>
                    <div><label className={label}>Email</label><input name="email" type="email" className={input} /></div>
                    <div><label className={label}>Phone</label><input name="phone" className={input} /></div>
                    <div className="col-span-2"><label className={label}>Company</label><input name="company" className={input} /></div>
                    <div className="col-span-2"><label className={label}>Project name</label><input name="project" placeholder="e.g. Studio website" className={input} /></div>
                    <div><label className={label}>Total (₹)</label><input name="total" inputMode="numeric" className={input} /></div>
                    <div><label className={label}>Advance paid (₹)</label><input name="advance" inputMode="numeric" className={input} /></div>
                    <div className="col-span-2"><label className={label}>Live / staging URL</label><input name="live_url" className={input} /></div>
                    <button className={`${btn} col-span-2 mt-1`}>Create & open</button>
                  </form>
                </Card>
              </div>
            </details>
          </div>
          {!projects?.length ? <p className="border border-dashed border-[#d9d4c9] p-8 text-center text-[#6b6b6b]">No clients yet. Add one, or convert a lead below.</p> : (
            <div className="grid gap-4 md:grid-cols-2">
              {projects.map(p => {
                const s = stats(p.id), c = cById[p.client_id], pct = s.total ? Math.round((s.approved / s.total) * 100) : 0;
                return (
                  <div key={p.id} className="relative border border-[#d9d4c9] bg-white transition hover:border-[#141414] hover:shadow-[5px_5px_0_#5377b6]">
                  <div className="absolute right-3 top-3 z-10"><ProjectMenu id={p.id} name={p.name} link={`${siteUrl()}/p/${p.token}`} active={p.token_active} live={p.status === 'paid'} open={linkOpen(p)} /></div>
                  <Link href={`/studio/project/${p.id}`} className="group block p-5">
                    <div className="mb-3 flex items-start justify-between gap-3 pr-10">
                      <div className="min-w-0"><p className="truncate text-[19px] font-medium tracking-[-.02em]">{p.name}</p><p className="truncate text-[14px] text-[#6b6b6b]">{c?.name}{c?.company ? ` · ${c.company}` : ''}</p></div>
                      <Pill s={p.status} />
                    </div>
                    <div className="mb-3 h-1.5 bg-[#eeebe4]"><div className="h-full bg-[#5377b6]" style={{ width: `${pct}%` }} /></div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] uppercase tracking-[.12em] text-[#6b6b6b]">
                      <span>{s.approved}/{s.total} approved</span>
                      {s.review > 0 && <span className="text-[#5377b6]">{s.review} in review</span>}
                      {s.changes > 0 && <span className="text-[#e5322d]">{s.changes} changes</span>}
                      {unreadBy[p.id] > 0 && <span className="text-[#e5322d]">● {unreadBy[p.id]} new</span>}
                      {gotBy[p.id] > 0 && <span className="text-[#5377b6]">{gotBy[p.id]} file(s) received</span>}
                      {p.client_last_seen && <span>seen {ago(p.client_last_seen)}</span>}
                      {p.status === 'completed' && <span className="text-[#e5322d]">{p.pay_claimed_at ? 'says paid · verify' : 'awaiting payment'}</span>}
                      {p.status === 'paid' && p.support_until && (linkOpen(p) ? <span className="text-[#2f7d3f]">live · {daysLeft(p.support_until)}d support left</span> : <span className="text-[#e5322d]">support ended</span>)}
                      {!p.token_active && <span className="text-[#e5322d]">link off</span>}
                    </div>
                  </Link>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-4 text-[24px] font-medium tracking-[-.03em]">Leads <span className="font-mono text-[12px] tracking-normal text-[#6b6b6b]">from the contact form</span></h2>
          {!leads?.length ? <p className="border border-dashed border-[#d9d4c9] p-8 text-center text-[#6b6b6b]">No leads yet.</p> : (
            <div className="border-t border-[#d9d4c9]">
              {leads.map(l => (
                <details key={l.id} className="group border-b border-[#d9d4c9]">
                  <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-1 py-4">
                    <Pill s={l.status} />
                    <span className="font-medium">{l.name}</span>
                    <span className="text-[14px] text-[#6b6b6b]">{l.type} · {l.budget}</span>
                    <span className="ml-auto font-mono text-[11px] text-[#6b6b6b]">{ago(l.created_at)}</span>
                  </summary>
                  <div className="grid gap-4 pb-5 md:grid-cols-[1fr_auto]">
                    <div className="text-[15px] leading-relaxed">
                      <p className="mb-2 text-[14px]"><a className="text-[#5377b6]" href={`mailto:${l.email}`}>{l.email}</a>{l.phone && <> · <a className="text-[#5377b6]" href={`tel:${l.phone}`}>{l.phone}</a></>}</p>
                      <p className="whitespace-pre-wrap bg-[#faf9f6] p-4 text-[#333]">{l.message}</p>
                    </div>
                    <div className="flex flex-wrap items-start gap-2 md:flex-col">
                      {l.status !== 'converted' && <form action={convertLead.bind(null, l.id)}><button className={btn}>Make client →</button></form>}
                      {l.status === 'new' && <form action={setLeadStatus.bind(null, l.id, 'contacted')}><button className="px-2 py-2 font-mono text-[11px] uppercase tracking-[.14em] text-[#6b6b6b] hover:text-[#141414]">Mark contacted</button></form>}
                      <form action={setLeadStatus.bind(null, l.id, 'archived')}><button className="px-2 py-2 font-mono text-[11px] uppercase tracking-[.14em] text-[#6b6b6b] hover:text-[#e5322d]">Archive</button></form>
                    </div>
                  </div>
                </details>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
