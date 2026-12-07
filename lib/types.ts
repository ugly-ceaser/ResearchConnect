export type Role = 'participant' | 'researcher';
export type StudyFormat = 'in_person' | 'online' | 'hybrid';
export type ApplicationStatus = 'new' | 'under_review' | 'accepted' | 'declined';

export interface Study {
  id: string;
  researcher_id: string;
  title: string;
  description: string;
  department: string | null;
  study_type: string | null;
  format: StudyFormat;
  duration_minutes: number;
  compensation: string | null;
  intended_audience: string | null;
  eligibility: string[];
  participants_needed: number;
  deadline: string | null;
  status: 'draft' | 'published' | 'closed';
}

export interface Application {
  id: string;
  study_id: string;
  status: ApplicationStatus;
  created_at: string;
  studies: Pick<Study, 'id' | 'title' | 'department' | 'deadline'> | null;
}

export const FORMAT_LABEL: Record<StudyFormat, string> = {
  in_person: 'In person',
  online: 'Online',
  hybrid: 'Hybrid',
};

// Participants see words, never colour alone (Log Task 2).
export const PARTICIPANT_STATUS: Record<ApplicationStatus, string> = {
  new: 'Pending',
  under_review: 'Under review',
  accepted: 'Accepted',
  declined: 'Not selected',
};

export interface ResearcherApplication {
  id: string;
  study_id: string;
  status: ApplicationStatus;
  applicant_name: string;
  applicant_email: string;
  applicant_course: string | null;
  note: string | null;
  created_at: string;
}

export const RESEARCHER_STATUS: Record<ApplicationStatus, string> = {
  new: 'New',
  under_review: 'Under Review',
  accepted: 'Accepted',
  declined: 'Declined',
};
export const STATUS_CLASS: Record<ApplicationStatus, string> = {
  new: 'border-ink/70 bg-white', under_review: 'bg-lav', accepted: 'bg-brand text-cream', declined: 'bg-[#ececec]',
};
export const STUDY_STATUS_CLASS: Record<Study['status'], string> = {
  published: 'bg-lav', draft: 'border-ink/70 bg-white', closed: 'bg-[#ececec]',
};
