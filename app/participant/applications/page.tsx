import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { ApplicationsBoard, type ParticipantApp } from '@/components/participant/ApplicationsBoard';

// My Applications (participant). Fetches every application once; the status
// tabs filter in the browser (ApplicationsBoard), like My Studies.
// RLS returns only this participant's applications, and lets them read the
// studies they applied to even after a study closes.
export default async function MyApplications({ searchParams }: { searchParams: Promise<{ submitted?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('applications')
    .select('id, study_id, status, created_at, studies(id, title, department, deadline, status, duration_minutes, format)')
    .order('created_at', { ascending: false });
  const apps = (data ?? []) as unknown as ParticipantApp[];

  return (
    <main className="dot-grid min-h-screen">
      <div className="mx-auto max-w-[1284px] px-4 pb-32 pt-8 md:px-6 md:pt-12">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="rise">
            <span className="sticker rotate-[-2deg] bg-cream">Your applications</span>
            <h1 className="mt-4 text-[clamp(36px,4.6vw,60px)] font-black leading-[1] tracking-[-0.04em]">My <span className="text-brand">Applications</span></h1>
            <p className="mt-3 text-[clamp(17px,1.6vw,20px)] text-ink/80">Track the studies you’ve shown interest in.</p>
          </div>
          <Link href="/participant/browse" className="btn p lg pop rise" style={{ '--d': '80ms' } as React.CSSProperties}>
            <span aria-hidden className="mr-2 text-[26px] leading-none">⌕</span>Find a study
          </Link>
        </div>

        {/* Shown once, straight after Express interest. */}
        {sp.submitted && apps[0] && (
          <div role="status" className="rise mt-8 flex flex-wrap items-start gap-4 rounded-[20px] border-2 border-ink bg-cream p-5 shadow-[4px_4px_0_#272331]">
            <span aria-hidden className="grid h-10 w-10 flex-none place-items-center rounded-full border-2 border-ink bg-btn text-[18px] font-black text-cream">✓</span>
            <p className="min-w-[240px] flex-1 text-[17px] leading-snug">
              <strong className="block text-[19px] font-black">Interest sent{apps[0].studies?.title ? ` for “${apps[0].studies.title}”` : ''}</strong>
              The researcher will review it. Check back here: your status changes as they look at it.
            </p>
          </div>
        )}

        {error ? (
          <p role="alert" className="mt-8 rounded-ctl border-2 border-danger bg-white p-4 text-[17px] font-medium shadow-[4px_4px_0_#C62828]">
            We couldn’t load your applications. Please refresh the page.
          </p>
        ) : (
          <ApplicationsBoard apps={apps} highlight={sp.submitted ? apps[0]?.id : undefined} />
        )}
      </div>
    </main>
  );
}
