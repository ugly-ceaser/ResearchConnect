import { notFound, redirect } from 'next/navigation';
import { createClient, getAuthUser } from '@/lib/supabase/server';
import { daysLeft } from '@/lib/studies';
import { localIsoDate } from '@/lib/format';
import { ApplyForm } from './ApplyForm';
import type { Study } from '@/lib/types';

export default async function Apply({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const user = await getAuthUser(supabase); // local token check, no network
  // Independent queries, run together (R4).
  const [{ data }, { data: profile }, { data: existing }] = await Promise.all([
    supabase.from('studies').select('id, title, eligibility, status, deadline, duration_minutes, format, department')
      .eq('id', id).eq('status', 'published').maybeSingle(),
    supabase.from('profiles').select('first_name, last_name, level_of_study, field_of_study').eq('id', user!.id).single(),
    supabase.from('applications').select('id').eq('study_id', id).eq('participant_id', user!.id).maybeSingle(),
  ]);
  if (!data) notFound();
  // Already applied, or past the deadline (the database would refuse it):
  // the study page explains which, instead of a form that can't be sent.
  const d = daysLeft(data.deadline, localIsoDate());
  if (existing || (d !== null && d < 0)) redirect(`/participant/study/${id}`);

  const study = data as Pick<Study, 'id' | 'title' | 'eligibility' | 'deadline' | 'duration_minutes' | 'format' | 'department'>;
  const course = [profile?.field_of_study, profile?.level_of_study].filter(Boolean).join(', ');

  return (
    <ApplyForm
      study={study}
      name={`${profile?.first_name ?? ''} ${profile?.last_name ?? ''}`.trim()}
      email={user!.email ?? ''}
      course={course}
      daysLeft={d}
    />
  );
}
