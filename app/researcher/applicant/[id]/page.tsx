import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { ApplicantView } from '@/components/researcher/ApplicantView';
import type { ApplicationStatus, ResearcherApplication, Study } from '@/lib/types';

type StudyWithApps = Pick<Study, 'id' | 'title' | 'eligibility' | 'participants_needed' | 'status'> & {
  applications: { study_id: string; status: ApplicationStatus }[];
};

// US10: one applicant. RLS returns the application only to the researcher who
// owns its study (R02, R07); anyone else gets a 404.
// One request (R5): the application, its study, and the study's applications
// (for the progress figure) come back together as nested data. RLS applies
// at every level, exactly as with separate queries.
export default async function Applicant({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from('applications')
    .select('*, study:studies(id, title, eligibility, participants_needed, status, applications(study_id, status))')
    .eq('id', id)
    .maybeSingle();
  if (!data) notFound();
  const { study, ...a } = data as ResearcherApplication & { study: StudyWithApps | null };
  const { applications: studyApps = [], ...studyInfo } = study ?? ({} as Partial<StudyWithApps>);
  return <ApplicantView a={a} study={study ? (studyInfo as Omit<StudyWithApps, 'applications'>) : null} studyApps={studyApps} />;
}
