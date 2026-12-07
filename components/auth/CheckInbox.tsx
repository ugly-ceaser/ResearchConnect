'use client';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { ResendConfirmation } from './ResendConfirmation';

// Shown in place of the register form after a successful sign-up, because
// "Confirm email" is on: says where the link went, what to do next, and lets
// the person resend it. Scrolls to the top and takes focus when it appears.
export function CheckInbox({ email }: { email: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    heading.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="rise">
      <div aria-hidden className="grid h-20 w-20 place-items-center rounded-full border-2 border-ink bg-lav shadow-[4px_4px_0_#272331]">
        <svg viewBox="0 0 24 24" className="h-10 w-10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          <rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 6.5 8.5 7 8.5-7" />
        </svg>
      </div>
      <h1 ref={heading} tabIndex={-1} className="mt-6 text-[clamp(30px,2.8vw,40px)] font-black leading-tight tracking-tight outline-none">
        Check your <span className="text-brand">inbox</span>
      </h1>
      <p role="status" className="mt-3 text-[18px] leading-relaxed">
        Your account is almost ready. We’ve sent a confirmation link to <strong className="font-bold [overflow-wrap:anywhere]">{email}</strong>.
      </p>

      <ol className="mt-6 space-y-3">
        {[
          'Open the email from ResearchConnect. If you can’t see it, check your spam folder.',
          'Click the confirmation link in the email.',
          'You’ll be signed in and taken straight to your area, on any device.',
        ].map((t, i) => (
          <li key={t} className="flex items-start gap-3 rounded-ctl border-2 border-ink bg-page px-4 py-3 text-[17px] leading-snug">
            <span aria-hidden className="grid h-7 w-7 flex-none place-items-center rounded-full border-2 border-ink bg-lav text-[14px] font-black">{i + 1}</span>
            {t}
          </li>
        ))}
      </ol>

      <div className="mt-7 border-t-2 border-ink/10 pt-6">
        <p className="mb-3 text-[17px] font-bold">No email after a few minutes?</p>
        <ResendConfirmation email={email} />
      </div>

      <p className="mt-6 flex flex-wrap justify-between gap-3 text-[17px]">
        {/* Full page load on purpose, so the form starts empty again. */}
        <a href="/register" className="font-bold text-brand underline decoration-2 underline-offset-4 hover:text-btn">Wrong email? Start again</a>
        <Link href="/login" className="font-bold text-brand underline decoration-2 underline-offset-4 hover:text-btn">Already confirmed? Log in</Link>
      </p>
    </div>
  );
}
