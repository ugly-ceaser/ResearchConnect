'use client';
import Link from 'next/link';
import { Suspense, useActionState } from 'react';
import { requestReset } from '@/app/actions/auth';
import { Field } from '@/components/Field';
import { SubmitButton } from '@/components/SubmitButton';
import { AuthShell } from '@/components/auth/AuthShell';
import { LinkNotice } from '@/components/auth/LinkNotice';
import type { FormState } from '@/lib/validation';

// Forgot password, in the same frame as Login and Register.
// requestReset gives the same reply for known and unknown emails (R01), so the
// confirmation below never says whether an account exists.
const STEPS = ['Enter the email linked to your account.', 'Open the link we send you.', 'Choose a new password.'];

export default function ForgotPage() {
  const [state, action] = useActionState<FormState, FormData>(requestReset, {});
  const sent = Boolean(state.ok);

  return (
    <AuthShell
      backHref="/login"
      backLabel="Back to login"
      sticker="No stress"
      title={<>It <span className="text-brand">happens.</span></>}
      intro="We’ll email you a link so you can choose a new password."
      aside={
        <ol className="space-y-3" aria-label="How resetting works">
          {STEPS.map((t, i) => (
            <li key={t} className="flex items-center gap-3 rounded-ctl border-2 border-ink bg-white px-4 py-3 text-[17px]">
              <span aria-hidden className="grid h-8 w-8 flex-none place-items-center rounded-full border-2 border-ink bg-lav text-[15px] font-black">{i + 1}</span>
              {t}
            </li>
          ))}
        </ol>
      }
    >
      <h1 className="text-[clamp(30px,2.6vw,36px)] font-black leading-tight tracking-tight">Forgot your password?</h1>
      <p className="mb-7 mt-1 text-[17px] text-muted">Enter the email linked to your account and we will send you a reset link.</p>

      {!sent && (
        <Suspense>
          <LinkNotice>That reset link has expired or was already used. Enter your email below to get a new one.</LinkNotice>
        </Suspense>
      )}

      {sent && (
        <div role="status" className="mb-7 flex gap-3 rounded-[20px] border-2 border-ink bg-lav p-4 text-[17px] leading-snug">
          <span aria-hidden className="mt-0.5 grid h-6 w-6 flex-none place-items-center rounded-full bg-btn text-[13px] font-bold text-cream">✓</span>
          <span>
            <strong className="block font-bold">Check your inbox</strong>
            {state.message}
          </span>
        </div>
      )}

      {!sent && state.message && (
        <p role="alert" className="mb-7 rounded-ctl border-2 border-danger bg-white p-4 text-[17px] font-medium shadow-[4px_4px_0_#C62828]">{state.message}</p>
      )}

      <form action={action} noValidate>
        <Field label="Email" name="email" type="email" required autoComplete="email" placeholder="name@uni.ac.uk"
          defaultValue={state.values?.email} error={state.errors?.email} />
        <SubmitButton className="btn p lg pop w-full">{sent ? 'Send it again' : 'Send reset link'}</SubmitButton>
      </form>

      <p className="mt-6 text-center text-[17px]">
        Remembered it?{' '}
        <Link href="/login" className="font-bold text-brand underline decoration-2 underline-offset-4 hover:text-btn">Log in</Link>
      </p>
    </AuthShell>
  );
}
