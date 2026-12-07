import Link from 'next/link';
import { fmtDate } from '@/lib/format';
import { progressFor } from '@/lib/progress';
import { PARTICIPANT_STATUS, RESEARCHER_STATUS, type ApplicationStatus, type ResearcherApplication, type Study } from '@/lib/types';
import { Initial, StatusButton, StatusPill } from './applications';

// One applicant (US10). What they shared with the researcher (R07: only the
// researcher for this study can see it), the criteria they confirmed, and the
// decision, with the study's progress beside it so a researcher can see
// whether there is still room before accepting (Log 3).
type StudyLite = Pick<Study, 'id' | 'title' | 'eligibility' | 'participants_needed' | 'status'>;

const DECISIONS: { to: ApplicationStatus; label: string; className: string }[] = [
  { to: 'accepted', label: 'Accept', className: 'btn p pop' },
  { to: 'under_review', label: 'Mark as under review', className: 'btn o pop' },
  { to: 'declined', label: 'Decline', className: 'btn o pop' },
];

export function ApplicantView({ a, study, studyApps }: {
  a: ResearcherApplication; study: StudyLite | null; studyApps: { study_id: string; status: ApplicationStatus }[];
}) {
  const p = study ? progressFor(study, studyApps) : null;
  const self = `/researcher/applicant/${a.id}`;
  const backHref = `/researcher/applications${study ? `?study=${study.id}` : ''}`;
  const first = a.applicant_name.trim().split(/\s+/)[0] || a.applicant_name;
  const mail = `mailto:${a.applicant_email}?subject=${encodeURIComponent(`Your application: ${study?.title ?? 'research study'}`)}`;
  const roomLeft = p && p.target > 0 ? p.target - p.accepted : null;

  return (
    <main className="dot-grid min-h-screen">
      <div className="mx-auto max-w-[1284px] px-4 pb-32 pt-8 md:px-6 md:pt-12">
        <Link href={backHref} className="text-[17px] font-bold text-brand underline decoration-2 underline-offset-4 hover:text-btn">
          ← Back to Applications
        </Link>

        <header className="rise mt-6 flex items-start gap-4 sm:items-center md:gap-6">
          <Initial name={a.applicant_name} size="lg" />
          <div className="min-w-0 flex-1">
            <h1 className="text-[clamp(30px,4vw,52px)] font-black leading-[1.05] tracking-[-0.035em] [overflow-wrap:anywhere]">{a.applicant_name}</h1>
            <p className="mt-1.5 text-[17px] text-ink/75">{a.applicant_course || 'Course not given'} · Applied {fmtDate(a.created_at)}</p>
            <StatusPill status={a.status} className="mt-3 sm:hidden" />
          </div>
          <StatusPill status={a.status} className="hidden !text-[17px] sm:inline-flex" />
        </header>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_400px]">
          <div className="grid gap-6">
            <section aria-labelledby="elig-h" className="rise pop-card bg-white p-6 md:p-8" style={{ '--d': '80ms' } as React.CSSProperties}>
              <h2 id="elig-h" className="text-[24px] font-black tracking-tight">Eligibility check</h2>
              {study && (
                <p className="mt-1 text-[16px]">
                  For <Link href={`/researcher/study/${study.id}`} className="font-bold text-brand underline decoration-2 underline-offset-4 [overflow-wrap:anywhere]">{study.title}</Link>
                </p>
              )}
              {study?.eligibility.length ? (
                <ul className="mt-5 grid gap-2.5">
                  {study.eligibility.map((e) => (
                    <li key={e} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-ctl border-2 border-ink px-4 py-3">
                      <span className="flex gap-2.5 text-[17px] [overflow-wrap:anywhere]"><span aria-hidden className="font-black text-btn">✓</span>{e}</span>
                      <span className="text-[14px] font-bold text-btn">Confirmed by applicant</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-[17px] text-muted">This study has no listed criteria.</p>
              )}
              <p className="mt-5 rounded-ctl bg-page p-4 text-[15px] leading-relaxed">
                <b>Applicants tick every criterion to apply.</b> Confirm eligibility with them before the study begins.
              </p>
            </section>

            <section aria-labelledby="note-h" className="rise pop-card bg-white p-6 md:p-8" style={{ '--d': '120ms' } as React.CSSProperties}>
              <h2 id="note-h" className="text-[24px] font-black tracking-tight">Their note</h2>
              {a.note ? (
                <blockquote className="mt-4 border-l-4 border-brand pl-4 text-[18px] leading-relaxed [overflow-wrap:anywhere] whitespace-pre-line">{a.note}</blockquote>
              ) : (
                <p className="mt-3 text-[17px] text-muted">{first} didn’t add a note.</p>
              )}
            </section>
          </div>

          <aside className="grid gap-6">
            <section aria-labelledby="shared-h" className="rise pop-card bg-white p-6" style={{ '--d': '100ms' } as React.CSSProperties}>
              <h2 id="shared-h" className="text-[22px] font-black tracking-tight">Shared with you</h2>
              <dl className="mt-4 grid gap-4">
                <div><dt className="text-[14px] text-muted">Name</dt><dd className="text-[18px] font-bold [overflow-wrap:anywhere]">{a.applicant_name}</dd></div>
                <div>
                  <dt className="text-[14px] text-muted">University email</dt>
                  <dd className="text-[18px] font-bold [overflow-wrap:anywhere]"><a href={`mailto:${a.applicant_email}`} className="text-brand underline decoration-2 underline-offset-4 hover:text-btn">{a.applicant_email}</a></dd>
                </div>
                <div><dt className="text-[14px] text-muted">Course and year</dt><dd className="text-[18px] font-bold">{a.applicant_course || '—'}</dd></div>
              </dl>
              <p className="mt-5 border-t-2 border-ink/10 pt-4 text-[14px] text-muted">Only you, as the researcher for this study, can see these details.</p>
            </section>

            {p && p.target > 0 && (
              <section aria-labelledby="prog-h" className="rise rounded-card border-2 border-ink bg-lav p-6 shadow-[6px_6px_0_#272331]" style={{ '--d': '140ms' } as React.CSSProperties}>
                <h2 id="prog-h" className="text-[15px] font-black uppercase tracking-wide text-btn">Study progress</h2>
                <p className="mt-2 flex items-baseline gap-2">
                  <span className="text-[34px] font-black leading-none tracking-tight text-brand">{p.accepted}</span>
                  <span className="text-[17px] font-bold">of {p.target} accepted</span>
                  {p.full && <span className="pill ml-auto border-2 border-ink bg-cream !py-0 font-bold">Full</span>}
                </p>
                <div role="progressbar" aria-label={`${p.accepted} of ${p.target} accepted`} aria-valuenow={p.accepted} aria-valuemin={0} aria-valuemax={p.target}
                  className="mt-2.5 h-3.5 overflow-hidden rounded-full border-2 border-ink bg-white">
                  <div className={`h-full rounded-full ${p.full ? 'bg-ink' : 'bg-btn'}`} style={{ width: `${p.pct}%` }} />
                </div>
                <p className="mt-2.5 text-[15px]">{p.applied} {p.applied === 1 ? 'application' : 'applications'}{p.fresh ? ` · ${p.fresh} new` : ''}</p>
              </section>
            )}
          </aside>
        </div>

        <section aria-labelledby="dec-h" className="rise mt-8 rounded-card border-2 border-ink bg-white p-6 shadow-[6px_6px_0_#272331] md:p-8" style={{ '--d': '180ms' } as React.CSSProperties}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-[720px]">
              <h2 id="dec-h" className="text-[26px] font-black tracking-tight">Your decision</h2>
              <p className="mt-2 text-[17px] leading-relaxed">
                Now: <b>{RESEARCHER_STATUS[a.status]}</b>. {first} sees <b>“{PARTICIPANT_STATUS[a.status]}”</b> in My Applications. You can change this at any time.
              </p>
            </div>
            {a.status === 'accepted' && (
              <a href={mail} className="btn l pop w-full sm:w-auto">Email {first}</a>
            )}
          </div>

          {a.status !== 'accepted' && p?.full && (
            <p role="note" className="mt-5 rounded-ctl border-2 border-ink bg-cream p-4 text-[16px]">
              <b>This study is full.</b> You’ve accepted {p.accepted} of {p.target}. Accepting {first} takes you over your target.
            </p>
          )}
          {a.status !== 'accepted' && roomLeft !== null && roomLeft > 0 && (
            <p className="mt-4 text-[15px] text-muted">{roomLeft} {roomLeft === 1 ? 'place' : 'places'} left in this study.</p>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            {DECISIONS.filter((d) => d.to !== a.status).map((d) => (
              <StatusButton key={d.to} id={a.id} to={d.to} back={self} className={`${d.className} w-full sm:w-auto`}>{d.label}</StatusButton>
            ))}
          </div>
          <p className="mt-5 text-[15px] text-muted">
            Accepting tells the applicant to expect your consent form. Applying only shows interest and is separate from consent to take part.
          </p>
        </section>
      </div>
    </main>
  );
}
