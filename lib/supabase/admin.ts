import 'server-only';
import { createClient } from '@supabase/supabase-js';

// Service-role client for the auth admin API. It bypasses RLS, so it is only
// used to create accounts and email links (app/actions/auth.ts), never to
// read or write app data. 'server-only' stops it being bundled for the browser.
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set (see .env.example).');
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
