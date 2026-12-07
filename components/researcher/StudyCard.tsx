'use client';
import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { FORMAT_LABEL, STUDY_STATUS_CLASS, type Study } from '@/lib/types';
import { listWords } from '@/lib/studies';
import { StudyStatusButton } from './StudyStatusButton';

// One study in My Studies (Log 2: card, written status label, clear Edit and
// Close). The card always shows the essentials; "Quick look" opens a summary
// in place (description, who can take part, session details, actions) before
// the researcher goes to the full details page.

export interface CardData {
  study: Study;
  progress: { applied: number; accepted: number; fresh: number; target: number; full: boolean; pct: number };
  deadline: { text: string; urgent: boolean };
  missing: string[];
  highlight: boolean;
  back: string;
}

// Closing from the Published tab (or reopening from Closed) would make the card
// vanish, so go to the tab where the study now lives; it is highlighted there.
function afterStatusChange(back: string, status: Study['status']) {
  if (status === 'published' && back.includes('tab=Published')) return '/researcher/studies?tab=Closed';
  if (status === 'closed' && back.includes('tab=Closed')) return '/researcher/studies?tab=Published';
  return back;
}

export function StudyCard({ study: s, progress: p, deadline, missing, highlight, back }: CardData) {
  const [open, setOpen] = useState(false);
  const panel = useId();
  const ref = useRef<HTMLElement>(null);
  const draft = s.status === 'draft';

  // A study that was just created or changed is scrolled to and outlined.
  useEffect(() => {
    if (!highlight || !ref.current) return;
    const y = ref.current.getBoundingClientRect().top + window.scrollY - 140;
    window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
  }, [highlight]);

  const meta = [s.department, s.study_type, s.format ? FORMAT_LABEL[s.format] : null, s.duration_minutes ? `${s.duration_minutes} min` : null]
    .filter(Boolean) as string[];

  return (
    <article ref={ref} aria-labelledby={`${panel}-t`}
      className={`pop-card bg-white p-5 transition-shadow duration-500 md:p-7 ${highlight ? 'outline outline-[3px] outline-offset-[5px] outline-brand' : ''}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`pill capitalize ${STUDY_STATUS_CLASS[s.status]} ${s.status === 'published' ? 'border-2 border-ink' : ''}`}>{s.status}</span>
        {p.full && !draft && <span className="pill border-2 border-ink bg-cream font-bold">Full</span>}
        {highlight && <span className="sticker rotate-[-2deg] bg-cream !py-0.5 !text-[14px]">Just updated</span>}
        <span className={`ml-auto text-[15px] font-bold ${deadline.urgent ? 'text-danger' : 'text-muted'}`}>
          {deadline.urgent && <span aria-hidden>● </span>}{deadline.text}
        </span>
      </div>

      <h2 id={`${panel}-t`} className="mt-3 text-[clamp(21px,2.1vw,26px)] font-black leading-tight tracking-tight [overflow-wrap:anywhere]">
        <Link href={`/researcher/study/${s.id}`} className="hover:text-brand">{s.title}</Link>
      </h2>
      {meta.length > 0 && <p className="mt-1 text-[16px] text-muted">{meta.join(' · ')}</p>}

      {draft ? (
        <p className="mt-4 rounded-ctl border-2 border-dashed border-ink/35 bg-page px-4 py-3 text-[16px]">
          {missing.length
            ? <>To publish, add <strong className="font-bold">{listWords(missing)}</strong>.</>
            : <>Ready to publish. <span className="text-muted">Students can’t see it until you do.</span></>}
        </p>
      ) : p.target > 0 ? (
        <div className="mt-4">
          <p className="flex items-baseline gap-2">
            <span className="text-[30px] font-black leading-none tracking-tight text-brand">{p.accepted}</span>
            <span className="text-[17px] font-bold">of {p.target} accepted</span>
          </p>
          <div role="progressbar" aria-label={`${p.accepted} of ${p.target} accepted`} aria-valuenow={p.accepted} aria-valuemin={0} aria-valuemax={p.target}
            className="mt-2 h-3.5 overflow-hidden rounded-full border-2 border-ink bg-page">
            <div className={`h-full rounded-full ${p.full ? 'bg-ink' : 'bg-btn'}`} style={{ width: `${p.pct}%` }} />
          </div>
          <p className="mt-2 text-[15px] text-muted">
            {p.applied} application{p.applied === 1 ? '' : 's'}
            {p.fresh > 0 && <> · <Link href={`/researcher/applications?study=${s.id}`} className="font-bold text-ink underline decoration-2 underline-offset-2 hover:text-brand">{p.fresh} new</Link></>}
          </p>
        </div>
      ) : null}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button suppressHydrationWarning type="button" aria-expanded={open} aria-controls={panel} onClick={() => setOpen((o) => !o)}
          className="btn o sm pop">
          {open ? 'Hide quick look' : 'Quick look'}
          <span aria-hidden className={`ml-2 inline-block transition-transform duration-300 ${open ? 'rotate-180' : ''}`}>▾</span>
        </button>
        <Link href={draft ? `/researcher/edit/${s.id}` : `/researcher/study/${s.id}`}
          className="ml-auto text-[17px] font-bold text-brand underline decoration-2 underline-offset-4 hover:text-btn">
          {draft ? 'Finish draft' : 'View details'} <span aria-hidden>→</span>
        </Link>
      </div>

      {/* Quick look: grows in place (grid-rows trick, no measuring). */}
      <div id={panel} role="region" aria-label={`Quick look: ${s.title}`} inert={!open}
        className="grid transition-[grid-template-rows] duration-300 ease-out" style={{ gridTemplateRows: open ? '1fr' : '0fr' }}>
        <div className="overflow-hidden">
          <div className="mt-5 grid gap-5 border-t-2 border-ink/10 pt-5 md:grid-cols-[1.4fr_1fr] md:gap-8">
            <div>
              <h3 className="text-[14px] font-black uppercase tracking-wide text-btn">About</h3>
              <p className="mt-1.5 line-clamp-5 whitespace-pre-line text-[16px] leading-relaxed [overflow-wrap:anywhere]">
                {s.description || <span className="text-muted">No description yet.</span>}
              </p>
              <h3 className="mt-5 text-[14px] font-black uppercase tracking-wide text-btn">Who can take part</h3>
              {s.eligibility.length ? (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {s.eligibility.map((c) => (
                    <li key={c} className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-lav px-3 py-0.5 text-[15px] font-medium">
                      <span aria-hidden className="font-black text-btn">✓</span>{c}
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-1.5 text-[16px] text-muted">No criteria yet.</p>}
            </div>
            <div>
              <h3 className="text-[14px] font-black uppercase tracking-wide text-btn">Session</h3>
              <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-3">
                {([
                  ['Format', s.format ? FORMAT_LABEL[s.format] : '—'],
                  ['Length', s.duration_minutes ? `${s.duration_minutes} min` : '—'],
                  ['Places', s.participants_needed ?? '—'],
                  ['Compensation', s.compensation || 'None'],
                ] as const).map(([k, v]) => (
                  <div key={k}><dt className="text-[14px] text-muted">{k}</dt><dd className="text-[16px] font-bold [overflow-wrap:anywhere]">{v}</dd></div>
                ))}
              </dl>
            </div>
          </div>
          {/* Edit and Close sit together, apart from the information (Log 1). */}
          <div className="mt-6 flex flex-wrap gap-3 pb-1.5 pr-1.5">
            <Link href={`/researcher/edit/${s.id}`} className="btn o sm pop">{draft ? 'Finish and publish' : 'Edit'}</Link>
            {!draft && <Link href={`/researcher/applications?study=${s.id}`} className="btn l sm pop">Applications ({p.applied})</Link>}
            {!draft && <StudyStatusButton id={s.id} title={s.title} status={s.status as 'published' | 'closed'} back={afterStatusChange(back, s.status)}
              className={`btn sm pop ${s.status === 'published' ? 'p' : 'l'}`} />}
          </div>
        </div>
      </div>
    </article>
  );
}
