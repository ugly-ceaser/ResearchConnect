// Usability test feedback form (/testing). The tasks are the ones planned in
// Log Task 3 (UX / usability testing plan, T01-T11), so each answer maps to a
// row of the team's testing record. Shared by the form and the server action,
// so the choices and limits cannot drift apart. The database checks the same
// lists (supabase/migrations/0007_usability_responses.sql).

export type Group = 'Participant' | 'Researcher';
export interface UTask { id: string; title: string; ask: string; href: string; link: string }

export const TASKS: Record<Group, UTask[]> = {
  Participant: [
    { id: 'T01', title: 'Sign up or log in', ask: 'From the home page, find how a student creates an account, and how they would log in if they already had one. Then log in with the test account we gave you, or create your own.', href: '/', link: 'Open the home page' },
    { id: 'T02', title: 'Find a study', ask: 'Find a study about a topic that interests you, using the search box or the filters.', href: '/participant/browse', link: 'Open Browse Studies' },
    { id: 'T03', title: 'Check a study and express interest', ask: 'Open one study. Check whether you qualify, then do what you would do to take part.', href: '/participant/browse', link: 'Open Browse Studies' },
    { id: 'T04', title: 'Check your application', ask: 'Find the study you applied for. What does its status (Pending, Accepted or Declined) tell you?', href: '/participant/applications', link: 'Open My Applications' },
    { id: 'T05', title: 'Give feedback or get help', ask: 'Find where you would go to give feedback or ask the team a question.', href: '/participant/browse', link: 'Open the site' },
  ],
  Researcher: [
    { id: 'T06', title: 'Get started', ask: 'From the home page, say what the website is for and find where a researcher gets started.', href: '/', link: 'Open the home page' },
    { id: 'T07', title: 'Sign up as a researcher', ask: 'Look through the researcher sign-up form. Then log in with the test account we gave you, or fill in the form to create your own.', href: '/register', link: 'Open sign-up' },
    { id: 'T08', title: 'Read the dashboard', ask: 'Look at the summary cards on your dashboard. What does each number mean?', href: '/researcher/dashboard', link: 'Open the dashboard' },
    { id: 'T09', title: 'Check study progress', ask: 'For one study, find how many people have been accepted and whether it is full.', href: '/researcher/dashboard', link: 'Open the dashboard' },
    { id: 'T10', title: 'Open a new application', ask: 'Open a new application from the dashboard.', href: '/researcher/dashboard', link: 'Open the dashboard' },
    { id: 'T11', title: 'Create and manage a study', ask: 'Create and publish a study, then edit it or close it.', href: '/researcher/create', link: 'Create a study' },
  ],
};

export const OUTCOMES = [
  { value: 'Without help', desc: 'I did it on my own' },
  { value: 'With help', desc: 'I needed help, or had to guess' },
  { value: 'Could not do it', desc: 'I got stuck' },
  { value: 'Did not try', desc: 'I skipped this task' },
] as const;
export const EASE = ['Very hard', 'Hard', 'OK', 'Easy', 'Very easy'] as const;

export const GROUPS = [
  { value: 'Participant', desc: 'I would take part in studies' },
  { value: 'Researcher', desc: 'I would run studies and recruit people' },
] as const;
export const LEVELS = ['Undergraduate', 'Postgraduate taught', 'Postgraduate research', 'Staff', 'Prefer not to say'] as const;
export const FACULTIES = ['Arts, Design and Social Sciences', 'Business and Law', 'Engineering and Environment', 'Health and Life Sciences', 'Prefer not to say'] as const;
export const DEVICES = ['Phone', 'Laptop or desktop', 'Tablet'] as const;
export const MODES = [
  { value: 'On my own', desc: 'I followed the tasks myself' },
  { value: 'With a team member', desc: 'Someone from the team was with me' },
] as const;

export const LIMITS = { comment: 1000, text: 2000 } as const;

export interface TaskAnswer { task: string; outcome: string; ease: number | null; comment: string }
