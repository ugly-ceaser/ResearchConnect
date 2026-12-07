import { setApplicationStatus } from '@/app/actions/studies';
import { SubmitButton } from '@/components/SubmitButton';
import { RESEARCHER_STATUS, type ApplicationStatus } from '@/lib/types';

// Small pieces shared by the Applications list and the Applicant page (US10).
// Every status is a written word, never colour alone (Log 2, US03).

const PILL: Record<ApplicationStatus, string> = {
  new: 'bg-white', under_review: 'bg-lav', accepted: 'bg-btn text-cream', declined: 'bg-[#ececec] text-ink/80',
};

export function StatusPill({ status, className = '' }: { status: ApplicationStatus; className?: string }) {
  return (
    <span className={`pill border-2 border-ink font-bold ${PILL[status]} ${className}`}>
      {RESEARCHER_STATUS[status]}
    </span>
  );
}

export function Initial({ name, size = 'md' }: { name: string; size?: 'md' | 'lg' }) {
  const s = size === 'lg' ? 'h-16 w-16 text-[26px] md:h-20 md:w-20 md:text-[32px]' : 'h-11 w-11 text-[17px]';
  return (
    <span aria-hidden className={`grid flex-none place-items-center rounded-full border-2 border-ink bg-cream font-black ${s}`}>
      {name.trim().charAt(0).toUpperCase() || '?'}
    </span>
  );
}

/** One status-change button. `back` is the page to return to afterwards. */
export function StatusButton({ id, to, back, className, children }: {
  id: string; to: ApplicationStatus; back: string; className: string; children: React.ReactNode;
}) {
  return (
    <form action={setApplicationStatus.bind(null, id, to, back)}>
      <SubmitButton className={className}>{children}</SubmitButton>
    </form>
  );
}
