import Link from 'next/link';
import { createStudy } from '@/app/actions/studies';
import { StudyWizard } from '@/components/researcher/StudyWizard';
import { localIsoDate } from '@/lib/format';

// Rendered per request: `today` (the earliest deadline allowed) must be the
// real date, not the date the app was built.
export const dynamic = 'force-dynamic';

// US08: create and publish a study, as a 4-step wizard.
export default function Create() {
  return (
    <main className="dot-grid min-h-screen">
      <div className="mx-auto max-w-[1284px] px-4 pb-32 pt-8 md:px-6 md:pt-12">
        <Link href="/researcher/studies" className="text-[17px] font-bold text-brand underline decoration-2 underline-offset-4 hover:text-btn">
          <span aria-hidden>←</span> Back to My Studies
        </Link>
        <div className="rise mt-5">
          <span className="sticker rotate-[-2deg] bg-cream">New study</span>
          <h1 className="mt-4 text-[clamp(34px,4.4vw,56px)] font-black leading-[1] tracking-[-0.04em]">Create a <span className="text-brand">study</span></h1>
          <p className="mt-3 max-w-[640px] text-[clamp(17px,1.6vw,20px)] text-ink/80">Four short steps. Save a draft at any point and finish it later.</p>
        </div>
        <div className="rise mt-8" style={{ '--d': '100ms' } as React.CSSProperties}>
          <StudyWizard action={createStudy} mode="create" cancelHref="/researcher/studies" today={localIsoDate()} />
        </div>
      </div>
    </main>
  );
}
