import { notFound } from 'next/navigation';
import { db } from '@/lib/supabase/admin';
import { loadHub, loadSpace } from '@/lib/spaces';
import { spaceText } from '@/lib/notify';
import { stamp } from '@/lib/portal';
import { SITE } from '@/content/site';
import { Logo } from '@/app/studio/ui';
import ClientHub from './ClientHub';
import * as A from './actions';

export const metadata = { title: 'Your brands', robots: { index: false, follow: false }, referrer: 'no-referrer' as const };
export const dynamic = 'force-dynamic';

export default async function ClientPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ open?: string }> }) {
  const { token } = await params;
  const { open } = await searchParams;
  if (!/^[a-f0-9]{48}$/.test(token)) notFound();
  const found = await loadSpace({ token });
  if (!found) notFound();
  const { space, client } = found;
  if (!space.token_active) return (
    <div className="grid min-h-[100svh] place-items-center bg-[#f3f1ec] px-6 text-center text-[#141414]"><div className="max-w-[440px]">
      <div className="mb-8 flex justify-center"><Logo /></div>
      <h1 className="mb-3 text-[30px] font-medium leading-[1.1] tracking-[-.03em]">This link is closed.</h1>
      <p className="text-[16px] leading-relaxed text-[#555]">Need access again? Write to <a className="text-[#33558f]" href={`mailto:${SITE.email}`}>{SITE.email}</a>.</p>
    </div></div>
  );
  const [d, { data: acts }] = await Promise.all([
    loadHub(space, client, 'client'),
    db().from('space_activity').select('id,kind,detail,target,seen,created_at').eq('space_id', space.id).eq('actor', 'admin').order('created_at', { ascending: false }).limit(25),
  ]);
  const notifs = (acts || []).map(a => ({ id: a.id, text: spaceText(a, 'Dattu'), sub: stamp(a.created_at), href: a.target?.startsWith('chat') ? 'chat' : a.target || 'overview', unread: !a.seen, reply: a.kind === 'message' }));
  return <ClientHub d={d} token={token} initial={String(open || 'overview')} notifs={notifs} api={{
    send: A.clientSend.bind(null, token), targets: A.clientTargets.bind(null, token), history: A.clientHistory.bind(null, token),
    remove: A.clientRemove.bind(null, token), seen: A.clientSeen.bind(null, token), decide: A.clientDecide.bind(null, token),
  }} />;
}
