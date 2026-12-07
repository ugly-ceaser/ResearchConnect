'use client';
import Link from 'next/link';
import { useActionState } from 'react';
import { updatePassword } from '@/app/actions/auth';
import { Field } from '@/components/Field';
import { SubmitButton } from '@/components/SubmitButton';
import { AuthShell } from '@/components/auth/AuthShell';
import type { FormState } from '@/lib/validation';

// Reset password: the last step after the emailed link (auth/callback).
// Same frame as Forgot password; the side panel continues its three steps so the
// person can see where they are. There is no Back link: the reset link has
// already signed them in, so "back to login" would only bounce.
const STEPS = [
  { text: 'Enter the email linked to your account.', done: true },
  { text: 'Open the link we send you.', done: true },
  { text: 'Choose a new password.', done: false },
];

export default function ResetPage() {
  const [state, action] = useActionState<FormState, FormData>(updatePassword, {});

  return (
    <AuthShell
      backHref={null}
      sticker="Almost there"
      title={<>Fresh <span className="text-brand">start.</span></>}
      intro="Choose a new password for your account, then log in with it."
      aside={
        <ol className="space-y-3" aria-label="Resetting your password">
          {STEPS.map((s, i) => (
            <li key={s.text}
              className={`flex items-center gap-3 rounded-ctl border-2 border-ink px-4 py-3 text-[17px] ${s.done ? 'bg-white/60 text-ink/70' : 'bg-white shadow-[3px_3px_0_#272331]'}`}>
              {s.done ? (
                <span aria-hidden className="grid h-8 w-8 flex-none place-items-center rounded-full bg-btn text-[14px] font-bold text-cream">✓</span>
              ) : (
                <span aria-hidden className="grid h-8 w-8 flex-none place-items-center rounded-full border-2 border-ink bg-lav text-[15px] font-black">{i + 1}</span>
              )}
              <span className="flex-1">
                <span className="sr-only">{s.done ? 'Done: ' : 'Current step: '}</span>
                {s.text}
              </span>
              {!s.done && <span aria-hidden className="pill bg-ink !px-3 !text-[14px] text-cream">Now</span>}
            </li>
          ))}
        </ol>
      }
    >
      <h1 className="text-[clamp(30px,2.6vw,36px)] font-black leading-tight tracking-tight">Choose a new password</h1>
      <p className="mb-7 mt-1 text-[17px] text-muted">Use 8 to 16 characters, including at least one number.</p>

      {state.message && (
        <div role="alert" className="mb-7 flex gap-3 rounded-[20px] border-2 border-danger bg-white p-4 text-[17px] leading-snug shadow-[4px_4px_0_#C62828]">
          <span aria-hidden className="mt-0.5 grid h-6 w-6 flex-none place-items-center rounded-full bg-danger text-[14px] font-bold text-white">!</span>
          <span>
            {state.message}{' '}
            <Link href="/forgot-password" className="font-bold text-brand underline decoration-2 underline-offset-4 hover:text-btn">Request a new link</Link>
          </span>
        </div>
      )}

      <form action={action} noValidate>
        <Field label="New password (8 to 16 characters)" name="password" type="password" required autoComplete="new-password"
          hint="Include at least one number." error={state.errors?.password} />
        <Field label="Confirm password" name="confirm_password" type="password" required autoComplete="new-password"
          error={state.errors?.confirm_password} />
        <SubmitButton className="btn p lg pop w-full">Save password</SubmitButton>
      </form>

      {!state.message && (
        <p className="mt-6 text-center text-[17px]">
          Link not working?{' '}
          <Link href="/forgot-password" className="font-bold text-brand underline decoration-2 underline-offset-4 hover:text-btn">Request a new one</Link>
        </p>
      )}
    </AuthShell>
  );
}
