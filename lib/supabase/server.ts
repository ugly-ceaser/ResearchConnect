import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function createClient() {
  const store = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll: (list: { name: string; value: string; options: CookieOptions }[]) => {
          try {
            list.forEach(({ name, value, options }) => store.set(name, value, options));
          } catch {
            // Called from a Server Component: the middleware refreshes the session instead.
          }
        },
      },
    },
  );
}

/**
 * The signed-in user for a page render, without a call to the Auth server.
 * getClaims() checks the session token's signature locally against the
 * project's public ES256 key (fetched once and cached), so each page saves a
 * network round trip. RLS still checks the same token on every query.
 * Server actions that change data keep using auth.getUser(), which also
 * confirms with the Auth server that the session has not been revoked.
 */
export async function getAuthUser(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data, error } = await supabase.auth.getClaims();
  const c = data?.claims;
  if (error || !c?.sub) return null;
  return { id: c.sub, email: typeof c.email === 'string' ? c.email : undefined };
}
