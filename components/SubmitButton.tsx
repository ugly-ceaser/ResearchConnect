'use client';
import { useFormStatus } from 'react-dom';
import type { ReactNode } from 'react';

// Submit button with a built-in working state. While the form is sending,
// every submit button in it is disabled, and the one that was pressed shows
// three bouncing dots in place of its label. The label stays in the layout
// (invisible), so the button keeps its size and nothing around it jumps.
// Screen readers hear "Please wait" via aria-busy and the hidden text.
export function SubmitButton({ children, className = 'btn p lg w-full', name, value }: { children: ReactNode; className?: string; name?: string; value?: string }) {
  const { pending, data } = useFormStatus();
  // With several submit buttons (e.g. Save draft / Publish), only the one
  // that was pressed shows the dots: its name=value is in the sent data.
  const mine = pending && (!name || data?.get(name) === value);
  return (
    <button suppressHydrationWarning type="submit" name={name} value={value} className={className} disabled={pending} aria-busy={mine}>
      <span className="grid place-items-center [grid-template-areas:'stack']">
        <span className={`[grid-area:stack] ${mine ? 'invisible' : ''}`}>{children}</span>
        {mine && (
          <span className="busy-dots [grid-area:stack]" aria-hidden><i /><i /><i /></span>
        )}
      </span>
      {mine && <span className="sr-only">Please wait</span>}
    </button>
  );
}
