import Link from 'next/link';
import { createClient, getAuthUser } from '@/lib/supabase/server';
import { StudiesBoard } from '@/components/researcher/StudiesBoard';
import { progressFor } from '@/lib/progress';
import { deadlineStatus, missingToPublish } from '@/lib/studies';
import { localIsoDate } from '@/lib/format';
import type { ApplicationStatus, Study } from '@/lib/types';

// US09: My Studies. Log 2: each listing is a card with a written status, clear
// Edit and Close, and tabs for All / Published / Draft / Closed.
// Every study is prepared here once; the tabs filter them in the browser
// (StudiesBoard), so switching tabs doesn't wait for the server.
export default async function Studies({ searchParams }: { searchParams: Promise<{ hl?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const user = await getAuthUser(supabase);
  // Independent queries, run together (R4).
  // RLS returns only applications for this researcher's studies.
  const [{ data: all }, { data: apps }] = await Promise.all([
    supabase.from('studies').select('*').eq('researcher_id', user!.id).order('created_at', { ascending: false }),
    supabase.from('applications').select('study_id, status'),
  ]);
  const studies = (all ?? []) as Study[];
  const appList = (apps ?? []) as { study_id: string; status: ApplicationStatus }[];
  const today = localIsoDate();
  const cards = studies.map((s) => ({
    study: s,
    progress: progressFor(s, appList),
    deadline: deadlineStatus(s, today),
    missing: s.status === 'draft' ? missingToPublish(s) : [],
    highlight: sp.hl === s.id,
  }));

  return (
    <main className="dot-grid min-h-screen">
      <div className="mx-auto max-w-[1284px] px-4 pb-32 pt-8 md:px-6 md:pt-12">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="rise">
            <span className="sticker rotate-[-2deg] bg-cream">Your studies</span>
            <h1 className="mt-4 text-[clamp(36px,4.6vw,60px)] font-black leading-[1] tracking-[-0.04em]">My <span className="text-brand">Studies</span></h1>
            <p className="mt-3 text-[clamp(17px,1.6vw,20px)] text-ink/80">Open a quick look, edit, publish or close your studies.</p>
          </div>
          <Link href="/researcher/create" className="btn p lg pop rise" style={{ '--d': '80ms' } as React.CSSProperties}>
            <span aria-hidden className="mr-2 text-[28px] leading-none">+</span>Create Study
          </Link>
        </div>

        <StudiesBoard cards={cards} />
      </div>
    </main>
  );
}
