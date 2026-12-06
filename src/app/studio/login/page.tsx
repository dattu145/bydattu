import { redirect } from 'next/navigation';
import { adminState } from '@/lib/supabase/server';
import Login from './Login';

export const metadata = { title: 'Studio', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function Page() {
  const s = await adminState();
  if (s.ok) redirect('/studio');
  return <Login stage={s.stage} />;
}
