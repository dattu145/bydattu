import Link from 'next/link';
import { signOut, readAdminNotifs, replyFromNotif } from './actions';
import { Logo } from './ui';
import Bell, { type Notif } from '@/components/ui/Bell';
import { db } from '@/lib/supabase/admin';
import { stamp } from '@/lib/portal';
import { adminText, spaceText, ADMIN_KINDS } from '@/lib/notify';

export default async function Header() {
  const [{ data: acts }, { count }, { data: brandActs }, { count: brandCount }] = await Promise.all([
    db().from('activity').select('id,project_id,kind,detail,seen,created_at').eq('actor', 'client').in('kind', ADMIN_KINDS).order('created_at', { ascending: false }).limit(25),
    db().from('activity').select('id', { count: 'exact', head: true }).eq('actor', 'client').in('kind', ADMIN_KINDS).eq('seen', false),
    // empty until the brand workspace tables exist
    db().from('space_activity').select('id,space_id,kind,detail,target,seen,created_at,spaces(title,clients(name))').eq('actor', 'client').order('created_at', { ascending: false }).limit(25)
      .returns<{ id: string; space_id: string; kind: string; detail: string | null; target: string | null; seen: boolean; created_at: string; spaces: { title: string; clients: { name: string } } }[]>(),
    db().from('space_activity').select('id', { count: 'exact', head: true }).eq('actor', 'client').eq('seen', false),
  ]);
  const pids = [...new Set((acts || []).map(a => a.project_id))];
  const { data: projs } = pids.length ? await db().from('projects').select('id,name,client_id').in('id', pids) : { data: [] as { id: string; name: string; client_id: string }[] };
  const { data: clients } = projs?.length ? await db().from('clients').select('id,name').in('id', projs.map(p => p.client_id)) : { data: [] as { id: string; name: string }[] };
  const projectItems = (acts || []).map(a => {
    const p = projs?.find(x => x.id === a.project_id), c = clients?.find(x => x.id === p?.client_id);
    return { at: a.created_at, id: a.id, text: adminText(a, c?.name.split(' ')[0] || 'Client') || a.kind, sub: `${p?.name || ''} · ${stamp(a.created_at)}`, href: `/studio/project/${a.project_id}${a.kind === 'message' || a.kind === 'mention' ? '?view=chat' : a.kind === 'delivered' ? '#requests' : a.kind === 'brief' || a.kind === 'call' ? '#brief' : ''}`, unread: !a.seen, reply: a.kind === 'message' || a.kind === 'mention' };
  });
  const brandItems = (brandActs || []).map(a => ({
    at: a.created_at, id: a.id, text: spaceText(a, a.spaces.clients.name.split(' ')[0]), sub: `${a.spaces.title} · ${stamp(a.created_at)}`,
    href: `/studio/brands/${a.space_id}?open=${a.target?.startsWith('chat') ? 'chat' : a.target || ''}`, unread: !a.seen, reply: a.kind === 'message',
  }));
  const items: Notif[] = [...projectItems, ...brandItems].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 25).map(({ at: _at, ...n }) => n);
  return (
    <header className="print:hidden sticky top-0 z-20 border-b border-[#e2ded5] bg-[#f3f1ec]/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-5 md:px-8">
        <Link href="/studio" className="flex items-center gap-3"><Logo /><span className="hidden font-mono text-[10px] uppercase tracking-[.22em] text-[#6b6b6b] sm:inline">/ studio</span></Link>
        <nav className="ml-4 mr-auto flex gap-4 text-[14px] sm:ml-8 sm:gap-6"><Link href="/studio" className="hover:text-[#5377b6]">Projects</Link><Link href="/studio/brands" className="hover:text-[#5377b6]">Brands</Link></nav>
        <div className="flex items-center gap-4">
          <Bell items={items} unread={(count || 0) + (brandCount || 0)} onRead={readAdminNotifs} onReply={replyFromNotif} topic="studio-all" />
          <form action={signOut}><button className="font-mono text-[11px] uppercase tracking-[.18em] text-[#6b6b6b] hover:text-[#141414]">Sign out</button></form>
        </div>
      </div>
    </header>
  );
}
