import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase/server';
import { db } from '@/lib/supabase/admin';
import { must, notSetUp, type Space } from '@/lib/spaces';
import { colorOf } from '@/lib/brands';
import Live from '@/components/ui/Live';
import Header from '../Header';
import { ago, btn } from '../ui';
import NewSpace from './NewSpace';

export const metadata = { title: 'Brands · Studio', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function BrandsPage() {
  await requireAdmin();
  const [spacesQ, clientsQ, brandsQ, unreadQ] = await Promise.all([
    db().from('spaces').select('*,clients(name)').order('created_at', { ascending: false }).returns<(Space & { clients: { name: string } })[]>(),
    db().from('clients').select('id,name,company').order('name').returns<{ id: string; name: string; company: string | null }[]>(),
    db().from('brands').select('id,space_id,name,slot').eq('archived', false).order('created_at').returns<{ id: string; space_id: string; name: string; slot: number }[]>(),
    db().from('space_messages').select('space_id').eq('author', 'client').eq('seen', false).eq('deleted', false).returns<{ space_id: string }[]>(),
  ]);
  const missing = notSetUp(spacesQ.error);
  const spaces = missing ? [] : must(spacesQ), clients = must(clientsQ), brands = missing ? [] : must(brandsQ), unread = missing ? [] : must(unreadQ);
  return (
    <div className="min-h-[100svh] bg-[#f3f1ec] text-[#141414]">
      <Header />
      <div className="mx-auto max-w-[1200px] px-5 py-10 md:px-8 md:py-14">
        <div className="mb-8 flex items-end justify-between gap-4"><div><h1 className="text-[40px] font-medium leading-[1] tracking-[-.04em] md:text-[56px]">Brands</h1><p className="mt-3 max-w-[60ch] text-[16px] leading-relaxed text-[#555]">One link per client, with all their brands, reports and your chat inside.</p></div><Live topic="studio-all" /></div>
        {missing ? (
          <div className="border-2 border-[#141414] bg-white p-6"><h2 className="mb-2 text-[20px] font-medium">One step left: create the tables</h2><p className="max-w-[65ch] text-[15px] leading-relaxed text-[#444]">Open your Supabase project, go to SQL Editor, paste everything from <code className="font-mono text-[14px]">supabase/brand-workspaces.sql</code> and press Run. Then reload this page. It only adds new tables.</p></div>
        ) : (<>
          {spaces.length > 0 && <div className="mb-8 grid gap-4 md:grid-cols-2">{spaces.map(s => {
            const mine = brands.filter(b => b.space_id === s.id), n = unread.filter(u => u.space_id === s.id).length;
            return (
              <Link key={s.id} href={`/studio/brands/${s.id}`} className="block min-w-0 border border-[#d9d4c9] bg-white p-5 transition hover:border-[#141414] hover:shadow-[5px_5px_0_#5377b6]">
                <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate text-[20px] font-medium tracking-[-.02em]">{s.title}</p><p className="truncate text-[14px] text-[#6b6b6b]">{s.clients.name}</p></div>{n > 0 && <span className="shrink-0 rounded-full bg-[#d42a25] px-2.5 py-1 text-[12px] text-white">{n} new</span>}</div>
                <div className="my-4 flex flex-wrap gap-x-4 gap-y-1 text-[14px]">{mine.map(b => <span key={b.id} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: colorOf(b.slot) }} />{b.name}</span>)}{!mine.length && <span className="text-[#6b6b6b]">No brands yet</span>}</div>
                <p className="text-[13px] text-[#6b6b6b]">{!s.token_active ? 'Link is off' : s.client_last_seen ? `Client was here ${ago(s.client_last_seen)}` : 'Link not opened yet'}</p>
              </Link>
            );
          })}</div>}
          <details open={!spaces.length} className="max-w-[640px]"><summary className={`${btn} mb-4 cursor-pointer list-none`}>+ New client page</summary><NewSpace clients={clients} /></details>
        </>)}
      </div>
    </div>
  );
}
