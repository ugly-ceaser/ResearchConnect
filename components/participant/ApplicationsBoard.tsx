'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { withdrawApplication } from '@/app/actions/studies';
import { SubmitButton } from '@/components/SubmitButton';
import { fmtDate } from '@/lib/format';
import { FORMAT_LABEL, PARTICIPANT_STATUS, STATUS_CLASS, type ApplicationStatus, type Study } from '@/lib/types';

// My Applications tabs and cards, in the same design as the researcher's
// My Studies: a pill bar of status tabs with counts, then cards. Switching
// tabs happens here in the browser; the tab is kept in the address bar
// (?tab=Accepted) via history.pushState, which Next's router picks up.
// Every status is a word, never colour alone (Log Task 2).

export type ParticipantApp = {
  id: string; study_id: string; status: ApplicationStatus; created_at: string;
  studies: Pick<Study, 'id' | 'title' | 'department' | 'deadline' | 'status' | 'duration_minutes' | 'format'> | null;
};

const TABS: [string, ApplicationStatus | null][] = [
  ['All', null], ['Pending', 'new'], ['Under review', 'under_review'], ['Accepted', 'accepted'], ['Not selected', 'declined'],
];
const EMPTY: Record<string, string> = {
  All: 'When you express interest in a study, it appears here with its status.',
  Pending: 'Applications the researcher hasn’t looked at yet appear here.',
  'Under review': 'When a researcher starts considering your application, it moves here.',
  Accepted: 'Studies you’ve been accepted for appear here.',
  'Not selected': 'Nothing here, which is good news.',
};
const MEANING: Record<ApplicationStatus, string> = {
  new: 'The researcher hasn’t looked yet. You can withdraw while it’s pending.',
  under_review: 'The researcher is considering your application.',
  accepted: 'You can take part. The researcher will email you about consent and a session.',
  declined: 'The study is full or you didn’t fit the criteria this time.',
};
// Where each status sits on the way to a decision.
const STAGE: Record<ApplicationStatus, number> = { new: 1, under_review: 2, accepted: 3, declined: 3 };

const hrefFor = (t: string) => (t === 'All' ? '/participant/applications' : `/participant/applications?tab=${encodeURIComponent(t)}`);

export function ApplicationsBoard({ apps, highlight }: { apps: ParticipantApp[]; highlight?: string }) {
  const raw = useSearchParams().get('tab') ?? 'All';
  const tab = TABS.some(([l]) => l === raw) ? raw : 'All';
  const want = TABS.find(([l]) => l === tab)?.[1] ?? null;
  const shown = want ? apps.filter((a) => a.status === want) : apps;

  const pick = (e: React.MouseEvent<HTMLAnchorElement>, t: string) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (t !== tab) window.history.pushState(null, '', hrefFor(t));
  };

  return (
    <>
      <nav aria-label="Filter applications by status" className="rise -mx-4 mt-8 overflow-x-auto px-4 pb-2" style={{ '--d': '120ms' } as React.CSSProperties}>
        <ul className="flex w-max gap-1.5 rounded-full border-2 border-ink bg-white p-1.5 shadow-[4px_4px_0_#272331]">
          {TABS.map(([l, st]) => {
            const n = st ? apps.filter((a) => a.status === st).length : apps.length;
            const on = tab === l;
            return (
              <li key={l}>
                <a href={hrefFor(l)} onClick={(e) => pick(e, l)} aria-current={on ? 'page' : undefined} className={`nav-pill ${on ? 'nav-pill-on' : ''}`}>
                  {l}
                  <span className={`ml-2 grid min-w-6 place-items-center rounded-full px-1.5 text-[13px] ${on ? 'bg-cream text-ink' : 'bg-lav'}`}>{n}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      <p role="status" className="sr-only">{`Showing ${shown.length} ${tab === 'All' ? '' : `${tab.toLowerCase()} `}application${shown.length === 1 ? '' : 's'}`}</p>

      {shown.length === 0 ? (
        <div key={tab} className="rise mt-8 rounded-card border-2 border-dashed border-ink/35 bg-white/70 px-6 py-14 text-center">
          <p className="text-[26px] font-black tracking-tight">{tab === 'All' ? 'No applications yet' : `No ${tab.toLowerCase()} applications`}</p>
          <p className="mx-auto mt-2 max-w-[460px] text-[17px] text-muted">{EMPTY[tab]}</p>
          <Link href="/participant/browse" className="btn p sm pop mt-6">Browse studies</Link>
        </div>
      ) : (
        <ul className="mt-8 grid gap-6 lg:grid-cols-2 lg:items-stretch">
          {shown.map((a, i) => (
            <li key={a.id} className="rise" style={{ '--d': `${160 + Math.min(i, 6) * 50}ms` } as React.CSSProperties}>
              <AppCard app={a} highlight={a.id === highlight} />
            </li>
          ))}
        </ul>
      )}

      {/* What the statuses mean (kept from Log Task 2), as a key. */}
      <section aria-labelledby="key" className="mt-12 rounded-card border-2 border-ink bg-lav p-6 shadow-[6px_6px_0_#272331] md:p-8">
        <h2 id="key" className="text-[22px] font-black tracking-tight">What the statuses mean</h2>
        <dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(Object.keys(PARTICIPANT_STATUS) as ApplicationStatus[]).map((s) => (
            <div key={s} className="rounded-[20px] border-2 border-ink bg-white p-4">
              <dt><span className={`pill !text-[15px] ${STATUS_CLASS[s]}`}>{PARTICIPANT_STATUS[s]}</span></dt>
              <dd className="mt-2 text-[16px] leading-snug">{MEANING[s]}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}

function AppCard({ app: a, highlight }: { app: ParticipantApp; highlight: boolean }) {
  const s = a.studies;
  const open = s?.status === 'published';
  const stage = STAGE[a.status];
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (highlight) ref.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [highlight]);
  const meta = [s?.department, s?.format ? FORMAT_LABEL[s.format] : null, s?.duration_minutes ? `${s.duration_minutes} min` : null].filter(Boolean) as string[];
  const steps = ['Sent', 'Under review', a.status === 'declined' ? 'Not selected' : a.status === 'accepted' ? 'Accepted' : 'Decision'];

  return (
    <article ref={ref} aria-labelledby={`a-${a.id}`}
      className={`pop-card flex h-full flex-col bg-white p-5 md:p-7 ${highlight ? 'outline outline-[3px] outline-offset-[5px] outline-brand' : ''}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`pill !text-[15px] font-bold ${STATUS_CLASS[a.status]} ${a.status === 'new' ? 'border-2' : ''}`}>{PARTICIPANT_STATUS[a.status]}</span>
        {highlight && <span className="sticker rotate-[-2deg] bg-cream !py-0.5 !text-[14px]">Just sent</span>}
        {s && !open && <span className="pill border-ink/60 !text-[15px]">Study closed</span>}
        <span className="ml-auto text-[15px] font-bold text-muted">Applied {fmtDate(a.created_at.slice(0, 10))}</span>
      </div>

      <h2 id={`a-${a.id}`} className="mt-3 text-[clamp(21px,2.1vw,26px)] font-black leading-tight tracking-tight [overflow-wrap:anywhere]">
        {open ? <Link href={`/participant/study/${a.study_id}`} className="hover:text-brand">{s!.title}</Link> : (s?.title ?? 'Study no longer available')}
      </h2>
      {meta.length > 0 && <p className="mt-1 text-[16px] text-muted">{meta.join(' · ')}</p>}

      {/* Progress to a decision: shape and words, not colour alone. */}
      <div className="mt-5">
        <p className="sr-only">Stage {stage} of 3: {steps[stage - 1]}</p>
        <ol aria-hidden className="grid grid-cols-3 gap-2">
          {steps.map((label, i) => {
            const done = i < stage;
            const bad = a.status === 'declined' && i === 2;
            return (
              <li key={label}>
                <div className={`h-2.5 rounded-full border-2 border-ink ${done ? (bad ? 'bg-ink/30' : 'bg-btn') : 'bg-page'}`} />
                <p className={`mt-1.5 text-[14px] ${i === stage - 1 ? 'font-black' : done ? 'font-bold text-ink/70' : 'text-muted'}`}>{label}</p>
              </li>
            );
          })}
        </ol>
      </div>

      <p className={`mt-4 rounded-ctl border-2 px-4 py-3 text-[16px] leading-snug ${a.status === 'accepted' ? 'border-ink bg-lav font-medium' : 'border-dashed border-ink/30 bg-page'}`}>
        {MEANING[a.status]}
      </p>

      <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
        {a.status === 'new' && <WithdrawButton id={a.id} title={s?.title ?? 'this study'} />}
        {open ? (
          <Link href={`/participant/study/${a.study_id}`} className="ml-auto text-[17px] font-bold text-brand underline decoration-2 underline-offset-4 hover:text-btn">
            View study<span className="sr-only">: {s!.title}</span> <span aria-hidden>→</span>
          </Link>
        ) : (
          <span className="ml-auto text-[15px] text-muted">No longer taking applications</span>
        )}
      </div>
    </article>
  );
}

// Withdrawing deletes the application, so ask first (same dialog as Close study).
function WithdrawButton({ id, title }: { id: string; title: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button suppressHydrationWarning type="button" className="btn o sm pop" onClick={() => dialog.current?.showModal()}>
        Withdraw<span className="sr-only"> from {title}</span>
      </button>
      <dialog ref={dialog} aria-labelledby={`w-${id}`} aria-describedby={`w-${id}-d`}
        className="m-auto w-[min(92vw,480px)] rounded-card border-2 border-ink bg-white p-0 text-ink shadow-[8px_8px_0_#272331] backdrop:bg-ink/45"
        onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}>
        <div className="p-6 md:p-8">
          <span className="sticker rotate-[-2deg] bg-cream">Are you sure?</span>
          <h2 id={`w-${id}`} className="mt-4 text-[26px] font-black leading-tight tracking-tight">Withdraw your interest?</h2>
          <p id={`w-${id}-d`} className="mt-2 text-[17px] leading-relaxed">
            Your application to <strong className="font-bold">“{title}”</strong> will be removed and the researcher won’t see it.
            You can apply again while the study is open.
          </p>
          <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button suppressHydrationWarning type="button" autoFocus onClick={() => dialog.current?.close()} className="btn o pop !min-h-[52px] !px-5 !text-[18px]">
              Keep it
            </button>
            <form action={async () => { await withdrawApplication(id); dialog.current?.close(); }}>
              <SubmitButton className="btn p pop w-full !min-h-[52px] !px-5 !text-[18px]">Yes, withdraw</SubmitButton>
            </form>
          </div>
        </div>
      </dialog>
    </>
  );
}
