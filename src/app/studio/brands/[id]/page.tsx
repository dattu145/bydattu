import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/supabase/server';
import { siteUrl } from '@/lib/brevo';
import { stamp } from '@/lib/portal';
import { isId, loadHub, loadSpace } from '@/lib/spaces';
import Hub from '@/components/brands/Hub';
import Live from '@/components/ui/Live';
import Header from '../../Header';
import * as A from '../actions';
import SpaceSettings from './SpaceSettings';

export const metadata = { title: 'Brands · Studio', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function SpacePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ open?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const { open = 'overview' } = await searchParams;
  const found = isId(id) ? await loadSpace({ id }) : null;
  if (!found) notFound();
  const { space, client } = found;
  const d = await loadHub(space, client, 'admin');
  return (
    <div className="min-h-[100svh] bg-[#f3f1ec] text-[#141414]">
      <Header />
      <div className="mx-auto max-w-[1200px] px-5 print:hidden pb-4 pt-6 md:px-8">
        <Link href="/studio/brands" className="text-[14px] text-[#555] hover:text-[#141414]">← All clients</Link>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <h1 className="text-[30px] font-medium leading-[1.1] tracking-[-.03em] md:text-[38px]">{space.title}</h1>
          <div className="flex items-center gap-4 text-[13px] text-[#6b6b6b]"><span>{space.client_last_seen ? `Client last here ${stamp(space.client_last_seen)}` : 'Client hasn’t opened the link yet'}</span><Live topic={`p-${space.id}`} /></div>
        </div>
        <SpaceSettings id={space.id} title={space.title} link={`${siteUrl()}/b/${space.token}`} on={space.token_active} client={{ name: client.name, email: client.email || '', phone: client.phone || '' }} />
      </div>
      <Hub d={d} admin initial={String(open)} api={{
        send: A.sendToSpace.bind(null, id), targets: A.chatTargets.bind(null, id), history: A.chatHistory.bind(null, id), remove: A.chatRemove.bind(null, id), seen: A.chatSeen.bind(null, id),
      }} />
    </div>
  );
}
