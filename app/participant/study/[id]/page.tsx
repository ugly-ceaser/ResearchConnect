import { notFound } from 'next/navigation';
import { createClient, getAuthUser } from '@/lib/supabase/server';
import { StudyView } from '@/components/participant/StudyView';
import { localIsoDate } from '@/lib/format';
import type { ApplicationStatus, Study } from '@/lib/types';

// US06: what the study is, who can take part, how long, what is expected.
// Fetches the data; the layout lives in StudyView.
export default async function StudyDetails({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const user = await getAuthUser(supabase); // local token check, no network
  // Independent queries, run together (R4).
  const [{ data }, { data: existing }, { data: profile }] = await Promise.all([
    supabase.from('studies').select('*').eq('id', id).eq('status', 'published').maybeSingle(),
    supabase.from('applications').select('status').eq('study_id', id).eq('participant_id', user!.id).maybeSingle(),
    supabase.from('profiles').select('field_of_study').eq('id', user!.id).single(),
  ]);
  if (!data) notFound();

  return (
    <StudyView
      study={data as Study}
      status={(existing?.status as ApplicationStatus | undefined) ?? null}
      yours={!!profile?.field_of_study && profile.field_of_study === data.department}
      today={localIsoDate()}
    />
  );
}
