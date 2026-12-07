// Shared by every form so messages stay consistent (US03). Each message says
// how to fix the problem, not just that something is wrong.
export type FieldErrors = Record<string, string>;
export interface FormState {
  errors?: FieldErrors;
  message?: string;
  values?: Record<string, string>;
  /** Set when the action succeeded, so the page can show a success view. */
  ok?: boolean;
  /** A machine-readable outcome the page reacts to, e.g. 'email_not_confirmed'. */
  code?: string;
}

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export const isEmail = (v: string) => EMAIL.test(v.trim());

export function validateLogin(v: { email: string; password: string }): FieldErrors {
  const e: FieldErrors = {};
  if (!isEmail(v.email)) e.email = 'Enter a valid email address, for example name@uni.ac.uk.';
  if (!v.password) e.password = 'Enter your password.';
  return e;
}

// Registration options, shared by the form and the server so they cannot drift.
// Researchers' Position and Department are stored in the profile's
// level_of_study / field_of_study columns (only participants' are read back,
// on the apply form), so no schema change was needed.
export const SUBJECTS = ['Psychology', 'Health', 'Business', 'Computing', 'Education', 'Environment'] as const;
export const LEVELS = ['Undergraduate', 'Postgraduate', 'Staff'] as const;
export const POSITIONS = ['Undergraduate researcher', 'Postgraduate researcher', 'Staff'] as const;
const oneOf = (list: readonly string[], v?: string) => !!v && list.includes(v);

// Each role is checked only on its own fields (Log 1 R07: collect only what is
// needed). Date of birth is for participants, since age affects eligibility.
export function validateRegister(v: Record<string, string>, consent: boolean): FieldErrors {
  const e: FieldErrors = {};
  const researcher = v.role === 'researcher';
  if (!v.first_name?.trim()) e.first_name = 'Enter your first name.';
  if (!v.last_name?.trim()) e.last_name = 'Enter your last name.';
  if (!isEmail(v.email ?? '')) e.email = 'Enter a valid email address, for example name@uni.ac.uk.';
  if (!/^[A-Za-z0-9._-]{4,16}$/.test(v.username ?? ''))
    e.username = 'Username must be 4 to 16 characters, using letters, numbers, dots or dashes.';
  if (researcher) {
    if (!oneOf(POSITIONS, v.position)) e.position = 'Choose your position.';
    if (!oneOf(SUBJECTS, v.department)) e.department = 'Choose your department.';
  } else {
    const dob = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v.date_of_birth ?? '');
    if (!dob) e.date_of_birth = 'Enter your date of birth as dd/mm/yyyy.';
    else {
      const [, d, m, y] = dob.map(Number) as unknown as number[];
      const date = new Date(y, m - 1, d);
      if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d || date > new Date())
        e.date_of_birth = 'That date does not look right. Enter it as dd/mm/yyyy.';
    }
    // Optional for participants, but must be a listed option when given.
    if (v.level_of_study && !oneOf(LEVELS, v.level_of_study)) e.level_of_study = 'Choose a level from the list.';
    if (v.field_of_study && !oneOf(SUBJECTS, v.field_of_study)) e.field_of_study = 'Choose a field from the list.';
  }
  const pw = v.password ?? '';
  if (pw.length < 8 || pw.length > 16 || !/\d/.test(pw))
    e.password = 'Use 8 to 16 characters, including at least one number.';
  if (!v.confirm_password || v.confirm_password !== pw)
    e.confirm_password = 'Passwords do not match. Please re-enter.';
  if (!consent) e.terms = 'Please tick this box to agree before signing up.';
  return e;
}

export function validatePasswordReset(pw: string, confirm: string): FieldErrors {
  const e: FieldErrors = {};
  if (pw.length < 8 || pw.length > 16 || !/\d/.test(pw))
    e.password = 'Use 8 to 16 characters, including at least one number.';
  if (confirm !== pw) e.confirm_password = 'Passwords do not match. Please re-enter.';
  return e;
}

// "dd/mm/yyyy" -> "yyyy-mm-dd"
export const toIsoDate = (v: string) => v.split('/').reverse().join('-');

// ---- dates and studies ------------------------------------------------------
export function parseDmy(v: string): Date | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v.trim());
  if (!m) return null;
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  return date.getFullYear() === y && date.getMonth() === mo - 1 && date.getDate() === d ? date : null;
}

// Study form limits, shared by the wizard (live counters, step checks) and
// the server, so they cannot drift.
export const STUDY_TYPES = ['Survey', 'Interview', 'Experiment'] as const;
export const STUDY_LIMITS = { title: 140, description: 3000, criteria: 10, criterion: 100, participants: 1000, minutes: 600 } as const;

export function validateStudy(v: Record<string, string>, elig: string[], complete: boolean, requireFuture: boolean): FieldErrors {
  const e: FieldErrors = {};
  const L = STUDY_LIMITS;
  if (v.title.length < 3) e.title = 'Enter a study title of at least 3 characters.';
  if (v.title.length > L.title) e.title = `Keep the title under ${L.title} characters.`;
  if (v.description.length > L.description) e.description = `Keep the description under ${L.description} characters.`;
  if (elig.length > L.criteria) e.elig = `Use at most ${L.criteria} criteria. Combine similar ones.`;
  if (elig.some((c) => c.length > L.criterion)) e.elig = `Keep each criterion under ${L.criterion} characters.`;
  if (!complete) return e;
  if (!v.description) e.description = 'Describe what participants will do.';
  if (!elig.length) e.elig = 'Add at least one eligibility criterion.';
  if (!/^\d+$/.test(v.participants_needed) || Number(v.participants_needed) < 1) e.participants_needed = 'Enter a whole number, e.g. 10.';
  else if (Number(v.participants_needed) > L.participants) e.participants_needed = `Enter ${L.participants} or fewer.`;
  if (!['in_person', 'online', 'hybrid'].includes(v.format)) e.format = 'Choose how participants will take part.';
  if (!/^\d+$/.test(v.duration_minutes) || Number(v.duration_minutes) < 1) e.duration_minutes = 'Enter the length of one session in minutes, e.g. 30.';
  else if (Number(v.duration_minutes) > L.minutes) e.duration_minutes = `Enter ${L.minutes} minutes or fewer.`;
  const d = parseDmy(v.deadline);
  if (!d) e.deadline = 'Choose the last day students can apply.';
  else if (requireFuture && d < new Date(new Date().setHours(0, 0, 0, 0))) e.deadline = 'Choose today or a date in the future.';
  return e;
}
