import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { asRole, homeFor, joinTarget } from '@/lib/role';

// Refreshes the session and enforces role-based access (US01).
export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list: { name: string; value: string; options: CookieOptions }[]) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  // getClaims() verifies the session token locally with the project's ES256
  // public key (cached), refreshing it first if it has expired, so most
  // clicks no longer wait for a call to the Auth server.
  const { data: claims } = await supabase.auth.getClaims();
  const user = claims?.claims?.sub ? { id: claims.claims.sub } : null;
  // The role is in the verified token (custom_access_token_hook), so routing
  // needs no database query. Older tokens without the claim fall back to one.
  const tokenRole = asRole(claims?.claims?.user_role);
  const path = request.nextUrl.pathname;
  const guarded = path.startsWith('/participant') || path.startsWith('/researcher');
  const authPage = path === '/login' || path === '/register';

  const redirect = (to: string) => {
    const url = request.nextUrl.clone();
    url.pathname = to;
    url.search = '';
    const res = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => res.cookies.set(c));
    return res;
  };

  if (!user) return guarded ? redirect('/login') : response;

  if (guarded || authPage) {
    const role = tokenRole
      ?? asRole((await supabase.from('profiles').select('role').eq('id', user.id).single()).data?.role)
      ?? 'participant';
    const home = homeFor(role);
    if (authPage) {
      // Already signed in and came from a landing page "Join" button.
      const next = role === 'participant' ? joinTarget(request.nextUrl.searchParams.get('next')) : null;
      return redirect(next ?? home);
    }
    if (path.startsWith('/researcher') && role !== 'researcher') return redirect(home);
    if (path.startsWith('/participant') && role !== 'participant') return redirect(home);
  }
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
