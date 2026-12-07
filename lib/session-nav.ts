import { createClient } from '@/lib/supabase/server';
import { asRole } from '@/lib/role';
import { NAV } from '@/lib/nav';

/**
 * For public pages (landing, privacy): the signed-in person's navigation, or
 * null when nobody is signed in. Includes the role, for role-specific buttons. Lets those pages show Dashboard / My Studies
 * or Browse Studies / My Applications and Sign out instead of Login and
 * Sign up.
 * getClaims() checks the session token locally (cached public key), and the
 * role comes from the token's user_role claim, so this normally costs no
 * network round trip. Older tokens without the claim fall back to one query,
 * as in the middleware.
 */
export async function sessionNav() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const c = data?.claims;
  if (error || !c?.sub) return null;
  const role = asRole(c.user_role)
    ?? asRole((await supabase.from('profiles').select('role').eq('id', c.sub).single()).data?.role)
    ?? 'participant';
  return { role, ...NAV[role] };
}
