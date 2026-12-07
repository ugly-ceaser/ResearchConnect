import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { updateStudy } from '@/app/actions/studies';
import { StudyWizard } from '@/components/researcher/StudyWizard';
import { localIsoDate } from '@/lib/format';

// US09: edit a study in the same wizard. A draft can be finished and
// published; a published or closed study is saved in place.
export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: s } = await supabase.from('studies').select('*').eq('id', id).maybeSingle();
  if (!s) notFound();
  const draft = s.status === 'draft';
  const back = draft ? '/researcher/studies?tab=Draft' : `/researcher/study/${id}`;

  return (
    <main className="dot-grid min-h-screen">
      <div className="mx-auto max-w-[1284px] px-4 pb-32 pt-8 md:px-6 md:pt-12">
        <Link href={back} className="text-[17px] font-bold text-brand underline decoration-2 underline-offset-4 hover:text-btn">
          <span aria-hidden>←</span> {draft ? 'Back to My Studies' : 'Back to study'}
        </Link>
        <div className="rise mt-5">
          <span className="sticker rotate-[-2deg] bg-cream">{draft ? 'Draft' : 'Editing'}</span>
          <h1 className="mt-4 text-[clamp(32px,4vw,52px)] font-black leading-[1.05] tracking-[-0.04em]">
            {draft ? <>Finish your <span className="text-brand">draft</span></> : <>Edit <span className="text-brand">study</span></>}
          </h1>
          <p className="mt-3 max-w-[680px] text-[clamp(17px,1.6vw,20px)] text-ink/80 [overflow-wrap:anywhere]">
            {draft ? 'Complete each step, then publish it from the review.' : <>Changes to <strong className="font-bold">“{s.title}”</strong> show to students as soon as you save.</>}
          </p>
        </div>
        <div className="rise mt-8" style={{ '--d': '100ms' } as React.CSSProperties}>
          <StudyWizard
            action={updateStudy.bind(null, id)}
            mode={draft ? 'draft' : 'live'}
            cancelHref={back}
            today={localIsoDate()}
            initial={{
              title: s.title, description: s.description ?? '', department: s.department ?? '', study_type: s.study_type ?? '',
              intended_audience: s.intended_audience ?? '', participants_needed: s.participants_needed?.toString() ?? '',
              format: s.format ?? '', duration_minutes: s.duration_minutes?.toString() ?? '', compensation: s.compensation ?? '',
              deadline: s.deadline ?? '', eligibility: s.eligibility ?? [],
            }}
          />
        </div>
      </div>
    </main>
  );
}
