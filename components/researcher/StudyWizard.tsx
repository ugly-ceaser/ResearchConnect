'use client';
import Link from 'next/link';
import { useActionState, useEffect, useMemo, useRef, useState } from 'react';
import { SubmitButton } from '@/components/SubmitButton';
import { FORMAT_LABEL, type StudyFormat } from '@/lib/types';
import { STUDY_LIMITS, STUDY_TYPES, SUBJECTS, type FormState, validateStudy } from '@/lib/validation';

// US08 create / US09 edit, as a 4-step wizard (Log 1: "describe it clearly,
// set who can take part, and publish it with confidence").
//   1 About · 2 Who can take part · 3 Session details · 4 Review & publish
// - Every answer lives in state and is sent as hidden inputs, so moving
//   between steps never loses anything and the server gets the whole study.
// - "Next" checks the current step with the same rules as the server
//   (validateStudy) and moves focus to the first problem (US03).
// - The review step shows the study the way students will see it, with an
//   Edit link for each part. "Save draft" works from any step.
// - Leaving with unsaved changes asks first.

export interface WizardInitial {
  title?: string; description?: string; department?: string; study_type?: string; intended_audience?: string;
  participants_needed?: string; format?: string; duration_minutes?: string; compensation?: string;
  /** yyyy-mm-dd */
  deadline?: string; eligibility?: string[];
}
type Key = Exclude<keyof WizardInitial, 'eligibility'>;
type Vals = Record<Key, string>;

const EMPTY: Vals = {
  title: '', description: '', department: '', study_type: '', intended_audience: '', participants_needed: '',
  format: '', duration_minutes: '', compensation: '', deadline: '',
};
const STEP_FIELDS = [
  ['title', 'description', 'department', 'study_type'],
  ['elig', 'intended_audience', 'participants_needed'],
  ['format', 'duration_minutes', 'compensation', 'deadline'],
] as const;
const SUGGESTED = ['Aged 18 or over', 'Current university student', 'Undergraduate students', 'Postgraduate students', 'Fluent in English'];
const DURATIONS = ['15', '30', '45', '60'];
const FORMATS: [StudyFormat, string][] = [
  ['in_person', 'Come to a set place on campus.'],
  ['online', 'Take part from anywhere.'],
  ['hybrid', 'A mix of online and in person.'],
];
const dmy = (iso: string) => (iso ? iso.split('-').reverse().join('/') : '');
const prettyDate = (iso: string) =>
  iso ? new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

export function StudyWizard({ action, mode, initial, cancelHref, today }: {
  action: (s: FormState, f: FormData) => Promise<FormState>;
  /** create = new study; draft = editing a draft; live = editing a published/closed study */
  mode: 'create' | 'draft' | 'live';
  initial?: WizardInitial;
  cancelHref: string;
  /** yyyy-mm-dd from the server, used as the earliest deadline */
  today: string;
}) {
  const [state, formAction] = useActionState<FormState, FormData>(action, {});
  const start = useMemo(() => ({ ...EMPTY, ...Object.fromEntries(Object.entries(initial ?? {}).filter(([k]) => k !== 'eligibility')) }) as Vals, [initial]);
  const [vals, setVals] = useState<Vals>(start);
  const [elig, setElig] = useState<string[]>(initial?.eligibility ?? []);
  const [draft, setDraft] = useState('');
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [reached, setReached] = useState(mode === 'create' ? 0 : 3);

  const heading = useRef<HTMLHeadingElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const submitting = useRef(false);
  const firstRender = useRef(true);

  const live = mode === 'live';
  const requireFuture = !live;
  const set = (k: Key) => (v: string) => {
    setVals((p) => ({ ...p, [k]: v }));
    if (errors[k]) setErrors((p) => { const n = { ...p }; delete n[k]; return n; });
  };
  const serverVals = () => ({ ...vals, deadline: dmy(vals.deadline) });
  const dirty = JSON.stringify([vals, elig]) !== JSON.stringify([start, initial?.eligibility ?? []]);

  const steps = [
    { short: 'About', title: 'About the study', sub: 'What is it, and why should students take part?' },
    { short: 'Who', title: 'Who can take part', sub: 'Clear criteria help the right students apply.' },
    { short: 'Session', title: 'Session details', sub: 'How it runs, how long it takes, and when applications close.' },
    { short: 'Review', title: live ? 'Review your changes' : 'Review and publish', sub: 'This is how students will see your study.' },
  ];

  // Errors for one step (or every step), using the server's own rules.
  const check = (i?: number) => {
    const all = validateStudy(serverVals(), elig, true, requireFuture);
    const keys = i === undefined ? STEP_FIELDS.flat() : STEP_FIELDS[i];
    return Object.fromEntries(Object.entries(all).filter(([k]) => (keys as readonly string[]).includes(k)));
  };
  const stepOf = (key: string) => STEP_FIELDS.findIndex((f) => (f as readonly string[]).includes(key));

  const focusFirstError = () => requestAnimationFrame(() => {
    const el = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (!el) return;
    window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 160), behavior: 'smooth' });
    el.focus({ preventScroll: true });
  });

  const go = (i: number) => {
    // Going back is always allowed; going forward needs the steps before it.
    for (let s = 0; s < Math.min(i, 3); s++) {
      if (s < i) {
        const e = check(s);
        if (Object.keys(e).length) { setErrors(e); setStep(s); focusFirstError(); return; }
      }
    }
    setErrors({});
    setStep(i);
    setReached((r) => Math.max(r, i));
  };

  // Server errors (e.g. a deadline that passed meanwhile): open the step that has the first one.
  useEffect(() => {
    if (!state.errors || !Object.keys(state.errors).length) return;
    setErrors(state.errors);
    const first = Object.keys(state.errors).map(stepOf).filter((n) => n >= 0).sort()[0];
    if (first !== undefined) setStep(first);
    focusFirstError();
    submitting.current = false;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  useEffect(() => { if (state.message) submitting.current = false; }, [state]);

  // New step: move focus to its heading and bring the top of the wizard into view.
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    const y = (top.current?.getBoundingClientRect().top ?? 0) + window.scrollY - 110;
    if (window.scrollY > y) window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  // Unsaved changes: ask before closing the tab, reloading, or following any
  // link in the app (header, tabs, back links), since in-app navigation does
  // not fire beforeunload.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty && !submitting.current) e.preventDefault(); };
    const onClick = (e: MouseEvent) => {
      if (!dirty || submitting.current || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as HTMLElement).closest('a');
      if (!a || a.target === '_blank') return;
      if (!window.confirm('Leave without saving? Your changes will be lost.')) { e.preventDefault(); e.stopPropagation(); }
    };
    window.addEventListener('beforeunload', warn);
    document.addEventListener('click', onClick, true);
    return () => { window.removeEventListener('beforeunload', warn); document.removeEventListener('click', onClick, true); };
  }, [dirty]);

  const addCriterion = (text: string) => {
    const t = text.trim().replace(/\s+/g, ' ');
    if (!t) return;
    if (t.length > STUDY_LIMITS.criterion) { setErrors((p) => ({ ...p, elig: `Keep each criterion under ${STUDY_LIMITS.criterion} characters.` })); return; }
    if (elig.length >= STUDY_LIMITS.criteria) { setErrors((p) => ({ ...p, elig: `Use at most ${STUDY_LIMITS.criteria} criteria. Combine similar ones.` })); return; }
    if (!elig.some((c) => c.toLowerCase() === t.toLowerCase())) setElig((p) => [...p, t]);
    setDraft('');
    setErrors((p) => { const n = { ...p }; delete n.elig; return n; });
  };

  // Enter moves to the next step instead of submitting (the first submit
  // button would otherwise be "Save draft").
  const onKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    const t = e.target as HTMLElement;
    if (e.key !== 'Enter' || t.tagName === 'TEXTAREA' || t.tagName === 'BUTTON') return;
    e.preventDefault();
    if (t.id === 'crit') addCriterion(draft);
    else if (step < 3) go(step + 1);
  };

  // Draft: only a title is needed. Publish/save: everything.
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    const intent = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value;
    const all = intent === 'draft' ? validateStudy(serverVals(), elig, false, false) : check();
    if (Object.keys(all).length) {
      e.preventDefault();
      setErrors(all);
      const first = Object.keys(all).map(stepOf).filter((n) => n >= 0).sort()[0] ?? 0;
      setStep(first);
      focusFirstError();
      return;
    }
    submitting.current = true;
  };

  const errCount = Object.keys(errors).length;
  const pct = Math.round(((step + 1) / 4) * 100);

  return (
    <div ref={top} className="grid items-start gap-6 lg:grid-cols-[1fr_340px] lg:gap-8">
      <form ref={formRef} action={formAction} onSubmit={onSubmit} onKeyDown={onKeyDown} noValidate
        className="pop-form pop-card min-w-0 bg-white p-5 sm:p-7 md:p-9">
        {/* Everything the server reads, whatever step is showing. */}
        {(Object.keys(EMPTY) as Key[]).map((k) => (
          <input suppressHydrationWarning key={k} type="hidden" name={k} value={k === 'deadline' ? dmy(vals.deadline) : vals[k]} />
        ))}
        {elig.map((c) => <input suppressHydrationWarning key={c} type="hidden" name="elig" value={c} />)}

        {/* Stepper */}
        <nav aria-label="Study form steps">
          <ol className="hidden grid-cols-4 gap-2 sm:grid">
            {steps.map((s, i) => {
              const current = i === step;
              const can = i <= Math.max(reached, step);
              const done = i < 3 && !current && can && Object.keys(check(i)).length === 0;
              return (
                <li key={s.short}>
                  <button suppressHydrationWarning type="button" onClick={() => can && go(i)} disabled={!can}
                    aria-current={current ? 'step' : undefined}
                    className={`flex w-full items-center gap-2.5 rounded-full border-2 px-2.5 py-1.5 text-left text-[15px] font-bold transition-colors disabled:cursor-not-allowed md:text-[16px] ${
                      current ? 'border-ink bg-ink text-cream' : can ? 'border-ink bg-white hover:bg-lav' : 'border-ink/25 bg-page text-ink/45'}`}>
                    <span aria-hidden className={`grid h-7 w-7 flex-none place-items-center rounded-full border-2 text-[13px] font-black ${
                      current ? 'border-cream bg-cream text-ink' : done ? 'border-ink bg-btn text-cream' : 'border-current'}`}>
                      {done && !current ? '✓' : i + 1}
                    </span>
                    <span className="truncate">{s.short}</span>
                    <span className="sr-only">{current ? ' (current step)' : done ? ' (done)' : ''}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          <p className="flex items-baseline justify-between gap-3 text-[16px] font-bold sm:mt-4">
            <span>Step {step + 1} of 4<span className="text-muted sm:hidden"> · {steps[step].short}</span></span>
            <span className="text-muted">{pct}%</span>
          </p>
          <div aria-hidden className="mt-2 h-3 overflow-hidden rounded-full border-2 border-ink bg-page">
            <div className="h-full rounded-full bg-btn transition-[width] duration-500 ease-out" style={{ width: `${pct}%` }} />
          </div>
        </nav>

        <div key={step} className="slide-in mt-8">
          <h2 ref={heading} tabIndex={-1} className="text-[clamp(26px,2.6vw,34px)] font-black leading-tight tracking-tight outline-none">
            {steps[step].title}
          </h2>
          <p className="mt-1 text-[17px] text-muted">{steps[step].sub}</p>

          {state.message && (
            <p role="alert" className="mt-6 rounded-ctl border-2 border-danger bg-white p-4 text-[17px] font-medium shadow-[4px_4px_0_#C62828]">{state.message}</p>
          )}
          {errCount > 0 && step === 3 && (
            <p role="alert" className="err mt-6">Some details need fixing before you can {live ? 'save' : 'publish'}.</p>
          )}

          <div className="mt-7">
            {step === 0 && (
              <>
                <TextField id="title" label="Study title" required value={vals.title} onChange={set('title')} error={errors.title}
                  placeholder="e.g. Sleep patterns and exam performance" max={STUDY_LIMITS.title}
                  hint="Short and specific. Students see this first." />
                <div className={`field ${errors.description ? 'bad' : ''}`}>
                  <label htmlFor="description" className="req">Description</label>
                  <textarea suppressHydrationWarning id="description" rows={7} value={vals.description} onChange={(e) => set('description')(e.target.value)}
                    placeholder="In plain language: what will participants do, and why does the study matter?"
                    aria-invalid={errors.description ? true : undefined} aria-describedby="description-hint description-err" />
                  <Counter id="description-hint" n={vals.description.length} max={STUDY_LIMITS.description}
                    text="Avoid jargon. Mention anything participants need to bring or prepare." />
                  {errors.description && <p id="description-err" role="alert" className="err">{errors.description}</p>}
                </div>
                <div className="grid gap-x-5 sm:grid-cols-2">
                  <Select id="department" label="Subject area" value={vals.department} onChange={set('department')}
                    options={[...SUBJECTS, ...(vals.department && !(SUBJECTS as readonly string[]).includes(vals.department) ? [vals.department] : [])]}
                    hint="Students filter by this." />
                  <Select id="study_type" label="Study type" value={vals.study_type} onChange={set('study_type')}
                    options={[...STUDY_TYPES]} hint="Students filter by this too." />
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <div className={`field ${errors.elig ? 'bad' : ''}`}>
                  <label htmlFor="crit" className="req">Eligibility criteria</label>
                  <p id="crit-hint" className="-mt-1 mb-3 text-[16px] text-muted">Add one requirement at a time. Students see these as a checklist.</p>
                  <div className="flex gap-3">
                    <input suppressHydrationWarning id="crit" className="input" value={draft} onChange={(e) => setDraft(e.target.value)}
                      placeholder="e.g. Aged 18 or over" maxLength={STUDY_LIMITS.criterion + 20}
                      aria-invalid={errors.elig ? true : undefined} aria-describedby="crit-hint elig-err" />
                    <button suppressHydrationWarning type="button" className="btn p pop flex-none !min-h-[56px] !px-5 !text-[18px]" onClick={() => addCriterion(draft)}>
                      Add
                    </button>
                  </div>
                  {errors.elig && <p id="elig-err" role="alert" className="err">{errors.elig}</p>}

                  {elig.length > 0 ? (
                    <ul aria-label="Added criteria" className="mt-4 grid gap-2.5">
                      {elig.map((c) => (
                        <li key={c} className="slide-in flex items-center gap-3 rounded-ctl border-2 border-ink bg-lav py-2 pl-4 pr-2 text-[17px] font-medium">
                          <span aria-hidden className="font-black text-btn">✓</span>
                          <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{c}</span>
                          <button suppressHydrationWarning type="button" aria-label={`Remove “${c}”`} onClick={() => setElig(elig.filter((x) => x !== c))}
                            className="grid h-9 w-9 flex-none place-items-center rounded-full text-[18px] font-bold hover:bg-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-brand">✕</button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-4 rounded-ctl border-2 border-dashed border-ink/30 bg-page p-4 text-[16px] text-muted">No criteria yet. Add at least one.</p>
                  )}

                  {SUGGESTED.some((s) => !elig.includes(s)) && (
                    <div className="mt-4">
                      <p className="mb-2 text-[15px] font-bold text-muted">Common ones:</p>
                      <div className="flex flex-wrap gap-2">
                        {SUGGESTED.filter((s) => !elig.includes(s)).map((s) => (
                          <button suppressHydrationWarning key={s} type="button" className="chip" onClick={() => addCriterion(s)}>
                            <span aria-hidden>+</span> {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <div className="grid gap-x-5 sm:grid-cols-2">
                  <TextField id="participants_needed" label="Participants needed" required type="number" inputMode="numeric"
                    value={vals.participants_needed} onChange={set('participants_needed')} error={errors.participants_needed}
                    placeholder="e.g. 20" hint="Used to track progress, e.g. “12 of 20 accepted”." />
                  <TextField id="intended_audience" label="Intended audience" value={vals.intended_audience} onChange={set('intended_audience')}
                    placeholder="e.g. First-year students" hint="Optional. Who you most hope to reach." />
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <fieldset className={`field ${errors.format ? 'bad' : ''}`} aria-describedby={errors.format ? 'format-err' : undefined}>
                  <legend className="req mb-3 text-[19px] font-bold">Format</legend>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {FORMATS.map(([val, desc]) => (
                      <label key={val} className="block">
                        <input suppressHydrationWarning type="radio" name="format_choice" value={val} checked={vals.format === val}
                          onChange={() => set('format')(val)} className="peer sr-only" aria-invalid={errors.format ? true : undefined} />
                        <span className="role-tile">
                          <span className="flex items-center justify-between gap-3">
                            <span className="text-[19px] font-black tracking-tight">{FORMAT_LABEL[val]}</span>
                            <span aria-hidden className="dot grid h-6 w-6 flex-none place-items-center rounded-full border-2 border-current" />
                          </span>
                          <span className="desc mt-1 block text-[15px] leading-snug text-muted">{desc}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                  {errors.format && <p id="format-err" role="alert" className="err">{errors.format}</p>}
                </fieldset>

                <div className="grid gap-x-5 sm:grid-cols-2">
                  <div className={`field ${errors.duration_minutes ? 'bad' : ''}`}>
                    <label htmlFor="duration_minutes" className="req">Session length (minutes)</label>
                    <input suppressHydrationWarning id="duration_minutes" className="input" type="number" inputMode="numeric" min={1} value={vals.duration_minutes}
                      onChange={(e) => set('duration_minutes')(e.target.value)} placeholder="e.g. 30"
                      aria-invalid={errors.duration_minutes ? true : undefined} aria-describedby="duration-err" />
                    <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-label="Quick picks">
                      {DURATIONS.map((d) => (
                        <button suppressHydrationWarning key={d} type="button" className="chip" aria-pressed={vals.duration_minutes === d} onClick={() => set('duration_minutes')(d)}>
                          {d} min
                        </button>
                      ))}
                    </div>
                    {errors.duration_minutes && <p id="duration-err" role="alert" className="err">{errors.duration_minutes}</p>}
                  </div>
                  <div className={`field ${errors.deadline ? 'bad' : ''}`}>
                    <label htmlFor="deadline" className="req">Application deadline</label>
                    <input suppressHydrationWarning id="deadline" className="input" type="date" min={requireFuture ? today : undefined} value={vals.deadline}
                      onChange={(e) => set('deadline')(e.target.value)}
                      aria-invalid={errors.deadline ? true : undefined} aria-describedby="deadline-hint deadline-err" />
                    <p id="deadline-hint" className="mt-1.5 text-[15px] text-muted">The last day students can apply.</p>
                    {errors.deadline && <p id="deadline-err" role="alert" className="err">{errors.deadline}</p>}
                  </div>
                </div>
                <TextField id="compensation" label="Compensation" value={vals.compensation} onChange={set('compensation')}
                  placeholder="e.g. £10 Amazon voucher" hint="Optional. Leave empty if there is none." />
              </>
            )}

            {step === 3 && <Review vals={vals} elig={elig} errors={errors} onEdit={go} />}
          </div>
        </div>

        {/* Actions */}
        <div className="mt-8 flex flex-col-reverse gap-3 border-t-2 border-ink/10 pt-6 sm:flex-row sm:items-center">
          {live ? (
            <Link href={cancelHref} className="text-center text-[17px] font-bold text-brand underline decoration-2 underline-offset-4 hover:text-btn sm:mr-auto">
              Cancel
            </Link>
          ) : (
            <SubmitButton name="intent" value="draft" className="btn o pop !min-h-[52px] !px-5 !text-[18px] sm:mr-auto">Save draft</SubmitButton>
          )}
          <div className="flex gap-3">
            {step > 0 && (
              <button suppressHydrationWarning type="button" onClick={() => go(step - 1)} className="btn o pop flex-none !min-h-[52px] !px-4 !text-[18px] sm:!px-5">
                <span aria-hidden className="mr-1.5">←</span>Back
              </button>
            )}
            {step < 3 ? (
              <button suppressHydrationWarning type="button" onClick={() => go(step + 1)} className="btn p pop flex-1 whitespace-nowrap !min-h-[52px] !px-5 !text-[18px] sm:flex-none sm:!px-6">
                Next<span className="hidden sm:inline">: {steps[step + 1].short}</span><span aria-hidden className="ml-1.5">→</span>
              </button>
            ) : (
              <SubmitButton name="intent" value={live ? 'save' : 'publish'} className="btn p pop flex-1 whitespace-nowrap !min-h-[52px] !px-5 !text-[18px] sm:flex-none sm:!px-6">
                {live ? 'Save changes' : 'Publish study'}
              </SubmitButton>
            )}
          </div>
        </div>
        {!live && step === 3 && (
          <p className="mt-3 text-[15px] text-muted sm:text-right">Publishing makes it visible in Browse Studies. You can edit or close it later.</p>
        )}
      </form>

      {/* Desktop side panel: live preview + help for the current step. */}
      <aside className="hidden lg:sticky lg:top-28 lg:grid lg:gap-6" aria-label="Preview">
        <div className="rounded-card border-2 border-ink bg-lav p-6 shadow-[6px_6px_0_#272331]">
          <span className="sticker rotate-[-2deg] bg-white">Live preview</span>
          <MiniCard vals={vals} elig={elig} />
          <p className="mt-3 text-[14px] text-ink/70">Updates as you type. This is roughly how your study appears in Browse Studies.</p>
        </div>
        <div className="rounded-card border-2 border-ink bg-cream p-6">
          <p className="text-[15px] font-black uppercase tracking-wide text-btn">Tip</p>
          <p className="mt-2 text-[16px] leading-relaxed">{[
            'Lead with what students will actually do. A clear title and description get more of the right applicants.',
            'Write criteria students can check themselves, like “Aged 18 or over”. Vague ones lead to unsuitable applications.',
            'Give yourself time to review applications before the deadline. You can close the study early once it’s full.',
            live ? 'Changes show to students as soon as you save.' : 'Check the preview. After publishing you can still edit, or close the study when recruitment ends.',
          ][step]}</p>
        </div>
      </aside>
    </div>
  );
}

// ---- pieces -----------------------------------------------------------------

function TextField({ id, label, value, onChange, error, required, placeholder, hint, max, type = 'text', inputMode }: {
  id: string; label: string; value: string; onChange: (v: string) => void; error?: string; required?: boolean;
  placeholder?: string; hint?: string; max?: number; type?: string; inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
}) {
  return (
    <div className={`field ${error ? 'bad' : ''}`}>
      <label htmlFor={id} className={required ? 'req' : ''}>{label}</label>
      <input suppressHydrationWarning id={id} className="input" type={type} inputMode={inputMode} min={type === 'number' ? 1 : undefined}
        value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        aria-invalid={error ? true : undefined} aria-describedby={`${id}-hint ${id}-err`} />
      {max ? <Counter id={`${id}-hint`} n={value.length} max={max} text={hint} /> : hint && <p id={`${id}-hint`} className="mt-1.5 text-[15px] text-muted">{hint}</p>}
      {error && <p id={`${id}-err`} role="alert" className="err">{error}</p>}
    </div>
  );
}

function Counter({ id, n, max, text }: { id: string; n: number; max: number; text?: string }) {
  const over = n > max;
  return (
    <p id={id} className="mt-1.5 flex justify-between gap-4 text-[15px] text-muted">
      <span>{text}</span>
      <span className={`flex-none tabular-nums ${over ? 'font-bold text-danger' : ''}`}>{n}/{max}{over ? ' (too long)' : ''}</span>
    </p>
  );
}

function Select({ id, label, value, onChange, options, hint }: {
  id: string; label: string; value: string; onChange: (v: string) => void; options: string[]; hint?: string;
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label} <span className="font-medium text-muted">(optional)</span></label>
      <select suppressHydrationWarning id={id} value={value} onChange={(e) => onChange(e.target.value)} aria-describedby={hint ? `${id}-hint` : undefined}>
        <option value="">Choose…</option>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-[15px] text-muted">{hint}</p>}
    </div>
  );
}

const facts = (v: Vals) => [
  v.format ? FORMAT_LABEL[v.format as StudyFormat] : null,
  v.duration_minutes ? `${v.duration_minutes} min` : null,
  v.compensation || null,
].filter(Boolean) as string[];

function MiniCard({ vals, elig }: { vals: Vals; elig: string[] }) {
  return (
    <div className="mt-4 rounded-[20px] border-2 border-ink bg-white p-5">
      <div className="flex flex-wrap gap-1.5">
        {vals.department && <span className="pill !px-3 !text-[14px] bg-lav">{vals.department}</span>}
        {vals.study_type && <span className="pill !px-3 !text-[14px] border-ink/60">{vals.study_type}</span>}
      </div>
      <p className={`mt-2 text-[20px] font-black leading-snug tracking-tight [overflow-wrap:anywhere] ${vals.title ? '' : 'text-ink/35'}`}>
        {vals.title || 'Your study title'}
      </p>
      <p className={`mt-1.5 line-clamp-3 text-[15px] leading-snug ${vals.description ? 'text-ink/80' : 'text-ink/35'}`}>
        {vals.description || 'Your description will appear here.'}
      </p>
      <p className="mt-3 text-[14px] font-bold text-muted">{facts(vals).join(' · ') || 'Format · length'}</p>
      <p className="mt-1 text-[14px] text-muted">
        {elig.length ? `${elig.length} eligibility criteri${elig.length === 1 ? 'on' : 'a'}` : 'No criteria yet'}
        {vals.deadline && <> · Apply by {prettyDate(vals.deadline)}</>}
      </p>
    </div>
  );
}

function Review({ vals, elig, errors, onEdit }: { vals: Vals; elig: string[]; errors: Record<string, string>; onEdit: (i: number) => void }) {
  const Section = ({ i, title, children }: { i: number; title: string; children: React.ReactNode }) => {
    const bad = STEP_FIELDS[i].some((k) => errors[k]);
    return (
      <section className={`rounded-[20px] border-2 p-5 ${bad ? 'border-danger shadow-[4px_4px_0_#C62828]' : 'border-ink'}`}>
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-[17px] font-black uppercase tracking-wide text-btn">{title}</h3>
          <button suppressHydrationWarning type="button" onClick={() => onEdit(i)} className="chip !min-h-[36px]">
            Edit<span className="sr-only"> {title}</span>
          </button>
        </div>
        {bad && <p className="err">This part needs fixing.</p>}
        <div className="mt-3">{children}</div>
      </section>
    );
  };
  const rows: [string, string][] = [
    ['Format', vals.format ? FORMAT_LABEL[vals.format as StudyFormat] : '—'],
    ['Session length', vals.duration_minutes ? `${vals.duration_minutes} minutes` : '—'],
    ['Apply by', prettyDate(vals.deadline) || '—'],
    ['Compensation', vals.compensation || 'None'],
  ];
  return (
    <div className="grid gap-4">
      <Section i={0} title="About">
        <div className="flex flex-wrap gap-2">
          {vals.department && <span className="pill bg-lav">{vals.department}</span>}
          {vals.study_type && <span className="pill border-ink/60">{vals.study_type}</span>}
        </div>
        <p className="mt-2 text-[24px] font-black leading-tight tracking-tight [overflow-wrap:anywhere]">{vals.title || '—'}</p>
        <p className="mt-2 whitespace-pre-line text-[17px] leading-relaxed [overflow-wrap:anywhere]">{vals.description || '—'}</p>
      </Section>
      <Section i={1} title="Who can take part">
        {elig.length ? (
          <ul className="grid gap-2">
            {elig.map((c) => <li key={c} className="flex gap-2.5 text-[17px]"><span aria-hidden className="font-black text-btn">✓</span>{c}</li>)}
          </ul>
        ) : <p className="text-[17px] text-muted">No criteria added.</p>}
        <p className="mt-3 text-[16px] text-muted">
          {vals.participants_needed ? `${vals.participants_needed} participants needed` : 'Participants needed: —'}
          {vals.intended_audience && <> · Aimed at {vals.intended_audience}</>}
        </p>
      </Section>
      <Section i={2} title="Session details">
        <dl className="grid grid-cols-2 gap-4">
          {rows.map(([k, v]) => (
            <div key={k}><dt className="text-[15px] text-muted">{k}</dt><dd className="text-[18px] font-bold">{v}</dd></div>
          ))}
        </dl>
      </Section>
    </div>
  );
}
