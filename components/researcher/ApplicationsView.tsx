import Link from 'next/link';
import { fmtDate } from '@/lib/format';
import { progressFor } from '@/lib/progress';
import type { ApplicationStatus, ResearcherApplication, Study } from '@/lib/types';
import { Initial, StatusButton, StatusPill } from './applications';
import { StudyPicker } from './StudyPicker';

// Applications (screen 07/14, US10).
// Log 2 decision 6: a study dropdown, filter tabs with counts (All, New,
// Accepted, Under Review, Declined), and for each applicant: the study, the
// criteria result, the date applied and a written status. A table on
// desktop; each applicant as a card with the same details on mobile.
// The criteria result is what the applicant confirmed when applying (every
// criterion must be ticked to apply), so it is labelled as theirs.

export const TABS: [string, ApplicationStatus | null][] = [
  ['All', null], ['New', 'new'], ['Accepted', 'accepted'], ['Under Review', 'under_review'], ['Declined', 'declined'],
];
const EMPTY: Record<string, string> = {
  All: 'Applications appear here as students show interest in your published studies.',
  New: 'No one is waiting for a first look. New applications will appear here.',
  Accepted: 'Applicants you accept appear here.',
  'Under Review': 'Mark applicants as under review to keep track of who you’re considering.',
  Declined: 'Applicants you decline appear here.',
};
type StudyLite = Pick<Study, 'id' | 'title' | 'participants_needed' | 'status'>;

export function ApplicationsView({ apps, studies, tab, study, hl }: {
  /** every application for the selected study (or all studies), any status */
  apps: ResearcherApplication[]; studies: StudyLite[]; tab: string; study: string; hl?: string;
}) {
  const active = TABS.find(([l]) => l === tab)?.[1] ?? null;
  const list = active ? apps.filter((a) => a.status === active) : apps;
  const titleOf = (id: string) => studies.find((s) => s.id === id)?.title ?? 'Study';
  const href = (t: string) => {
    const q = new URLSearchParams();
    if (t !== 'All') q.set('tab', t);
    if (study !== 'all') q.set('study', study);
    const s = q.toString();
    return `/researcher/applications${s ? `?${s}` : ''}`;
  };
  const back = href(tab);
  const picked = studies.find((s) => s.id === study);
  const p = picked ? progressFor(picked, apps) : null;
  const waiting = (s: ApplicationStatus) => s === 'new' || s === 'under_review';

  const Actions = ({ a, full = false }: { a: ResearcherApplication; full?: boolean }) =>
    waiting(a.status) ? (
      <div className={`flex gap-2 ${full ? 'w-full [&>form]:flex-1' : ''}`}>
        <StatusButton id={a.id} to="accepted" back={back} className="btn p sm pop w-full !min-h-[40px] !px-3.5 !text-[16px]">
          Accept<span className="sr-only"> {a.applicant_name}</span>
        </StatusButton>
        <StatusButton id={a.id} to="declined" back={back} className="btn o sm pop w-full !min-h-[40px] !px-3.5 !text-[16px]">
          Decline<span className="sr-only"> {a.applicant_name}</span>
        </StatusButton>
      </div>
    ) : (
      <Link href={`/researcher/applicant/${a.id}`} className={`btn o sm pop !min-h-[40px] !px-3.5 !text-[16px] ${full ? 'w-full' : ''}`}>
        View<span className="sr-only"> {a.applicant_name}</span>
      </Link>
    );

  return (
    <main className="dot-grid min-h-screen">
      <div className="mx-auto max-w-[1284px] px-4 pb-32 pt-8 md:px-6 md:pt-12">
        <div className="rise">
          <span className="sticker rotate-[-2deg] bg-cream">Recruitment</span>
          <h1 className="mt-4 text-[clamp(36px,4.6vw,60px)] font-black leading-[1] tracking-[-0.04em]">Applic<span className="text-brand">ations</span></h1>
          <p className="mt-3 text-[clamp(17px,1.6vw,20px)] text-ink/80">Review who’s interested and keep everyone informed.</p>
        </div>

        <div className="rise mt-8 flex flex-col-reverse gap-5 lg:flex-row lg:items-end lg:justify-between" style={{ '--d': '100ms' } as React.CSSProperties}>
          <nav aria-label="Filter applications by status" className="-mx-4 overflow-x-auto px-4 pb-2">
            <ul className="flex w-max gap-1.5 rounded-full border-2 border-ink bg-white p-1.5 shadow-[4px_4px_0_#272331]">
              {TABS.map(([l, st]) => {
                const n = st ? apps.filter((a) => a.status === st).length : apps.length;
                const on = tab === l;
                return (
                  <li key={l}>
                    <Link href={href(l)} aria-current={on ? 'page' : undefined} className={`nav-pill ${on ? 'nav-pill-on' : ''}`}>
                      {l}
                      <span className={`ml-2 grid min-w-6 place-items-center rounded-full px-1.5 text-[13px] ${on ? 'bg-cream text-ink' : st === 'new' && n > 0 ? 'bg-btn text-cream' : 'bg-lav'}`}>{n}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <StudyPicker studies={studies} study={study} tab={tab} />
        </div>

        {/* The chosen study at a glance, so each decision is made in context (Log 3). */}
        {picked && p && (
          <section aria-label="Study progress" className="rise mt-6 flex flex-wrap items-center gap-x-8 gap-y-4 rounded-card border-2 border-ink bg-lav p-5 shadow-[6px_6px_0_#272331] md:p-6" style={{ '--d': '140ms' } as React.CSSProperties}>
            <div className="min-w-[220px] flex-1">
              <Link href={`/researcher/study/${picked.id}`} className="text-[20px] font-black leading-snug tracking-tight hover:text-brand [overflow-wrap:anywhere]">{picked.title}</Link>
              <p className="mt-1 text-[15px] font-bold capitalize text-ink/70">{picked.status}</p>
            </div>
            {p.target > 0 && (
              <div className="w-full sm:w-[320px]">
                <p className="flex items-baseline gap-2">
                  <span className="text-[30px] font-black leading-none tracking-tight text-brand">{p.accepted}</span>
                  <span className="text-[17px] font-bold">of {p.target} accepted</span>
                  {p.full && <span className="pill ml-auto border-2 border-ink bg-cream !py-0 font-bold">Full</span>}
                </p>
                <div role="progressbar" aria-label={`${p.accepted} of ${p.target} accepted`} aria-valuenow={p.accepted} aria-valuemin={0} aria-valuemax={p.target}
                  className="mt-2 h-3.5 overflow-hidden rounded-full border-2 border-ink bg-white">
                  <div className={`h-full rounded-full ${p.full ? 'bg-ink' : 'bg-btn'}`} style={{ width: `${p.pct}%` }} />
                </div>
              </div>
            )}
            {p.full && picked.status === 'published' && (
              <p className="w-full text-[16px]">
                This study has reached its target. <Link href={`/researcher/study/${picked.id}`} className="font-bold text-brand underline decoration-2 underline-offset-4">Close it</Link> so no one else applies.
              </p>
            )}
          </section>
        )}

        {list.length === 0 ? (
          <div className="rise mt-8 rounded-card border-2 border-dashed border-ink/35 bg-white/70 px-6 py-14 text-center" style={{ '--d': '160ms' } as React.CSSProperties}>
            <p className="text-[26px] font-black tracking-tight">No {tab === 'All' ? '' : `${tab.toLowerCase()} `}applications{picked ? ' for this study' : ''}</p>
            <p className="mx-auto mt-2 max-w-[480px] text-[17px] text-muted">{EMPTY[tab] ?? EMPTY.All}</p>
            {tab !== 'All' && <Link href={href('All')} className="btn o sm pop mt-6">Show all applications</Link>}
          </div>
        ) : (
          <>
            {/* Desktop: one table */}
            <div className="rise mt-8 hidden overflow-hidden rounded-card border-2 border-ink bg-white shadow-[6px_6px_0_#272331] md:block" style={{ '--d': '160ms' } as React.CSSProperties}>
              <table className="w-full border-collapse text-left">
                <caption className="sr-only">{tab} applications{picked ? ` for ${picked.title}` : ''}, newest first</caption>
                <thead className="border-b-2 border-ink bg-page text-[14px] font-black uppercase tracking-wide text-btn">
                  <tr>
                    <th scope="col" className="px-6 py-3.5">Applicant</th>
                    {!picked && <th scope="col" className="px-4 py-3.5">Study</th>}
                    <th scope="col" className="px-4 py-3.5">Criteria</th>
                    <th scope="col" className="px-4 py-3.5">Applied</th>
                    <th scope="col" className="px-4 py-3.5">Status</th>
                    <th scope="col" className="px-6 py-3.5 text-right"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y-2 divide-ink/10">
                  {list.map((a) => (
                    <tr key={a.id} className={`transition-colors hover:bg-page ${hl === a.id ? 'bg-lav/60' : ''}`}>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <Initial name={a.applicant_name} />
                          <div className="min-w-0">
                            <Link href={`/researcher/applicant/${a.id}`} className="block text-[17px] font-bold leading-snug hover:text-brand [overflow-wrap:anywhere]">{a.applicant_name}</Link>
                            <span className="block text-[15px] text-muted">{a.applicant_course || 'Course not given'}</span>
                          </div>
                        </div>
                      </td>
                      {!picked && <td className="max-w-[260px] px-4 py-4 text-[16px] [overflow-wrap:anywhere]">{titleOf(a.study_id)}</td>}
                      <td className="whitespace-nowrap px-4 py-4 text-[15px]"><span aria-hidden className="font-black text-btn">✓ </span>All confirmed</td>
                      <td className="whitespace-nowrap px-4 py-4 text-[15px] text-muted">{fmtDate(a.created_at)}</td>
                      <td className="px-4 py-4"><StatusPill status={a.status} /></td>
                      <td className="px-6 py-4"><div className="flex justify-end"><Actions a={a} /></div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile: one card per applicant, same details */}
            <ul className="mt-6 grid gap-4 md:hidden">
              {list.map((a) => (
                <li key={a.id} className={`pop-card bg-white p-4 ${hl === a.id ? 'outline outline-[3px] outline-offset-4 outline-brand' : ''}`}>
                  <div className="flex items-start gap-3">
                    <Initial name={a.applicant_name} />
                    <div className="min-w-0 flex-1">
                      <Link href={`/researcher/applicant/${a.id}`} className="block text-[18px] font-bold leading-snug hover:text-brand [overflow-wrap:anywhere]">{a.applicant_name}</Link>
                      <span className="block text-[15px] text-muted">{a.applicant_course || 'Course not given'}</span>
                    </div>
                    <StatusPill status={a.status} className="!px-3 !text-[14px]" />
                  </div>
                  <dl className="mt-3 grid gap-1.5 text-[15px]">
                    {!picked && <div className="flex gap-2"><dt className="w-[72px] flex-none text-muted">Study</dt><dd className="font-medium [overflow-wrap:anywhere]">{titleOf(a.study_id)}</dd></div>}
                    <div className="flex gap-2"><dt className="w-[72px] flex-none text-muted">Criteria</dt><dd><span aria-hidden className="font-black text-btn">✓ </span>All confirmed</dd></div>
                    <div className="flex gap-2"><dt className="w-[72px] flex-none text-muted">Applied</dt><dd>{fmtDate(a.created_at)}</dd></div>
                  </dl>
                  <div className="mt-4"><Actions a={a} full /></div>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[15px] text-muted">Criteria are confirmed by the applicant when they apply. Open an applicant to see what they shared with you and to mark them as under review.</p>
          </>
        )}
      </div>
    </main>
  );
}
