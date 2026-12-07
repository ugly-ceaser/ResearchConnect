import Link from 'next/link';
import { fmtDate } from '@/lib/format';
import { progressFor } from '@/lib/progress';
import { RESEARCHER_STATUS, STATUS_CLASS, STUDY_STATUS_CLASS, type ResearcherApplication, type Study } from '@/lib/types';

// Researcher dashboard (screen 04/11), in the sticker design.
// Log 1: greeting, overview cards (studies, applicants, reviews, accepted), then
//   study progress and new applications, each with a "view all" link.
// Log 2 decision 4: a prominent Create Study button (same top-right spot as My
//   Studies), progress bars with written figures, a recruitment tip, and new
//   applications on the dashboard itself.
// Log 3 change: "20 of 50 accepted" is the main figure, applications sit on a
//   separate line, and a study that has reached its target says "Full".
// Every status is a word, never colour alone (US03).

export function DashboardView({ firstName, studies, apps, hour }: {
  firstName?: string | null; studies: Study[]; apps: ResearcherApplication[]; hour: number;
}) {
  const titleOf = (id: string) => studies.find((s) => s.id === id)?.title ?? '';
  const live = studies.filter((s) => s.status === 'published');
  const newApps = apps.filter((a) => a.status === 'new');
  const stats = [
    { n: live.length, label: 'Active studies', href: '/researcher/studies?tab=Published' },
    { n: apps.length, label: 'Applications', href: '/researcher/applications' },
    { n: apps.filter((a) => a.status === 'under_review').length, label: 'Under review', href: '/researcher/applications?tab=Under%20Review' },
    { n: apps.filter((a) => a.status === 'accepted').length, label: 'Accepted', href: '/researcher/applications?tab=Accepted' },
  ];

  // Tip priority: a full study still open, then applicants nobody has accepted, then general advice.
  const fullOpen = live.find((s) => progressFor(s, apps).full);
  const waiting = live.find((s) => { const p = progressFor(s, apps); return p.applied > 0 && p.accepted === 0; });
  const tip = fullOpen
    ? { text: `“${fullOpen.title}” has reached its target. Close it so no one else applies.`, href: `/researcher/study/${fullOpen.id}`, cta: 'Open study' }
    : waiting
      ? { text: `“${waiting.title}” has ${progressFor(waiting, apps).applied} applicant${progressFor(waiting, apps).applied === 1 ? '' : 's'} but none accepted yet.`, href: `/researcher/applications?study=${waiting.id}`, cta: 'Review applicants' }
      : { text: 'Clear eligibility criteria help the right students find your study. Keep listings up to date, and close a study when it is full.', href: null, cta: null };

  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <main className="dot-grid min-h-screen">
      <div className="mx-auto max-w-[1284px] px-4 pb-32 pt-8 md:px-6 md:pt-12">
        {/* Greeting + main action */}
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="rise">
            <span className="sticker rotate-[-2deg] bg-cream">Researcher</span>
            <h1 className="mt-4 text-[clamp(36px,4.6vw,64px)] font-black leading-[1] tracking-[-0.04em]">
              {greet}{firstName ? <>, <span className="text-brand">{firstName}</span></> : null}!
            </h1>
            <p className="mt-3 text-[clamp(18px,1.6vw,21px)] text-ink/80">Here’s how your recruitment is going.</p>
          </div>
          <Link href="/researcher/create" className="btn p lg pop rise" style={{ '--d': '80ms' } as React.CSSProperties}>
            <span aria-hidden className="mr-2 text-[28px] leading-none">+</span>Create Study
          </Link>
        </div>

        {/* Overview cards (Log 1: studies, applicants, reviews, accepted) */}
        <ul className="mt-10 grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-4" aria-label="Overview">
          {stats.map((s, i) => (
            <li key={s.label} className="rise" style={{ '--d': `${120 + i * 50}ms` } as React.CSSProperties}>
              <Link href={s.href}
                className={`pop-card flex h-full flex-col p-5 transition-transform duration-200 hover:-translate-y-0.5 md:p-6 ${i === 0 ? 'bg-lav' : 'bg-white'}`}>
                <span className="text-[clamp(38px,4vw,56px)] font-black leading-none tracking-[-0.04em]">{s.n}</span>
                <span className="mt-2 text-[17px] font-bold text-ink/75 md:text-[18px]">{s.label}</span>
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-10 grid items-start gap-6 lg:grid-cols-[1fr_380px] lg:gap-8">
          {/* Study progress */}
          <section aria-labelledby="progress" className="pop-card bg-white p-5 md:p-8">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 id="progress" className="text-[clamp(24px,2.4vw,32px)] font-black tracking-tight">Study progress</h2>
              <Link href="/researcher/studies" className="text-[17px] font-bold text-brand underline decoration-2 underline-offset-4 hover:text-btn">All studies →</Link>
            </div>

            {studies.length === 0 ? (
              <div className="mt-6 rounded-[20px] border-2 border-dashed border-ink/30 bg-page p-8 text-center">
                <p className="text-[20px] font-bold">No studies yet</p>
                <p className="mt-1 text-[17px] text-muted">Create your first study and its progress will show here.</p>
                <Link href="/researcher/create" className="btn p sm pop mt-5">Create Study</Link>
              </div>
            ) : (
              <ul className="mt-4 divide-y-2 divide-ink/10">
                {studies.slice(0, 5).map((s) => {
                  const p = progressFor(s, apps);
                  return (
                    <li key={s.id} className="py-5">
                      <div className="flex flex-col-reverse items-start gap-2 sm:flex-row sm:justify-between sm:gap-3">
                        <Link href={`/researcher/study/${s.id}`} className="min-w-0 flex-1 text-[19px] font-bold leading-snug hover:text-brand md:text-[21px]">
                          {s.title}
                        </Link>
                        <div className="flex flex-wrap gap-2">
                          {p.full && <span className="pill border-2 border-ink bg-cream font-bold">Full</span>}
                          <span className={`pill capitalize ${STUDY_STATUS_CLASS[s.status]}`}>{s.status}</span>
                        </div>
                      </div>

                      {p.target > 0 ? (
                        <>
                          <p className="mt-3 flex items-baseline gap-2">
                            <span className="text-[32px] font-black leading-none tracking-tight text-brand">{p.accepted}</span>
                            <span className="text-[18px] font-bold">of {p.target} accepted</span>
                          </p>
                          <div role="progressbar" aria-label={`${s.title}: ${p.accepted} of ${p.target} accepted`}
                            aria-valuenow={p.accepted} aria-valuemin={0} aria-valuemax={p.target}
                            className="mt-2.5 h-4 overflow-hidden rounded-full border-2 border-ink bg-page">
                            <div className={`h-full rounded-full ${p.full ? 'bg-ink' : 'bg-btn'}`} style={{ width: `${p.pct}%` }} />
                          </div>
                        </>
                      ) : (
                        <p className="mt-3 text-[17px] text-muted">Add how many participants you need to track progress.</p>
                      )}

                      <p className="mt-2 text-[16px] text-muted">
                        {p.applied} application{p.applied === 1 ? '' : 's'}
                        {p.fresh > 0 && <> · <span className="font-bold text-ink">{p.fresh} new</span></>}
                        {p.full && s.status === 'published' && <> · <Link href={`/researcher/study/${s.id}`} className="font-bold text-brand underline">Close this study</Link></>}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Tip */}
          <aside aria-labelledby="tip" className="rounded-card border-2 border-ink bg-lav p-6 shadow-[6px_6px_0_#272331] md:p-8 lg:sticky lg:top-28">
            <span className="sticker rotate-[2deg] bg-white">Tip</span>
            <h2 id="tip" className="sr-only">Recruitment tip</h2>
            <p className="mt-5 text-[19px] font-medium leading-relaxed">{tip.text}</p>
            {tip.href && <Link href={tip.href} className="btn o sm pop mt-5">{tip.cta}</Link>}
          </aside>
        </div>

        {/* New applications */}
        <section aria-labelledby="new" className="pop-card mt-8 bg-white p-5 md:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="new" className="text-[clamp(24px,2.4vw,32px)] font-black tracking-tight">
              New applications {newApps.length > 0 && <span className="ml-1 inline-grid min-w-9 place-items-center rounded-full bg-btn px-2.5 align-middle text-[17px] text-cream">{newApps.length}</span>}
            </h2>
            <Link href="/researcher/applications?tab=New" className="text-[17px] font-bold text-brand underline decoration-2 underline-offset-4 hover:text-btn">View all →</Link>
          </div>

          {newApps.length === 0 ? (
            <p className="mt-5 rounded-[20px] border-2 border-dashed border-ink/30 bg-page p-6 text-center text-[17px] text-muted">
              No new applications right now. They’ll appear here as students show interest.
            </p>
          ) : (
            <ul className="mt-4 divide-y-2 divide-ink/10">
              {newApps.slice(0, 4).map((a) => (
                <li key={a.id}>
                  <Link href={`/researcher/applicant/${a.id}`} className="group flex items-center gap-4 py-4">
                    <span aria-hidden className="grid h-12 w-12 flex-none place-items-center rounded-full border-2 border-ink bg-cream text-[18px] font-black">
                      {a.applicant_name.trim().charAt(0).toUpperCase() || '?'}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[18px] font-bold group-hover:text-brand md:text-[19px]">{a.applicant_name}</span>
                      <span className="block truncate text-[16px] text-muted">{titleOf(a.study_id)} · {fmtDate(a.created_at)}</span>
                    </span>
                    <span className={`pill ${STATUS_CLASS[a.status]}`}>{RESEARCHER_STATUS[a.status]}</span>
                    <span aria-hidden className="hidden text-[22px] font-bold text-brand sm:block">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
