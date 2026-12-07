'use client';
import Link from 'next/link';
import { Suspense, useActionState, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { signUp } from '@/app/actions/auth';
import { CheckInbox } from '@/components/auth/CheckInbox';
import { CheckField, Field } from '@/components/Field';
import { SubmitButton } from '@/components/SubmitButton';
import { AuthShell, OrDivider } from '@/components/auth/AuthShell';
import { LEVELS, POSITIONS, SUBJECTS, type FormState } from '@/lib/validation';

// Registration (screen 02/09, RC P02).
// Log 1: the form is split into short groups of fields; the consent checkbox
// and privacy link sit just above the submit button; errors appear next to the
// field. Log 2: labels above fields, a required-field key, a password hint and
// one single form. Privacy information is shown before submitting (US02, R08).
// Each role sees only its own fields: participants give date of birth and study
// background; researchers give position and department. Fields for the other
// role are not rendered, so they are never sent, and the server ignores them
// anyway (app/actions/auth.ts, R07).
// After a successful sign-up the whole card becomes a "Check your inbox" view
// (scrolled into view and focused), because "Confirm email" is on. After a
// failed submit, focus moves to the first field that needs fixing (US03).

const ROLES = [
  { value: 'participant', title: 'Participant', desc: 'Find studies and express interest.' },
  { value: 'researcher', title: 'Researcher', desc: 'Publish studies and review applications.' },
] as const;

// Shown before submitting (US02, R08): in the side panel on desktop, and inside
// the form just above the consent box on mobile, where the panel is hidden.
// With a role, only that role's line is shown; without one (desktop panel,
// which sits outside the form), both are shown.
function PrivacyNote({ className = '', role }: { className?: string; role?: 'participant' | 'researcher' }) {
  const lines = [
    'We use your details to run your account.',
    ...(role !== 'researcher' ? ['Participants: a researcher sees your name, email, course and year only when you apply to their study.'] : []),
    ...(role !== 'participant' ? ['Researchers: you only see applications for your own studies.'] : []),
    'Your role is set when you sign up and cannot be changed later.',
  ];
  return (
    <div className={`rounded-[20px] border-2 border-ink bg-white p-5 md:p-6 ${className}`}>
      <p className="text-[19px] font-black tracking-tight">Before you sign up</p>
      <ul className="mt-3 space-y-3 text-[17px] leading-snug">
        {lines.map((t) => (
          <li key={t} className="flex gap-3">
            <span aria-hidden className="mt-0.5 grid h-6 w-6 flex-none place-items-center rounded-full bg-btn text-[13px] font-bold text-cream">✓</span>
            {t}
          </li>
        ))}
      </ul>
      <Link href="/privacy" className="mt-4 inline-flex items-center gap-2 text-[17px] font-bold text-brand underline decoration-2 underline-offset-4 hover:text-btn">
        Read the privacy information <span aria-hidden>→</span>
      </Link>
    </div>
  );
}

function Group({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <fieldset className="mt-2 border-t-2 border-ink/10 pt-7">
      <legend className="sr-only">{title}</legend>
      <p aria-hidden className="mb-5 flex items-center gap-3 text-[20px] font-black tracking-tight">
        <span className="grid h-9 w-9 place-items-center rounded-full border-2 border-ink bg-lav text-[17px]">{n}</span>
        {title}
      </p>
      {children}
    </fieldset>
  );
}

function SelectField({ label, name, options, required, defaultValue, error }: {
  label: string; name: string; options: readonly string[]; required?: boolean; defaultValue?: string; error?: string;
}) {
  return (
    <div className={`field ${error ? 'bad' : ''}`}>
      <label htmlFor={name} className={required ? 'req' : ''}>{label}</label>
      <select suppressHydrationWarning id={name} name={name} defaultValue={defaultValue ?? ''}
        aria-invalid={error ? true : undefined} aria-describedby={error ? `${name}-err` : undefined}>
        <option value="">Select</option>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
      {error && <p id={`${name}-err`} role="alert" className="err">{error}</p>}
    </div>
  );
}

function RegisterCard() {
  const [state, action] = useActionState<FormState, FormData>(signUp, {});
  const formRef = useRef<HTMLFormElement>(null);

  // A failed submit: bring the first problem into view and focus it.
  useEffect(() => {
    if (state.ok || (!state.errors && !state.message)) return;
    const form = formRef.current;
    const target = form?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? form?.querySelector<HTMLElement>('[data-form-message]');
    if (!target) return;
    const y = target.getBoundingClientRect().top + window.scrollY - window.innerHeight / 3;
    window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    target.focus({ preventScroll: true });
  }, [state]);

  if (state.ok) return <CheckInbox email={state.values?.email ?? ''} />;

  return (
    <>
      <h1 className="text-[clamp(30px,2.6vw,36px)] leading-tight font-black tracking-tight">Create your account</h1>
      <p className="mb-7 mt-1 text-[17px] text-muted">
        Fields marked with a red star <span className="req" aria-hidden /> are required.
      </p>
      <Form state={state} action={action} formRef={formRef} />
      <OrDivider />
      <Link href="/login" className="btn o lg pop w-full !px-4 !text-[19px] sm:!px-9 sm:!text-[25px]">Log in with an existing account</Link>
    </>
  );
}

function Form({ state, action, formRef }: {
  state: FormState; action: (fd: FormData) => void; formRef: React.RefObject<HTMLFormElement | null>;
}) {
  const e = state.errors ?? {};
  const v = state.values ?? {};
  const params = useSearchParams();
  const [role, setRole] = useState<'participant' | 'researcher'>(() => (v.role || params.get('role')) === 'researcher' ? 'researcher' : 'participant');
  const researcher = role === 'researcher';

  return (
    <form ref={formRef} action={action} noValidate>
      {state.message && (
        <p role="alert" tabIndex={-1} data-form-message className="mb-7 rounded-ctl border-2 border-danger bg-white p-4 text-[18px] font-medium shadow-[4px_4px_0_#C62828] outline-none">{state.message}</p>
      )}

      <fieldset className="field">
        <legend className="req mb-3 text-[19px] font-bold">I want to join as</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {ROLES.map((r) => (
            <label key={r.value} className="block">
              <input suppressHydrationWarning type="radio" name="role" value={r.value} checked={role === r.value} onChange={() => setRole(r.value)} className="peer sr-only" />
              <span className="role-tile">
                <span className="flex items-center justify-between gap-3">
                  <span className="text-[22px] font-black tracking-tight">{r.title}</span>
                  <span aria-hidden className="dot grid h-6 w-6 flex-none place-items-center rounded-full border-2 border-current" />
                </span>
                <span className="desc mt-1 block text-[16px] leading-snug text-muted">{r.desc}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <Group n={1} title="About you">
        <div className="grid gap-x-5 sm:grid-cols-2">
          <Field label="First Name" name="first_name" required autoComplete="given-name" defaultValue={v.first_name} error={e.first_name} />
          <Field label="Last Name" name="last_name" required autoComplete="family-name" defaultValue={v.last_name} error={e.last_name} />
        </div>
        {!researcher && (
          <Field label="Date of Birth" name="date_of_birth" required placeholder="dd/mm/yyyy" hint="Some studies have age requirements." defaultValue={v.date_of_birth} error={e.date_of_birth} />
        )}
      </Group>

      <Group n={2} title="Your account">
        <Field label="Email" name="email" type="email" required autoComplete="email" placeholder="name@uni.ac.uk" defaultValue={v.email} error={e.email} />
        <Field label="Username" name="username" required autoComplete="username" hint="4 to 16 characters: letters, numbers, dots or dashes." defaultValue={v.username} error={e.username} />
        <Field label="Password (8 to 16 characters)" name="password" type="password" required autoComplete="new-password" hint="Include at least one number." error={e.password} />
        <Field label="Confirm Password" name="confirm_password" type="password" required autoComplete="new-password" error={e.confirm_password} />
      </Group>

      {researcher ? (
        <div key="researcher" className="rise">
          <Group n={3} title="Your research role">
            <div className="grid gap-x-5 sm:grid-cols-2">
              <SelectField label="Position" name="position" required options={POSITIONS} defaultValue={v.position} error={e.position} />
              <SelectField label="Department" name="department" required options={SUBJECTS} defaultValue={v.department} error={e.department} />
            </div>
          </Group>
        </div>
      ) : (
        <div key="participant" className="rise">
          <Group n={3} title="Study background (optional)">
            <div className="grid gap-x-5 sm:grid-cols-2">
              <SelectField label="Level of Study" name="level_of_study" options={LEVELS} defaultValue={v.level_of_study} error={e.level_of_study} />
              <SelectField label="Field of Study" name="field_of_study" options={SUBJECTS} defaultValue={v.field_of_study} error={e.field_of_study} />
            </div>
          </Group>
        </div>
      )}

      <div className="mt-2 border-t-2 border-ink/10 pt-7">
        <PrivacyNote className="mb-6 lg:hidden" role={role} />
        <CheckField name="terms" error={e.terms}>
          I agree to the terms and the <Link href="/privacy" className="font-bold text-brand underline decoration-2 underline-offset-4">privacy information</Link>.
        </CheckField>
        <SubmitButton className="btn p lg pop w-full">Sign Up</SubmitButton>
      </div>
    </form>
  );
}

export default function RegisterPage() {
  return (
    <AuthShell
      wide
      sticker="Just one form"
      title={<>Register <span className="text-brand">now!</span></>}
      intro="Create your account as a participant or a researcher."
      aside={
        <PrivacyNote />
      }
    >
      <Suspense><RegisterCard /></Suspense>
    </AuthShell>
  );
}
