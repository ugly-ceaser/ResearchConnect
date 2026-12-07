import type { EmailOtpType } from '@supabase/supabase-js';
import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { asRole, homeFor, roleFromAccessToken } from '@/lib/role';

// Handles the links in the emails the app sends itself (lib/mail). The link
// carries a one-time token hash; verifying it confirms the email (sign-up) or
// signs the person in (reset) and sets the session cookies. Unlike the PKCE
// /auth/callback flow, this works on any device or browser.
const TYPES: EmailOtpType[] = ['signup', 'magiclink', 'recovery'];

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const token_hash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;

  if (token_hash && type && TYPES.includes(type)) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.verifyOtp({ type, token_hash });
    if (!error && data.user) {
      if (type === 'recovery') return NextResponse.redirect(`${origin}/reset-password`);
      // Role from the token just issued (R3); query only if the claim is missing.
      const role = roleFromAccessToken(data.session?.access_token)
        ?? asRole((await supabase.from('profiles').select('role').eq('id', data.user.id).single()).data?.role);
      return NextResponse.redirect(`${origin}${homeFor(role)}`);
    }
  }
  // Expired, already used or broken link.
  const to = type === 'recovery' ? '/forgot-password?link=expired' : '/login?link=expired';
  return NextResponse.redirect(`${origin}${to}`);
}
