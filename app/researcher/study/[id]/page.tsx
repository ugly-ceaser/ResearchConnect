import { notFound } from 'next/navigation';
import { createClient, getAuthUser } from '@/lib/supabase/server';
import { StudyDetailView } from '@/components/researcher/StudyDetailView';
import { localIsoDate } from '@/lib/format';
import type { ApplicationStatus, Study } from '@/lib/types';

// Study details: fetches the data; the layout lives in StudyDetailView.
export default async function ResearcherStudy({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const user = await getAuthUser(supabase);
  // Both only need the id from the URL, so run them together (R4).
  const [{ data }, { data: apps }] = await Promise.all([
    supabase.from('studies').select('*').eq('id', id).eq('researcher_id', user!.id).maybeSingle(),
    supabase.from('applications').select('study_id, status').eq('study_id', id),
  ]);
  if (!data) notFound();
  return <StudyDetailView study={data as Study} apps={(apps ?? []) as { study_id: string; status: ApplicationStatus }[]} today={localIsoDate()} />;
}
