import Link from 'next/link';
import { StudyStatusButton } from '@/components/researcher/StudyStatusButton';
import { fmtDate } from '@/lib/format';
import { progressFor } from '@/lib/progress';
import { deadlineStatus, listWords, missingToPublish } from '@/lib/studies';
import { FORMAT_LABEL, STUDY_STATUS_CLASS, type ApplicationStatus, type Study } from '@/lib/types';

// Study details (screen 06/13). Log 1: the full details on their own screen,
// with Edit and Close placed together at the bottom, away from the study
// information, so nothing is changed by accident.
export function StudyDetailView({ study: s, apps, today }: {
  study: Study; apps: { study_id: string; status: ApplicationStatus }[]; today: string;
}) {
  const p = progressFor(s, apps);
  const dl = deadlineStatus(s, today);
  const draft = s.status === 'draft';
  const missing = draft ? missingToPublish(s) : [];
  const back = `/researcher/study/${s.id}`;

  const facts: [string, string][] = [
    ['Format', s.format ? FORMAT_LABEL[s.format] : '—'],
    ['Session length', s.duration_minutes ? `${s.duration_minutes} minutes` : '—'],
    ['Compensation', s.compensation || 'None'],
    ['Subject area', s.department || '—'],
    ['Study type', s.study_type || '—'],
    ['Intended audience', s.intended_audience || '—'],
  ];

  return (
    <main className="dot-grid min-h-screen">
      <div className="mx-auto max-w-[1284px] px-4 pb-32 pt-8 md:px-6 md:pt-12">
        <Link href="/researcher/studies" className="text-[17px] font-bold text-brand underline decoration-2 underline-offset-4 hover:text-btn">
          <span aria-hidden>←</span> Back to My Studies
        </Link>

        <div className="rise mt-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`pill capitalize ${STUDY_STATUS_CLASS[s.status]} ${s.status === 'published' ? 'border-2 border-ink' : ''}`}>{s.status}</span>
            {p.full && !draft && <span className="pill border-2 border-ink bg-cream font-bold">Full</span>}
            {s.format && <span className="pill border-ink/60">{FORMAT_LABEL[s.format]}</span>}
          </div>
          <h1 className="mt-4 max-w-[960px] text-[clamp(30px,3.8vw,50px)] font-black leading-[1.05] tracking-[-0.03em] [overflow-wrap:anywhere]">{s.title}</h1>
        </div>

        {draft && (
          <div role="note" className="rise mt-6 flex flex-wrap items-center gap-4 rounded-[20px] border-2 border-ink bg-cream p-5 shadow-[4px_4px_0_#272331]">
            <p className="min-w-[240px] flex-1 text-[17px]">
              <strong className="block text-[19px] font-black">This is a draft. Students can’t see it yet.</strong>
              {missing.length ? <>To publish, add {listWords(missing)}.</> : 'Everything is filled in. Review it and publish.'}
            </p>
            <Link href={`/researcher/edit/${s.id}`} className="btn p sm pop">Finish and publish</Link>
          </div>
        )}

        {/* At a glance (not for drafts: nothing to count until it is published) */}
        {!draft && <ul className="mt-8 grid gap-4 sm:grid-cols-3 md:gap-6" aria-label="At a glance">
          <li className="pop-card rise bg-lav p-5 md:p-6" style={{ '--d': '80ms' } as React.CSSProperties}>
            {p.target > 0 ? (
              <>
                <p className="flex items-baseline gap-2">
                  <span className="text-[clamp(36px,3.6vw,48px)] font-black leading-none tracking-tight">{p.accepted}</span>
                  <span className="text-[17px] font-bold">of {p.target} accepted</span>
                </p>
                <div role="progressbar" aria-label={`${p.accepted} of ${p.target} accepted`} aria-valuenow={p.accepted} aria-valuemin={0} aria-valuemax={p.target}
                  className="mt-3 h-3.5 overflow-hidden rounded-full border-2 border-ink bg-white">
                  <div className={`h-full rounded-full ${p.full ? 'bg-ink' : 'bg-btn'}`} style={{ width: `${p.pct}%` }} />
                </div>
              </>
            ) : <p className="text-[17px] font-bold">Add how many participants you need to track progress.</p>}
          </li>
          <li className="pop-card rise bg-white p-5 md:p-6" style={{ '--d': '130ms' } as React.CSSProperties}>
            <Link href={`/researcher/applications?study=${s.id}`} className="group block">
              <span className="block text-[clamp(36px,3.6vw,48px)] font-black leading-none tracking-tight group-hover:text-brand">{p.applied}</span>
              <span className="mt-2 block text-[17px] font-bold text-ink/75">Application{p.applied === 1 ? '' : 's'}{p.fresh > 0 && <> · <span className="text-ink">{p.fresh} new</span></>}</span>
            </Link>
          </li>
          <li className="pop-card rise bg-white p-5 md:p-6" style={{ '--d': '180ms' } as React.CSSProperties}>
            <span className="block text-[clamp(24px,2.4vw,32px)] font-black leading-tight tracking-tight">{fmtDate(s.deadline) || 'No deadline'}</span>
            <span className={`mt-2 block text-[17px] font-bold ${dl.urgent ? 'text-danger' : 'text-ink/75'}`}>Deadline · {dl.text}</span>
          </li>
        </ul>}

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_360px] lg:gap-8">
          <section className="pop-card bg-white p-5 md:p-8" aria-labelledby="about">
            <h2 id="about" className="text-[clamp(22px,2.2vw,28px)] font-black tracking-tight">About this study</h2>
            <p className="mt-3 whitespace-pre-line text-[18px] leading-relaxed [overflow-wrap:anywhere]">{s.description || <span className="text-muted">No description yet.</span>}</p>

            <h2 className="mt-8 text-[clamp(22px,2.2vw,28px)] font-black tracking-tight">Who can take part</h2>
            {s.eligibility?.length ? (
              <ul className="mt-3 grid gap-2.5">
                {s.eligibility.map((c) => (
                  <li key={c} className="flex items-start gap-3 rounded-ctl border-2 border-ink bg-page px-4 py-2.5 text-[17px]">
                    <span aria-hidden className="font-black text-btn">✓</span><span className="[overflow-wrap:anywhere]">{c}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-3 text-[17px] text-muted">No criteria yet.</p>}
            <p className="mt-3 text-[16px] text-muted">{s.participants_needed ? `${s.participants_needed} participants needed` : 'Participants needed not set'}</p>
          </section>

          <aside className="pop-card bg-white p-5 md:p-7" aria-labelledby="session">
            <h2 id="session" className="text-[22px] font-black tracking-tight">Session details</h2>
            <dl className="mt-4 grid gap-4">
              {facts.map(([k, v]) => (
                <div key={k}><dt className="text-[15px] text-muted">{k}</dt><dd className="text-[18px] font-bold [overflow-wrap:anywhere]">{v}</dd></div>
              ))}
            </dl>
          </aside>
        </div>

        {/* Actions, together and apart from the information (Log 1). */}
        <section aria-labelledby="manage" className="mt-8 rounded-card border-2 border-ink bg-lav p-5 shadow-[6px_6px_0_#272331] md:p-7">
          <h2 id="manage" className="text-[22px] font-black tracking-tight">Manage this study</h2>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Link href={`/researcher/edit/${s.id}`} className="btn o sm pop">{draft ? 'Finish and publish' : 'Edit study'}</Link>
            {!draft && <Link href={`/researcher/applications?study=${s.id}`} className="btn o sm pop">View applications</Link>}
            {!draft && (
              <div className="sm:ml-auto">
                <StudyStatusButton id={s.id} title={s.title} status={s.status as 'published' | 'closed'} back={back}
                  className={`btn sm pop ${s.status === 'published' ? 'p' : 'o'}`} label={s.status === 'published' ? 'Close study' : 'Reopen study'} />
              </div>
            )}
          </div>
          {s.status === 'published' && p.full && (
            <p className="mt-3 text-[16px]">This study has reached its target. Close it so no one else applies.</p>
          )}
        </section>
      </div>
    </main>
  );
}
