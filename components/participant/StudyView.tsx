import Link from 'next/link';
import { fmtDate } from '@/lib/format';
import { daysLeft, deadlineStatus } from '@/lib/studies';
import { FORMAT_LABEL, PARTICIPANT_STATUS, STATUS_CLASS, type ApplicationStatus, type Study } from '@/lib/types';

// Study details for participants (US06), in the same layout as the
// researcher's study page: pills + title, an "at a glance" row, the full
// details beside a lavender panel that holds the one action (Express interest).
// Applying shows interest only; consent comes later (Log 1), so that is said
// right beside the button.

const NEXT: Record<ApplicationStatus, string> = {
  new: 'The researcher hasn’t looked yet. You can withdraw it from My Applications while it’s pending.',
  under_review: 'The researcher is considering your application.',
  accepted: 'You can take part. Check your email: the researcher will send the consent form and arrange a session.',
  declined: 'The study is full or you didn’t fit the criteria this time. Other studies are waiting.',
};

export function StudyView({ study: s, status, yours, today }: {
  study: Study; status: ApplicationStatus | null; yours: boolean; today: string;
}) {
  const dl = deadlineStatus(s, today);
  const d = daysLeft(s.deadline, today);
  const closed = d !== null && d < 0; // past the deadline: the database refuses new applications
  const crit = s.eligibility ?? [];

  const facts: [string, string][] = [
    ['Format', s.format ? FORMAT_LABEL[s.format] : '—'],
    ['Session length', s.duration_minutes ? `${s.duration_minutes} minutes` : '—'],
    ['Study type', s.study_type || '—'],
    ['Places', s.participants_needed ? `${s.participants_needed} participants` : '—'],
    ['Compensation', s.compensation || 'None'],
  ];

  return (
    <main className="dot-grid min-h-screen">
      <div className="mx-auto max-w-[1284px] px-4 pb-32 pt-8 md:px-6 md:pt-12">
        <Link href="/participant/browse" className="text-[17px] font-bold text-brand underline decoration-2 underline-offset-4 hover:text-btn">
          <span aria-hidden>←</span> Back to all studies
        </Link>

        <div className="rise mt-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`pill border-2 border-ink font-bold ${closed ? 'bg-[#ececec]' : 'bg-white'}`}>{closed ? 'Closed to applications' : 'Open for applications'}</span>
            {s.department && <span className="pill bg-lav font-bold">{s.department}</span>}
            {s.format && <span className="pill border-ink/60">{FORMAT_LABEL[s.format]}</span>}
            {yours && <span className="sticker rotate-[-2deg] bg-cream !py-0.5 !text-[14px]">Your subject</span>}
          </div>
          <h1 className="mt-4 max-w-[960px] text-[clamp(30px,3.8vw,50px)] font-black leading-[1.05] tracking-[-0.03em] [overflow-wrap:anywhere]">{s.title}</h1>
        </div>

        {/* At a glance: the three things people decide on first. */}
        <ul className="mt-8 grid gap-4 sm:grid-cols-3 md:gap-6" aria-label="At a glance">
          <li className="pop-card rise bg-lav p-5 md:p-6" style={{ '--d': '80ms' } as React.CSSProperties}>
            <span className="block text-[clamp(36px,3.6vw,48px)] font-black leading-none tracking-tight">
              {s.duration_minutes ?? '—'}<span className="ml-1.5 text-[20px] tracking-normal">min</span>
            </span>
            <span className="mt-2 block text-[17px] font-bold text-ink/75">Per session{s.format ? ` · ${FORMAT_LABEL[s.format].toLowerCase()}` : ''}</span>
          </li>
          <li className="pop-card rise bg-white p-5 md:p-6" style={{ '--d': '130ms' } as React.CSSProperties}>
            <span className="block text-[clamp(24px,2.4vw,32px)] font-black leading-tight tracking-tight">{fmtDate(s.deadline) || 'No deadline'}</span>
            <span className={`mt-2 block text-[17px] font-bold ${dl.urgent ? 'text-danger' : 'text-ink/75'}`}>
              {dl.urgent && <span aria-hidden>● </span>}Deadline · {dl.text}
            </span>
          </li>
          <li className="pop-card rise bg-white p-5 md:p-6" style={{ '--d': '180ms' } as React.CSSProperties}>
            <span className="block text-[clamp(24px,2.4vw,32px)] font-black leading-tight tracking-tight [overflow-wrap:anywhere]">{s.compensation || 'None'}</span>
            <span className="mt-2 block text-[17px] font-bold text-ink/75">Compensation</span>
          </li>
        </ul>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_380px] lg:gap-8">
          <section className="pop-card rise bg-white p-5 md:p-8" aria-labelledby="about" style={{ '--d': '200ms' } as React.CSSProperties}>
            <h2 id="about" className="text-[clamp(22px,2.2vw,28px)] font-black tracking-tight">About this study</h2>
            <p className="mt-3 whitespace-pre-line text-[18px] leading-relaxed [overflow-wrap:anywhere]">{s.description || <span className="text-muted">No description yet.</span>}</p>
            {s.intended_audience && (
              <p className="mt-4 text-[17px]"><span className="font-bold">Who it’s for:</span> <span className="[overflow-wrap:anywhere]">{s.intended_audience}</span></p>
            )}

            <h2 className="mt-8 text-[clamp(22px,2.2vw,28px)] font-black tracking-tight">Who can take part</h2>
            <p className="mt-1 text-[16px] text-muted">You’ll confirm each of these when you express interest.</p>
            {crit.length ? (
              <ul className="mt-3 grid gap-2.5">
                {crit.map((c) => (
                  <li key={c} className="flex items-start gap-3 rounded-ctl border-2 border-ink bg-page px-4 py-2.5 text-[17px]">
                    <span aria-hidden className="font-black text-btn">✓</span><span className="[overflow-wrap:anywhere]">{c}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-3 text-[17px] text-muted">No criteria listed.</p>}

            <h2 className="mt-8 text-[clamp(22px,2.2vw,28px)] font-black tracking-tight">How your information is used</h2>
            <p className="mt-3 text-[18px] leading-relaxed">
              If you express interest, the researcher sees your name, university email and course. Applying only shows interest:
              you’ll be asked for full consent before the study begins.
            </p>
            <Link href="/privacy" className="qa-link mt-3 inline-block text-[17px]">Read the privacy information</Link>
          </section>

          {/* The one action, with the summary beside it. */}
          <aside aria-labelledby="summary" className="rise rounded-card border-2 border-ink bg-lav p-6 shadow-[6px_6px_0_#272331] md:p-8 lg:sticky lg:top-28"
            style={{ '--d': '240ms' } as React.CSSProperties}>
            <span className="sticker rotate-[2deg] bg-white">{status ? 'You’ve applied' : closed ? 'Closed' : 'Interested?'}</span>
            <h2 id="summary" className="mt-5 text-[22px] font-black tracking-tight">Study summary</h2>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4">
              {facts.map(([k, v]) => (
                <div key={k}><dt className="text-[15px] text-ink/70">{k}</dt><dd className="text-[17px] font-bold [overflow-wrap:anywhere]">{v}</dd></div>
              ))}
            </dl>

            <div className="mt-6 border-t-2 border-ink/15 pt-6">
              {status ? (
                <>
                  <p className="flex flex-wrap items-center gap-2 text-[17px] font-bold">
                    Your application: <span className={`pill !text-[15px] ${STATUS_CLASS[status]}`}>{PARTICIPANT_STATUS[status]}</span>
                  </p>
                  <p className="mt-2 text-[16px] leading-snug">{NEXT[status]}</p>
                  <Link href="/participant/applications" className="btn o sm pop mt-5 w-full">View My Applications</Link>
                </>
              ) : closed ? (
                <>
                  <p className="text-[17px] font-bold">The deadline for this study has passed.</p>
                  <p className="mt-1 text-[16px] leading-snug">It isn’t taking new applications.</p>
                  <Link href="/participant/browse" className="btn o sm pop mt-5 w-full">Find another study</Link>
                </>
              ) : (
                <>
                  <Link href={`/participant/apply/${s.id}`} className="btn p pop w-full !min-h-[56px] !text-[19px]">
                    Express interest<span aria-hidden className="ml-2">→</span>
                  </Link>
                  <p className="mt-3 text-[15px] leading-snug text-ink/80">
                    This only shows interest. It’s separate from consent to take part, which the researcher asks for later.
                  </p>
                </>
              )}
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
