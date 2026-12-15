'use client';
import Link from 'next/link';
import { startTransition, useActionState, useEffect, useRef, useState } from 'react';
import { sendUsability } from '@/app/actions/usability';
import { StepNum as Num } from '@/components/StepNum';
import { DEVICES, EASE, FACULTIES, GROUPS, LEVELS, LIMITS, MODES, OUTCOMES, TASKS, type Group } from '@/lib/usability';
import type { FormState } from '@/lib/validation';

type V = Record<string, string>;
const d = (ms: number) => ({ '--d': `${ms}ms` }) as React.CSSProperties;

// Anonymous usability test form, laid out like Contact Us: sticker + heading,
// then the main card beside a lavender side panel. Every field is controlled,
// so answers survive a failed submit (React resets uncontrolled fields after
// every action), and the form is sent from onSubmit rather than the action
// prop, so React does not reset the radio buttons and selects on screen.
export function TestingForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(sendUsability, {});
  const [v, setV] = useState<V>({});
  const [dismissed, setDismissed] = useState<FormState | null>(null);
  const sent = Boolean(state.ok) && state !== dismissed;
  const e = state.errors ?? {};
  const set = (k: string, val: string) => setV((o) => ({ ...o, [k]: val }));
  const group = (v.group as Group) || null;
  const tasks = group ? TASKS[group] : [];
  const formRef = useRef<HTMLFormElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);
  const errCount = Object.keys(e).length;

  useEffect(() => {
    if (state.ok) { doneRef.current?.focus(); window.scrollTo({ top: 0 }); return; }
    if (state.errors) formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state]);

  const again = () => { setDismissed(state); setV({}); window.scrollTo({ top: 0 }); };

  // A group of large selectable tiles (radio buttons), as on Contact Us.
  const tiles_ = ({ name, options, cols = 'sm:grid-cols-2' }: { name: string; options: readonly { value: string; desc: string }[]; cols?: string }) => (
    <div className={`grid gap-3 ${cols}`}>
      {options.map((o, i) => (
        <label key={o.value} className="block">
          <input suppressHydrationWarning type="radio" name={name} value={o.value} checked={v[name] === o.value}
            onChange={() => set(name, o.value)} aria-invalid={e[name] && i === 0 ? true : undefined} className="peer sr-only" />
          <span className="role-tile">
            <span className="flex items-center justify-between gap-3">
              <span className="text-[17px] font-black leading-snug tracking-tight">{o.value}</span>
              <span aria-hidden className="dot grid h-6 w-6 flex-none place-items-center rounded-full border-2 border-current" />
            </span>
            <span className="desc mt-1 block text-[15px] leading-snug text-muted">{o.desc}</span>
          </span>
        </label>
      ))}
    </div>
  );

  // A row of small pills for the 1-5 ease ratings (optional).
  const pills_ = ({ name, label }: { name: string; label: string }) => (
    <fieldset className="mt-5">
      <legend className="mb-2 text-[16px] font-bold">{label} <span className="font-normal text-muted">(optional)</span></legend>
      <div className="flex flex-wrap gap-2">
        {EASE.map((x) => (
          <label key={x}>
            <input suppressHydrationWarning type="radio" name={name} value={x} checked={v[name] === x}
              onChange={() => set(name, x)} className="peer sr-only" />
            <span className="inline-flex min-h-[44px] cursor-pointer items-center rounded-full border-2 border-ink bg-white px-4 text-[15px] font-bold transition-colors hover:bg-lav peer-checked:bg-btn peer-checked:text-cream peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand">
              {x}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );

  const err_ = ({ k }: { k: string }) => (e[k] ? <p id={`${k}-err`} role="alert" className="err">{e[k]}</p> : null);

  const select_ = ({ name, label, options }: { name: string; label: string; options: readonly string[] }) => (
    <div className={`field !mb-0 ${e[name] ? 'bad' : ''}`}>
      <label htmlFor={name} className="req">{label}</label>
      <select suppressHydrationWarning id={name} name={name} value={v[name] ?? ''} onChange={(ev) => set(name, ev.target.value)}
        aria-invalid={e[name] ? true : undefined} aria-describedby={e[name] ? `${name}-err` : undefined}>
        <option value="" disabled>Choose one</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      {err_({ k: name })}
    </div>
  );

  const text_ = ({ name, label, hint, max, rows = 3 }: { name: string; label: string; hint: string; max: number; rows?: number }) => (
    <div className={`field !mb-0 mt-5 ${e[name] ? 'bad' : ''}`}>
      <label htmlFor={name}>{label} <span className="font-normal text-muted">(optional)</span></label>
      <textarea suppressHydrationWarning id={name} name={name} rows={rows} maxLength={max} value={v[name] ?? ''}
        onChange={(ev) => set(name, ev.target.value)} placeholder={hint}
        aria-invalid={e[name] ? true : undefined} aria-describedby={e[name] ? `${name}-err` : undefined}
        className="!min-h-0 py-3" />
      {err_({ k: name })}
    </div>
  );

  return (
    <main className="dot-grid min-h-screen">
      <div className="mx-auto max-w-[1284px] px-4 pb-32 pt-8 md:px-6 md:pt-12">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="rise">
            <span className="sticker rotate-[-2deg] bg-cream">Usability test</span>
            <h1 className="mt-4 text-[clamp(36px,4.6vw,60px)] font-black leading-[1] tracking-[-0.04em]">Help us test <span className="text-brand">ResearchConnect</span></h1>
            <p className="mt-3 max-w-[680px] text-[clamp(17px,1.6vw,20px)] text-ink/80">We’re a student team at Northumbria University. Try a few tasks on the site, then tell us how each one went. It’s anonymous: we never ask for your name or email.</p>
          </div>
          <p className="rise flex items-center gap-3 rounded-full border-2 border-ink bg-white py-2 pl-2 pr-5 shadow-[4px_4px_0_#272331]" style={d(80)}>
            <span aria-hidden className="grid h-11 w-11 place-items-center rounded-full border-2 border-ink bg-lav text-[20px]">⏱</span>
            <span className="leading-tight">
              <span className="block text-[14px] font-bold text-muted">Takes about</span>
              <span className="block text-[19px] font-black tracking-tight">15 minutes</span>
            </span>
          </p>
        </div>

        <div className="mt-10 grid items-start gap-6 lg:grid-cols-[1fr_380px] lg:gap-8">
          {sent ? (
            <section aria-labelledby="sent-h" className="rise pop-card bg-white p-5 md:p-8">
              <span aria-hidden className="grid h-14 w-14 place-items-center rounded-full border-2 border-ink bg-btn text-[26px] font-black text-cream shadow-[3px_3px_0_#272331]">✓</span>
              <h2 id="sent-h" ref={doneRef} tabIndex={-1} className="mt-5 text-[clamp(26px,2.6vw,34px)] font-black leading-tight tracking-tight outline-none">Thank you, your answers are saved</h2>
              <p className="mt-2 text-[18px] leading-relaxed">They’re stored without your name or email. We’ll use them to find what’s confusing and fix it, then test again.</p>
              <div className="mt-7 flex flex-col gap-3 border-t-2 border-ink/10 pt-6 sm:flex-row">
                <Link href="/" className="btn p sm pop">Back to the home page</Link>
                <button suppressHydrationWarning type="button" onClick={again} className="btn o sm pop">Send another response</button>
              </div>
            </section>
          ) : (
            <form ref={formRef} noValidate
              onSubmit={(ev) => { ev.preventDefault(); const fd = new FormData(ev.currentTarget); startTransition(() => action(fd)); }} aria-labelledby="form-h"
              className="rise pop-form pop-card min-w-0 bg-white p-5 sm:p-7 md:p-8" style={d(150)}>
              <h2 id="form-h" className="text-[clamp(24px,2.4vw,32px)] font-black tracking-tight">Your answers</h2>
              <p className="mt-1 text-[17px] text-muted">Parts marked with a star are needed.</p>

              {state.message && (
                <p role="alert" className="mt-6 rounded-ctl border-2 border-danger bg-white p-4 text-[17px] font-medium shadow-[4px_4px_0_#C62828]">{state.message}</p>
              )}
              {errCount > 0 && !state.message && (
                <p role="alert" className="mt-6 rounded-ctl border-2 border-danger bg-white p-4 text-[17px] font-medium shadow-[4px_4px_0_#C62828]">
                  {errCount === 1 ? 'One answer needs' : `${errCount} answers need`} a look before you send. They’re marked in red.
                </p>
              )}

              {/* Bots fill every field; people never see this one. */}
              <div aria-hidden className="absolute left-[-9999px] h-px w-px overflow-hidden">
                <label>Leave this empty <input suppressHydrationWarning type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
              </div>

              {/* 1. About you */}
              <section aria-labelledby="s1" className="mt-8">
                <h3 id="s1" className="flex items-center gap-3 text-[21px] font-black tracking-tight"><Num n={1} on={Boolean(group)} />About you</h3>
                <fieldset className={`field !mb-0 mt-5 ${e.group ? 'bad' : ''}`}>
                  <legend className="req mb-3 text-[19px] font-bold">How would you use ResearchConnect?</legend>
                  {tiles_({ name: 'group', options: GROUPS })}
                  {err_({ k: 'group' })}
                </fieldset>
                <div className="mt-6 grid gap-5 md:grid-cols-3">
                  {select_({ name: 'level', label: 'Level of study', options: LEVELS })}
                  {select_({ name: 'faculty', label: 'Faculty', options: FACULTIES })}
                  {select_({ name: 'device', label: 'Device you’re using', options: DEVICES })}
                </div>
                <fieldset className={`field !mb-0 mt-6 ${e.mode ? 'bad' : ''}`}>
                  <legend className="req mb-3 text-[19px] font-bold">Is someone from our team with you?</legend>
                  {tiles_({ name: 'mode', options: MODES })}
                  {err_({ k: 'mode' })}
                </fieldset>
              </section>

              {/* 2. The tasks for the chosen group */}
              <section aria-labelledby="s2" className="mt-10 border-t-2 border-ink/10 pt-8">
                <h3 id="s2" className="flex items-center gap-3 text-[21px] font-black tracking-tight"><Num n={2} on={group !== null && tasks.every((t) => v[`${t.id}_outcome`])} />Try the tasks</h3>
                {!group ? (
                  <p className="mt-4 rounded-[20px] border-2 border-dashed border-ink/40 bg-page p-5 text-[17px] text-muted">Choose how you’d use ResearchConnect above, and your tasks will appear here.</p>
                ) : (
                  <>
                    <p className="mt-3 text-[17px] leading-relaxed text-ink/80">Each link opens the site in a new tab. Try the task there, then come back and tell us how it went. Please think aloud if a team member is with you.</p>
                    {group === 'Researcher' && (
                      <p className="mt-4 rounded-[20px] border-2 border-ink bg-lav p-4 text-[16px] leading-snug">New researcher accounts, including our test accounts, have no studies or applications yet. If a team member is with you, they can sign you in to the demo account for tasks T08 to T10. Otherwise do T11 first, and choose <b>Did not try</b> for any task you can’t do.</p>
                    )}
                    <ol className="mt-6 grid gap-5">
                      {tasks.map((t) => (
                        <li key={t.id} className="rounded-[24px] border-2 border-ink bg-page p-4 sm:p-6">
                          <p className="flex flex-wrap items-center gap-2">
                            <span className="pill border-2 border-ink bg-white !text-[14px] font-black">{t.id}</span>
                            <span className="text-[19px] font-black tracking-tight">{t.title}</span>
                          </p>
                          <p className="mt-2 text-[17px] leading-relaxed">{t.ask}</p>
                          <a href={t.href} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-[44px] items-center text-[17px] font-bold text-brand underline decoration-2 underline-offset-4 hover:text-btn">
                            {t.link} <span aria-hidden className="ml-1">↗</span><span className="sr-only"> (opens in a new tab)</span>
                          </a>
                          <fieldset className={`field !mb-0 mt-4 ${e[`${t.id}_outcome`] ? 'bad' : ''}`}>
                            <legend className="req mb-3 text-[17px] font-bold">How did it go?</legend>
                            {tiles_({ name: `${t.id}_outcome`, options: OUTCOMES, cols: 'grid-cols-1 sm:grid-cols-2' })}
                            {err_({ k: `${t.id}_outcome` })}
                          </fieldset>
                          {pills_({ name: `${t.id}_ease`, label: 'How easy was it?' })}
                          {text_({ name: `${t.id}_comment`, label: 'What was confusing, or what did you expect?', hint: 'For example: I couldn’t see where the filters were.', max: LIMITS.comment })}
                        </li>
                      ))}
                    </ol>
                  </>
                )}
              </section>

              {/* 3. Overall */}
              <section aria-labelledby="s3" className="mt-10 border-t-2 border-ink/10 pt-8">
                <h3 id="s3" className="flex items-center gap-3 text-[21px] font-black tracking-tight"><Num n={3} on={Boolean(v.overall || v.went_well || v.improve)} />Overall</h3>
                {pills_({ name: 'overall', label: 'Overall, how easy was ResearchConnect to use?' })}
                {text_({ name: 'went_well', label: 'What worked well?', hint: 'Anything you liked or found easy.', max: LIMITS.text })}
                {text_({ name: 'improve', label: 'What should we change?', hint: 'The one thing you’d fix first.', max: LIMITS.text })}
              </section>

              {/* 4. Consent and send */}
              <section aria-label="Consent" className="mt-10 border-t-2 border-ink/10 pt-8">
                <div className={`field !mb-0 ${e.consent ? 'bad' : ''}`}>
                  <label className="check">
                    <input suppressHydrationWarning type="checkbox" name="consent" checked={v.consent === 'on'}
                      onChange={(ev) => set('consent', ev.target.checked ? 'on' : '')} aria-invalid={e.consent ? true : undefined} />
                    <span className="box" aria-hidden="true" />
                    <span className="req text-[17px] leading-snug">I’m 18 or over, I study or work at Northumbria University, and I agree that my anonymous answers can be used in the team’s project report.</span>
                  </label>
                  {err_({ k: 'consent' })}
                </div>
                <p className="mt-3 text-[15px] text-muted">Please don’t type your name, student number or email in the comment boxes.</p>
                <div className="mt-6">
                  <button suppressHydrationWarning type="submit" disabled={pending} aria-busy={pending} className="btn p lg pop w-full sm:w-auto">
                    <span className="grid place-items-center [grid-template-areas:'stack']">
                      <span className={`[grid-area:stack] ${pending ? 'invisible' : ''}`}>Send my answers</span>
                      {pending && <span className="busy-dots [grid-area:stack]" aria-hidden><i /><i /><i /></span>}
                    </span>
                    {pending && <span className="sr-only">Please wait</span>}
                  </button>
                </div>
              </section>
            </form>
          )}

          <aside aria-labelledby="how-h" className="rise pop-card bg-lav p-5 md:p-7 lg:sticky lg:top-28" style={d(220)}>
            <h2 id="how-h" className="text-[22px] font-black tracking-tight">How it works</h2>
            <ol className="mt-4 grid gap-4">
              {[
                ['Tell us a little about you', 'Only broad details, like your faculty. Nothing that identifies you.'],
                ['Try each task in a new tab', 'Use the site as you normally would. There are no wrong answers: we’re testing the site, not you.'],
                ['Say how each one went', 'Even “I got stuck” helps. That’s exactly what we need to fix.'],
              ].map(([t, x], i) => (
                <li key={t} className="flex gap-3">
                  <Num n={i + 1} />
                  <span><b className="block text-[17px] leading-snug">{t}</b><span className="text-[15px] leading-snug text-ink/80">{x}</span></span>
                </li>
              ))}
            </ol>
            <p className="mt-6 rounded-[20px] border-2 border-ink bg-white p-4 text-[15px] leading-snug">ResearchConnect is a student project and its studies are fictional. <b>You don’t need to use your own email:</b> ask the team for a ready-made test account. If you’d rather sign up yourself, your email is never linked to your answers here.</p>
          </aside>
        </div>
      </div>
    </main>
  );
}
