import { createClient, getAuthUser } from '@/lib/supabase/server';
import { DashboardView } from '@/components/researcher/DashboardView';
import type { ResearcherApplication, Study } from '@/lib/types';

// Researcher dashboard: fetches the data; the layout lives in DashboardView.
export default async function Dashboard() {
  const supabase = await createClient();
  const user = await getAuthUser(supabase);
  // The three queries don't depend on each other, so run them together.
  // RLS returns only applications for this researcher's own studies (R02, R07).
  const [{ data: profile }, { data: ss }, { data: aa }] = await Promise.all([
    supabase.from('profiles').select('first_name').eq('id', user!.id).single(),
    supabase.from('studies').select('*').eq('researcher_id', user!.id).order('created_at', { ascending: false }),
    supabase.from('applications').select('*').order('created_at', { ascending: false }),
  ]);
  return (
    <DashboardView
      firstName={profile?.first_name}
      studies={(ss ?? []) as Study[]}
      apps={(aa ?? []) as ResearcherApplication[]}
      hour={new Date().getHours()}
    />
  );
}
