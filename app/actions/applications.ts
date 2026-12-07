'use server';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { FormState } from '@/lib/validation';

// US07: express interest. Interest is stored separately from study consent,
// and only the details the applicant agreed to share are copied across.
export async function expressInterest(studyId: string, _: FormState, fd: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: study } = await supabase
    .from('studies').select('id, eligibility, status, deadline').eq('id', studyId).single();
  if (!study || study.status !== 'published')
    return { message: 'This study is no longer open for applications.' };

  const errors: Record<string, string> = {};
  const ticked = fd.getAll('elig').length;
  if (ticked !== study.eligibility.length)
    errors.elig = 'Tick every statement that applies to you to continue.';
  if (fd.get('consent') !== 'on') errors.consent = 'Please confirm you understand before submitting.';
  const course = String(fd.get('course') ?? '').trim();
  if (!course) errors.course = 'Enter your course and year, for example Psychology, Year 2.';
  if (Object.keys(errors).length) return { errors, values: { course, note: String(fd.get('note') ?? '') } };

  const { data: profile } = await supabase.from('profiles').select('first_name, last_name').eq('id', user.id).single();
  const { error } = await supabase.from('applications').insert({
    study_id: studyId,
    participant_id: user.id,
    applicant_name: `${profile?.first_name ?? ''} ${profile?.last_name ?? ''}`.trim(),
    applicant_email: user.email,
    applicant_course: course,
    note: String(fd.get('note') ?? '').trim() || null,
    eligibility_confirmed: true,
    data_sharing_consent: true,
  });
  if (error) {
    if (error.code === '23505') return { message: 'You have already shown interest in this study.' };
    return { message: 'We could not submit your interest. Please try again.', values: { course } };
  }
  redirect('/participant/applications?submitted=1');
}
