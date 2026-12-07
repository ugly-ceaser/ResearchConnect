// Contact Us topics, shared by the form and the server action so they can't
// drift apart. Each role sees topics in its own words; the server accepts any
// of them.
export type ContactTopic = { value: string; desc: string; placeholder: string };

const ACCOUNT: ContactTopic = {
  value: 'My account',
  desc: 'Signing in, your details or deleting your account.',
  placeholder: 'For example: I can’t sign in on my phone, or I want to change my email address.',
};
const PRIVACY: ContactTopic = {
  value: 'Privacy and my data',
  desc: 'What we hold about you and how it’s used.',
  placeholder: 'Tell us which information you’re asking about.',
};
const OTHER: ContactTopic = {
  value: 'Something else',
  desc: 'Feedback, ideas or anything not listed.',
  placeholder: 'How can we help?',
};

export const CONTACT_TOPICS: Record<'participant' | 'researcher', ContactTopic[]> = {
  participant: [
    ACCOUNT,
    {
      value: 'A study or my application',
      desc: 'A listing you’ve seen or an application you’ve sent.',
      placeholder: 'Include the study title so we can find it quickly.',
    },
    PRIVACY,
    OTHER,
  ],
  researcher: [
    ACCOUNT,
    {
      value: 'My studies or applicants',
      desc: 'Publishing, editing or closing studies, or managing applicants.',
      placeholder: 'Include the study title so we can find it quickly.',
    },
    PRIVACY,
    OTHER,
  ],
};

export const ALL_TOPICS = new Set(Object.values(CONTACT_TOPICS).flat().map((t) => t.value));
export const MESSAGE_LIMITS = { min: 5, max: 4000 }; // matches the contact_messages check constraint
