import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export async function authClient() {
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: list => { try { list.forEach(({ name, value, options }) => store.set(name, value, options)); } catch { /* server component */ } },
    },
  });
}

const allowed = (email?: string | null) => {
  const list = (process.env.ADMIN_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  return !!email && list.includes(email.toLowerCase());
};

/** Full admin = allow-listed email + password + authenticator code (aal2). */
export async function adminState() {
  const sb = await authClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user || !allowed(user.email)) return { ok: false as const, stage: 'login' as const };
  const { data } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
  if (data?.currentLevel !== 'aal2') return { ok: false as const, stage: (data?.nextLevel === 'aal2' ? 'verify' : 'enroll') as 'verify' | 'enroll', user };
  return { ok: true as const, user };
}

export async function requireAdmin() {
  const s = await adminState();
  if (!s.ok) redirect('/studio/login');
  return s.user;
}
