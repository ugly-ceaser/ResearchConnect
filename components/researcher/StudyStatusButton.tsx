'use client';
import { useRef } from 'react';
import { setStudyStatus } from '@/app/actions/studies';
import { SubmitButton } from '@/components/SubmitButton';

// Close / Reopen a study (US09, E7). Closing asks first in a dialog, because it
// stops new applications; reopening is harmless, so it happens straight away.
// `back` is the page to return to (the server action redirects with a message).
export function StudyStatusButton({ id, title, status, back, className = 'btn o sm pop', label }: {
  id: string; title: string; status: 'published' | 'closed'; back: string; className?: string; label?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  if (status === 'closed') {
    return (
      <form action={setStudyStatus.bind(null, id, 'published', back)}>
        <SubmitButton className={className}>{label ?? 'Reopen'}</SubmitButton>
      </form>
    );
  }

  return (
    <>
      <button suppressHydrationWarning type="button" className={className} onClick={() => dialog.current?.showModal()}>
        {label ?? 'Close study'}
      </button>
      <dialog ref={dialog} aria-labelledby={`close-${id}`} aria-describedby={`close-${id}-d`}
        className="m-auto w-[min(92vw,480px)] rounded-card border-2 border-ink bg-white p-0 text-ink shadow-[8px_8px_0_#272331] backdrop:bg-ink/45"
        onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}>
        <div className="p-6 md:p-8">
          <span className="sticker rotate-[-2deg] bg-cream">Are you sure?</span>
          <h2 id={`close-${id}`} className="mt-4 text-[26px] font-black leading-tight tracking-tight">Close this study?</h2>
          <p id={`close-${id}-d`} className="mt-2 text-[17px] leading-relaxed">
            <strong className="font-bold">“{title}”</strong> will stop taking new applications and leave Browse Studies.
            Students who already applied can still see it, and you can reopen it at any time.
          </p>
          <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button suppressHydrationWarning type="button" autoFocus onClick={() => dialog.current?.close()} className="btn o pop !min-h-[52px] !px-5 !text-[18px]">
              Keep it open
            </button>
            <form action={setStudyStatus.bind(null, id, 'closed', back)}>
              <SubmitButton className="btn p pop w-full !min-h-[52px] !px-5 !text-[18px]">Yes, close study</SubmitButton>
            </form>
          </div>
        </div>
      </dialog>
    </>
  );
}
