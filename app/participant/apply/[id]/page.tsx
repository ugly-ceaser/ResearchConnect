import { notFound } from 'next/navigation';
import { createClient, getAuthUser } from '@/lib/supabase/server';
import { ApplyForm } from './ApplyForm';
import type { Study } from '@/lib/types';

export default async function Apply({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const user = await getAuthUser(supabase); // local token check, no network
  // The study and the applicant's profile are independent: run them together (R4).
  const [{ data }, { data: profile }] = await Promise.all([
    supabase.from('studies').select('id, title, eligibility, status').eq('id', id).eq('status', 'published').maybeSingle(),
    supabase.from('profiles').select('first_name, last_name, level_of_study, field_of_study').eq('id', user!.id).single(),
  ]);
  if (!data) notFound();
  const study = data as Pick<Study, 'id' | 'title' | 'eligibility'>;
  const course = [profile?.field_of_study, profile?.level_of_study].filter(Boolean).join(', ');

  return (
    <ApplyForm
      studyId={study.id}
      title={study.title}
      eligibility={study.eligibility}
      name={`${profile?.first_name ?? ''} ${profile?.last_name ?? ''}`.trim()}
      email={user!.email ?? ''}
      course={course}
    />
  );
}
