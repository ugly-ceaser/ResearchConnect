import type { Study } from '@/lib/types';

// Small, pure helpers for showing studies to researchers (My Studies, study
// details). "today" is passed in from the server so the server and browser
// render the same text (no hydration mismatch around midnight).

/** Whole days from today to the deadline: 0 = closes today, negative = passed. */
export function daysLeft(deadline: string | null | undefined, todayIso: string): number | null {
  if (!deadline) return null;
  const ms = Date.parse(`${deadline}T00:00:00Z`) - Date.parse(`${todayIso}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

/** A short written deadline status, so it never relies on colour. */
export function deadlineStatus(s: Pick<Study, 'status' | 'deadline'>, todayIso: string): { text: string; urgent: boolean } {
  if (s.status === 'draft') return { text: 'Not published yet', urgent: false };
  if (s.status === 'closed') return { text: 'Closed to applications', urgent: false };
  const d = daysLeft(s.deadline, todayIso);
  if (d === null) return { text: 'No deadline', urgent: false };
  if (d < 0) return { text: 'Deadline passed', urgent: true };
  if (d === 0) return { text: 'Closes today', urgent: true };
  return { text: `${d} day${d === 1 ? '' : 's'} left`, urgent: d <= 3 };
}

/** What a draft still needs before it can be published, in plain words. */
export function missingToPublish(s: Partial<Study>): string[] {
  const m: string[] = [];
  if (!s.description) m.push('a description');
  if (!s.eligibility?.length) m.push('eligibility criteria');
  if (!s.participants_needed) m.push('how many participants you need');
  if (!s.format) m.push('the format');
  if (!s.duration_minutes) m.push('the session length');
  if (!s.deadline) m.push('a deadline');
  return m;
}

/** "a, b and c" */
export const listWords = (xs: string[]) =>
  xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
