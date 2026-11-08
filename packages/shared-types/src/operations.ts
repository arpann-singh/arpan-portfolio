import type { ActorId, DocumentId, IsoDateTime } from './common.js';

/* -------------------------------------------------------------------------- */
/*                                Contact messages                            */
/* -------------------------------------------------------------------------- */

export const CONTACT_MESSAGE_STATUSES = ['new', 'read', 'replied', 'archived', 'spam'] as const;
export type ContactMessageStatus = (typeof CONTACT_MESSAGE_STATUSES)[number];

export const PROJECT_INQUIRY_TYPES = [
  'ui-ux',
  'web',
  'branding',
  'graphic-design',
  'photography',
  'creative-development',
  'other',
] as const;
export type ProjectInquiryType = (typeof PROJECT_INQUIRY_TYPES)[number];

/** Payload accepted by `POST /public/contact`. */
export interface ContactSubmissionInput {
  name: string;
  email: string;
  subject: string | null;
  message: string;
  inquiryType: ProjectInquiryType | null;
  /** Honeypot. Humans never see this field; any value marks the submission as spam. */
  website: string;
  /** Epoch ms when the form was rendered; submissions faster than a human are rejected. */
  formStartedAt: number;
}

/** `contact_messages/{messageId}` as returned to administrators. */
export interface ContactMessage {
  id: DocumentId;
  name: string;
  email: string;
  subject: string | null;
  message: string;
  inquiryType: ProjectInquiryType | null;
  status: ContactMessageStatus;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

/** Server-only fields; never returned by any API. */
export interface ContactMessageRecord extends ContactMessage {
  /** Salted SHA-256 of the client IP, used for rate limiting and abuse review. */
  ipHash: string;
  userAgent: string | null;
}

/* -------------------------------------------------------------------------- */
/*                                     Admins                                 */
/* -------------------------------------------------------------------------- */

export const ADMIN_ROLES = ['owner', 'editor'] as const;
/**
 * - `owner`: everything, including design tokens, settings, navigation and admin records.
 * - `editor`: content, media and contact inbox; cannot change global design or settings.
 */
export type AdminRole = (typeof ADMIN_ROLES)[number];

/**
 * `admins/{clerkUserId}` — the server-controlled allowlist. Written only by the
 * provisioning script using the Admin SDK; no API can create or elevate admins.
 */
export interface AdminRecord {
  id: ActorId;
  email: string;
  displayName: string | null;
  role: AdminRole;
  active: boolean;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
  lastSeenAt: IsoDateTime | null;
}

/* -------------------------------------------------------------------------- */
/*                                  Activity log                              */
/* -------------------------------------------------------------------------- */

export const ACTIVITY_ACTIONS = [
  'create',
  'update',
  'publish',
  'unpublish',
  'archive',
  'restore',
  'delete',
  'reorder',
  'upload',
  'replace-media',
  'revert',
] as const;
export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number];

/** `activity_logs/{logId}` — append-only, written by the backend. */
export interface ActivityLog {
  id: DocumentId;
  actorId: ActorId;
  actorEmail: string;
  action: ActivityAction;
  target: {
    collection: string;
    documentId: DocumentId;
    label: string | null;
  };
  summary: string;
  createdAt: IsoDateTime;
}
