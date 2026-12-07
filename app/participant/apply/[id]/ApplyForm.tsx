'use client';
import Link from 'next/link';
import { useActionState, useEffect, useRef, useState } from 'react';
import { expressInterest } from '@/app/actions/applications';
import { Field } from '@/components/Field';
import { StepNum } from '@/components/StepNum';
import { SubmitButton } from '@/components/SubmitButton';
import { fmtDate } from '@/lib/format';
import { FORMAT_LABEL, type Study } from '@/lib/types';
import type { FormState } from '@/lib/validation';

type StudyLite = Pick<Study, 'id' | 'title' | 'eligibility' | 'deadline' | 'duration_minutes' | 'format' | 'department'>;

const NEXT = [
  { t: 'The researcher sees your interest', d: 'With your name, university email and course. Nothing else from your account.' },
  { t: 'Your status updates', d: 'Follow it in My Applications: Pending, Under review, then Accepted or Not selected.' },
  { t: 'If you’re accepted', d: 'The researcher emails you to ask for consent and arrange a session.' },
];

// US07: Express interest, in the sticker design (same layout as Contact Us:
// one card with numbered sections, beside a lavender "what happens next"
// panel). The privacy notice sits right above an UNTICKED consent box (R08).
// Ticks and consent are controlled, so they survive a failed submit (React
// resets uncontrolled fields after every action) and drive the step markers.
export function ApplyForm({ study: s, name, email, course, daysLeft }: {
  study: StudyLite; name: string; email: string; course: string; daysLeft: number | null;
}) {
  const [state, action] = useActionState<FormState, FormData>(expressInterest.bind(null, s.id), {});
  const e = state.errors ?? {};
  const crit = s.eligibility ?? [];
  const [ticked, setTicked] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const [courseVal, setCourseVal] = useState(course);
  const formRef = useRef<HTMLFormElement>(null);
  const allTicked = ticked.length === crit.length;

  // After a failed submit, move focus to the first problem.
  useEffect(() => {
    if (state.errors) formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state]);

  const toggle = (c: string) => setTicked((t) => (t.includes(c) ? t.filter((x) => x !== c) : [...t, c]));
  const facts = [
    s.duration_minutes ? `${s.duration_minutes} min` : null,
    s.format ? FORMAT_LABEL[s.format] : null,
    s.deadline ? `Closes ${fmtDate(s.deadline)}${daysLeft !== null && daysLeft <= 3 ? (daysLeft === 0 ? ' (today)' : ` (${daysLeft} day${daysLeft === 1 ? '' : 's'} left)`) : ''}` : null,
  ].filter(Boolean) as string[];

  return (
    <main className="dot-grid min-h-screen">
      <div className="mx-auto max-w-[1284px] px-4 pb-32 pt-8 md:px-6 md:pt-12">
        <Link href={`/participant/study/${s.id}`} className="text-[17px] font-bold text-brand underline decoration-2 underline-offset-4 hover:text-btn">
          <span aria-hidden>←</span> Back to study details
        </Link>

        <div className="rise mt-5">
          <span className="sticker rotate-[-2deg] bg-cream">Express interest</span>
          <h1 className="mt-4 max-w-[960px] text-[clamp(30px,3.8vw,50px)] font-black leading-[1.05] tracking-[-0.03em] [overflow-wrap:anywhere]">{s.title}</h1>
          {facts.length > 0 && <p className="mt-3 text-[clamp(17px,1.6vw,20px)] text-ink/80">{facts.join(' · ')}</p>}
        </div>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_380px] lg:gap-8">
          <form ref={formRef} action={action} noValidate aria-labelledby="form-h"
            className="rise pop-form pop-card min-w-0 bg-white p-5 sm:p-7 md:p-8" style={{ '--d': '80ms' } as React.CSSProperties}>
            <h2 id="form-h" className="text-[clamp(24px,2.4vw,32px)] font-black tracking-tight">Show the researcher you’re interested</h2>
            <p className="mt-1 text-[17px] text-muted">Three short steps. This isn’t consent to take part: that comes later.</p>

            {state.message && (
              <p role="alert" className="mt-6 rounded-ctl border-2 border-danger bg-white p-4 text-[17px] font-medium shadow-[4px_4px_0_#C62828]">{state.message}</p>
            )}

            {/* 1. Details */}
            <section aria-labelledby="s1" className="mt-7">
              <h3 id="s1" className="flex items-center gap-3 text-[19px] font-bold"><StepNum n={1} on={Boolean(courseVal.trim())} />Your details</h3>
              <p className="mb-4 mt-1 pl-11 text-[16px] text-muted">From your account. Only these are shared with the researcher.</p>
              <div className="grid gap-x-5 sm:grid-cols-2">
                <div className="field">
                  <label htmlFor="ro-name">Full name</label>
                  <input suppressHydrationWarning id="ro-name" className="input !bg-page" value={name} readOnly aria-readonly />
                </div>
                <div className="field">
                  <label htmlFor="ro-email">University email</label>
                  <input suppressHydrationWarning id="ro-email" className="input !bg-page" value={email} readOnly aria-readonly />
                </div>
              </div>
              <div className={`field ${e.course ? 'bad' : ''}`}>
                <label htmlFor="course" className="req">Course and year</label>
                <input suppressHydrationWarning id="course" name="course" className="input" value={courseVal} onChange={(ev) => setCourseVal(ev.target.value)}
                  placeholder="For example: Psychology, Year 2" autoComplete="off"
                  aria-invalid={e.course ? true : undefined} aria-describedby={e.course ? 'course-err' : undefined} />
                {e.course && <p id="course-err" role="alert" className="err">{e.course}</p>}
              </div>
              <Field label="Note to the researcher (optional)" name="note" placeholder="Anything they should know, such as when you’re free" defaultValue={state.values?.note} />
            </section>

            {/* 2. Eligibility */}
            <fieldset className={`field border-t-2 border-ink/10 pt-7 ${e.elig ? 'bad' : ''}`} aria-describedby={`elig-count${e.elig ? ' elig-err' : ''}`}>
              <legend className="w-full">
                <span className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-3 text-[19px] font-bold"><StepNum n={2} on={allTicked} /><span className="req">Check you qualify</span></span>
                  <span id="elig-count" aria-live="polite" className={`text-[15px] font-bold tabular-nums ${allTicked ? 'text-btn' : 'text-muted'}`}>
                    {ticked.length} of {crit.length} confirmed
                  </span>
                </span>
              </legend>
              <p className="mb-4 mt-1 pl-11 text-[16px] text-muted">Tick each one that applies to you. All of them must, and the researcher confirms your eligibility.</p>
              <div className="grid gap-2.5">
                {crit.map((c, i) => {
                  const on = ticked.includes(c);
                  return (
                    <label key={c} className={`check rounded-ctl border-2 border-ink px-4 py-3 !text-[17px] transition-colors ${on ? 'bg-lav' : 'bg-white hover:bg-page'}`}>
                      <input suppressHydrationWarning type="checkbox" name="elig" value={c} checked={on} onChange={() => toggle(c)}
                        aria-invalid={e.elig && i === 0 ? true : undefined} />
                      <span className="box" aria-hidden />
                      <span className="[overflow-wrap:anywhere]"><span className="sr-only">I meet: </span>{c}</span>
                    </label>
                  );
                })}
              </div>
              {e.elig && <p id="elig-err" role="alert" className="err">{e.elig}</p>}
            </fieldset>

            {/* 3. Privacy and consent */}
            <section aria-labelledby="s3" className={`field border-t-2 border-ink/10 pt-7 ${e.consent ? 'bad' : ''}`}>
              <h3 id="s3" className="flex items-center gap-3 text-[19px] font-bold"><StepNum n={3} on={consent} /><span className="req">Privacy and consent</span></h3>
              <div className="mt-4 rounded-[20px] border-2 border-ink bg-page p-5 text-[17px] leading-relaxed">
                Applying shares your <b>name</b>, <b>email</b>, <b>course and year</b> (and your note, if you add one) with the researcher, for this study only.
                It isn’t consent to take part: you’ll be asked for full informed consent before the study begins, and you can withdraw while your application is pending.
                <Link href="/privacy" className="qa-link mt-2 block w-fit">Read the full privacy information</Link>
              </div>
              <label className="check mt-4 !text-[17px]">
                <input suppressHydrationWarning type="checkbox" name="consent" checked={consent} onChange={(ev) => setConsent(ev.target.checked)}
                  aria-invalid={e.consent ? true : undefined} aria-describedby={e.consent ? 'consent-err' : undefined} />
                <span className="box" aria-hidden />
                <span>I understand how my information will be used and agree to share it with the researcher.</span>
              </label>
              {e.consent && <p id="consent-err" role="alert" className="err">{e.consent}</p>}
            </section>

            <div className="mt-2 flex flex-col-reverse gap-3 border-t-2 border-ink/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <Link href={`/participant/study/${s.id}`} className="text-center text-[17px] font-bold text-brand underline decoration-2 underline-offset-4 hover:text-btn">
                Cancel
              </Link>
              <SubmitButton className="btn p pop w-full !min-h-[56px] !px-7 !text-[19px] sm:w-auto">
                Send my interest<span aria-hidden className="ml-2">→</span>
              </SubmitButton>
            </div>
          </form>

          <aside aria-labelledby="next-h" className="rise rounded-card border-2 border-ink bg-lav p-6 shadow-[6px_6px_0_#272331] md:p-8 lg:sticky lg:top-28"
            style={{ '--d': '140ms' } as React.CSSProperties}>
            <span className="sticker rotate-[2deg] bg-white">Next steps</span>
            <h2 id="next-h" className="mt-5 text-[22px] font-black tracking-tight">What happens next</h2>
            <ol className="mt-4 grid gap-5">
              {NEXT.map((x, i) => (
                <li key={x.t} className="flex gap-3">
                  <StepNum n={i + 1} on={i === 0} />
                  <div className="text-[16px] leading-snug">
                    <p className="text-[17px] font-bold">{x.t}</p>
                    <p className="mt-0.5 text-ink/80">{x.d}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-6 border-t-2 border-ink/15 pt-5 text-[15px] text-ink/80">
              Changed your mind? You can withdraw from <Link href="/participant/applications" className="qa-link">My Applications</Link> while it’s pending.
            </p>
          </aside>
        </div>
      </div>
    </main>
  );
}
