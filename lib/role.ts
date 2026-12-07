// Account role from the session token (R3).
// The auth server adds a `user_role` claim to every token it issues
// (supabase/migrations/0005_performance.sql, custom_access_token_hook), so
// the middleware and sign-in can route people without a database query.
// Tokens issued before the hook was enabled have no claim: callers then fall
// back to reading profiles, so nothing breaks while tokens roll over.
export type Role = 'researcher' | 'participant';

export const asRole = (v: unknown): Role | null => (v === 'researcher' || v === 'participant' ? v : null);

export const homeFor = (role: Role | null | undefined) => (role === 'researcher' ? '/researcher/dashboard' : '/participant/browse');

/**
 * Reads `user_role` from an access token the auth server has just returned
 * (sign-in, email link). The token came straight from Supabase over TLS, so
 * its contents can be used for this redirect without re-verifying it here;
 * access control itself is enforced by the middleware (verified) and RLS.
 */
export function roleFromAccessToken(token: string | null | undefined): Role | null {
  try {
    const part = token?.split('.')[1];
    if (!part) return null;
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '='));
    return asRole(JSON.parse(json).user_role);
  } catch {
    return null;
  }
}

/**
 * Where to send someone after login when they arrived from a landing page
 * "Join" button (/login?next=...). Only a participant's own apply page is
 * allowed, matched exactly, so the parameter can't be used to redirect
 * anywhere else (open redirect).
 */
export const joinTarget = (next: unknown): string | null =>
  typeof next === 'string' && /^\/participant\/apply\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(next) ? next : null;
