import type { ApplicationStatus, Study } from '@/lib/types';

type AppLite = { study_id: string; status: ApplicationStatus };

// Recruitment progress for one study, shared by the dashboard (and later My
// Studies) so the numbers always agree.
// Log Task 3: "accepted" is the main figure ("20 of 50 accepted"), with the
// number of applications on its own line, and a clear Full state.
export function progressFor(study: Pick<Study, 'id' | 'participants_needed'>, apps: AppLite[]) {
  const mine = apps.filter((a) => a.study_id === study.id);
  const accepted = mine.filter((a) => a.status === 'accepted').length;
  const fresh = mine.filter((a) => a.status === 'new').length;
  const target = study.participants_needed ?? 0;
  const full = target > 0 && accepted >= target;
  const pct = target > 0 ? Math.min(100, Math.round((accepted / target) * 100)) : 0;
  return { applied: mine.length, accepted, fresh, target, full, pct };
}
