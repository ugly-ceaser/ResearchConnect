'use client';
import { useActionState } from 'react';
import { resendConfirmation } from '@/app/actions/auth';
import { SubmitButton } from '@/components/SubmitButton';
import type { FormState } from '@/lib/validation';

// "Resend confirmation email" button with its own result line. Used on the
// Check-your-inbox view and on Login for accounts that are not confirmed yet.
// The server keeps a one-minute cooldown per address (lib/mail/mailer.ts).
export function ResendConfirmation({ email, label = 'Resend email', className = '' }: {
  email: string; label?: string; className?: string;
}) {
  const [rs, resend] = useActionState<FormState, FormData>(resendConfirmation, {});
  return (
    <form action={resend} className={className}>
      <input suppressHydrationWarning type="hidden" name="email" value={email} />
      <SubmitButton className="btn o lg pop w-full !px-3 !text-[17px] sm:!px-4 sm:!text-[22px]">{label}</SubmitButton>
      {rs.message && (
        <p role="status" className={`mt-3 text-[16px] font-medium ${rs.ok ? 'text-btn' : 'text-danger'}`}>{rs.message}</p>
      )}
    </form>
  );
}
