import { createClient, getAuthUser } from '@/lib/supabase/server';
import { ApplicationsView, TABS } from '@/components/researcher/ApplicationsView';
import type { ResearcherApplication, Study } from '@/lib/types';

// US10: Applications. Fetches the data; the layout lives in ApplicationsView.
export default async function Applications({ searchParams }: { searchParams: Promise<{ tab?: string; study?: string; hl?: string }> }) {
  const sp = await searchParams;
  const tab = TABS.some(([l]) => l === sp.tab) ? sp.tab! : 'All';
  const supabase = await createClient();
  const user = await getAuthUser(supabase);
  // Studies and applications are fetched together; the study filter is
  // applied afterwards, once we know the chosen study is one of theirs.
  // RLS returns only applications for this researcher's own studies (R02, R07).
  const [{ data: studies }, { data: apps }] = await Promise.all([
    supabase.from('studies').select('id, title, participants_needed, status')
      .eq('researcher_id', user!.id).neq('status', 'draft').order('title'),
    supabase.from('applications').select('*').order('created_at', { ascending: false }),
  ]);
  const list = (studies ?? []) as Pick<Study, 'id' | 'title' | 'participants_needed' | 'status'>[];
  const study = list.some((s) => s.id === sp.study) ? sp.study! : 'all';
  const data = study === 'all' ? apps : (apps ?? []).filter((a) => a.study_id === study);
  return <ApplicationsView apps={(data ?? []) as ResearcherApplication[]} studies={list} tab={tab} study={study} hl={sp.hl} />;
}
