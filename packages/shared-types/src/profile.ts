import type { YearMonth } from './common.js';
import type { ImageRef } from './media.js';

/* -------------------------------------------------------------------------- */
/*                                    Profile                                 */
/* -------------------------------------------------------------------------- */

export const SOCIAL_PLATFORMS = [
  'behance',
  'dribbble',
  'github',
  'linkedin',
  'instagram',
  'x',
  'youtube',
  'vimeo',
  'medium',
  'website',
  'other',
] as const;
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];

export interface SocialLink {
  id: string;
  platform: SocialPlatform;
  label: string;
  url: string;
  visible: boolean;
}

export const AVAILABILITY_STATUSES = ['available', 'limited', 'unavailable'] as const;
export type AvailabilityStatus = (typeof AVAILABILITY_STATUSES)[number];

/** `profile/main` */
export interface ProfileContent {
  displayName: string;
  /** e.g. "UI/UX Designer, Graphic Designer & Creative Developer". */
  roleTitle: string;
  shortBio: string;
  introduction: string;
  philosophy: string | null;
  professionalIdentity: string | null;
  portrait: ImageRef | null;
  location: string | null;
  /** Public contact address. Leave null to rely on the contact form only. */
  publicEmail: string | null;
  availability: {
    status: AvailabilityStatus;
    message: string | null;
  };
  interests: string[];
  socialLinks: SocialLink[];
  resumeUrl: string | null;
}

/* -------------------------------------------------------------------------- */
/*                          Skills · Experience · Education                   */
/* -------------------------------------------------------------------------- */

export const SKILL_GROUPS = [
  'design',
  'graphic',
  'development',
  'photography',
  'tools',
  'other',
] as const;
export type SkillGroup = (typeof SKILL_GROUPS)[number];

/**
 * `skills/{skillId}`. Deliberately no numeric proficiency: self-rated percentage bars
 * communicate nothing reliable and are avoided by design.
 */
export interface SkillContent {
  name: string;
  group: SkillGroup;
  kind: 'skill' | 'tool';
  description: string | null;
}

export const EMPLOYMENT_TYPES = [
  'full-time',
  'part-time',
  'freelance',
  'contract',
  'internship',
  'volunteer',
] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

/** `experience/{experienceId}` */
export interface ExperienceContent {
  role: string;
  organization: string;
  organizationUrl: string | null;
  location: string | null;
  employmentType: EmploymentType | null;
  startDate: YearMonth;
  /** null means "present". */
  endDate: YearMonth | null;
  summary: string | null;
  highlights: string[];
}

/** `education/{educationId}` */
export interface EducationContent {
  institution: string;
  qualification: string;
  field: string | null;
  location: string | null;
  startDate: YearMonth;
  endDate: YearMonth | null;
  summary: string | null;
}
