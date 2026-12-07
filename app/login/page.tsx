'use client';
import Link from 'next/link';
import { Suspense, useActionState, useEffect, useRef } from 'react';
import { signIn } from '@/app/actions/auth';
import { Field } from '@/components/Field';
import { SubmitButton } from '@/components/SubmitButton';
import { AuthShell, OrDivider } from '@/components/auth/AuthShell';
import { LinkNotice } from '@/components/auth/LinkNotice';
import { JoinNext } from '@/components/auth/JoinNext';
import { ResendConfirmation } from '@/components/auth/ResendConfirmation';
import type { FormState } from '@/lib/validation';

// Login (screen 03/10, RC P03). Log 1: only two fields and one main button, with
// links for new users and forgotten passwords below; after login, users go
// straight to the area for their role. The single generic error comes from
// signIn (R01). The one exception: a correct password on an account whose
// email is not confirmed yet gets a "confirm your email first" box with a
// resend button, since Supabase only reports that after checking the password.
export default function LoginPage() {
  const [state, action] = useActionState<FormState, FormData>(signIn, {});
  const unconfirmed = state.code === 'email_not_confirmed';
  const notice = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (unconfirmed) notice.current?.focus();
  }, [state, unconfirmed]);
  return (
    <AuthShell
      sticker="Hey again"
      title={<>Welcome <span className="text-brand">back.</span></>}
      intro="Log in and we’ll take you straight to your area."
      aside={
        <ul className="space-y-3" aria-label="Where you will go after logging in">
          {[
            ['Participants', 'Browse Studies'],
            ['Researchers', 'Dashboard'],
          ].map(([who, where]) => (
            <li key={who} className="flex items-center justify-between gap-3 rounded-ctl border-2 border-ink bg-white px-4 py-3 text-[17px]">
              <span className="font-bold">{who}</span>
              <span className="flex items-center gap-2 text-muted">
                <span aria-hidden>→</span>
                <span className="pill bg-lav !px-3 !text-[15px] text-ink">{where}</span>
              </span>
            </li>
          ))}
        </ul>
      }
    >
      <h1 className="text-[clamp(30px,2.6vw,36px)] leading-tight font-black tracking-tight">Login</h1>
      <p className="mb-7 mt-1 text-[17px] text-muted">Use the email you signed up with.</p>
      <Suspense>
        <LinkNotice>That link has expired or was already used. Log in below: if your email still needs confirming, we’ll offer to send a new link.</LinkNotice>
      </Suspense>

      {unconfirmed && (
        <div ref={notice} tabIndex={-1} role="alert" className="rise mb-7 rounded-[20px] border-2 border-ink bg-lav p-5 shadow-[4px_4px_0_#272331] outline-none">
          <p className="flex items-start gap-3">
            <span aria-hidden className="hidden h-8 w-8 flex-none sm:grid place-items-center rounded-full border-2 border-ink bg-white">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round">
                <rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 6.5 8.5 7 8.5-7" />
              </svg>
            </span>
            <span className="text-[17px] leading-snug">
              <strong className="block text-[19px] font-black tracking-tight">Please confirm your email first</strong>
              We sent a confirmation link to <strong className="font-bold [overflow-wrap:anywhere]">{state.values?.email}</strong> when you
              registered. Open it, then log in. Can’t find it? Check your spam folder or get a new one.
            </span>
          </p>
          <ResendConfirmation email={state.values?.email ?? ''} label="Resend confirmation email" className="mt-4" />
        </div>
      )}

      <form action={action} noValidate>
        <Suspense><JoinNext /></Suspense>
        <Field label="Email" name="email" type="email" required autoComplete="email" placeholder="name@uni.ac.uk"
          defaultValue={state.values?.email} error={state.errors?.email} />
        <Field label="Password" name="password" type="password" required autoComplete="current-password"
          placeholder="Enter your password" error={state.errors?.password} />
        <Link href="/forgot-password" className="-mt-3 mb-8 inline-block text-[17px] font-bold text-brand underline decoration-2 underline-offset-4 hover:text-btn">
          Forgot password?
        </Link>
        <SubmitButton className="btn p lg pop w-full">Login</SubmitButton>
      </form>

      <OrDivider />
      <Link href="/register" className="btn o lg pop w-full">Create an account</Link>
    </AuthShell>
  );
}
