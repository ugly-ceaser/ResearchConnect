import { createClient, getAuthUser } from '@/lib/supabase/server';
import { BrowseView } from '@/components/participant/BrowseView';
import { localIsoDate } from '@/lib/format';
import type { ApplicationStatus, Study } from '@/lib/types';

// US04 and US05: browse, search and filter by subject, type, format and time.
// The participant's home page. Every open study is fetched once; search and
// filters run in the browser (BrowseView), so they respond instantly.
export default async function Browse() {
  const supabase = await createClient();
  const user = await getAuthUser(supabase);
  // Independent queries, run together (R4). RLS returns only this
  // participant's own applications.
  const [{ data, error }, { data: profile }, { data: apps }] = await Promise.all([
    supabase.from('studies').select('*').eq('status', 'published').order('deadline', { ascending: true }),
    supabase.from('profiles').select('first_name, field_of_study').eq('id', user!.id).single(),
    supabase.from('applications').select('study_id, status'),
  ]);
  const applied = Object.fromEntries(((apps ?? []) as { study_id: string; status: ApplicationStatus }[]).map((a) => [a.study_id, a.status]));

  return (
    <BrowseView
      studies={(data ?? []) as Study[]}
      failed={Boolean(error)}
      applied={applied}
      firstName={profile?.first_name ?? ''}
      subject={profile?.field_of_study ?? ''}
      today={localIsoDate()}
      hour={new Date().getHours()}
    />
  );
}
