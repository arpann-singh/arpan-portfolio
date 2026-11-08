import { z } from 'zod';
import {
  ADMIN_SORT_FIELDS,
  CONTACT_MESSAGE_STATUSES,
  CONTENT_STATUSES,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  MEDIA_CATEGORIES,
  PROJECT_INQUIRY_TYPES,
  type AdminListQuery,
  type ContactListQuery,
  type ContactSubmissionInput,
  type CreatePreviewRequest,
  type MediaListQuery,
  type MediaUpdateRequest,
  type MediaUploadMeta,
  type PublicListQuery,
  type PublishRequest,
  type ReorderRequest,
  type RevalidationRequest,
  type RevertRequest,
  type UpdateContactMessageRequest,
} from '@studio/shared-types';
import {
  cleanMultiLine,
  cleanSingleLine,
  documentIdSchema,
  isoDateTimeSchema,
  requiredMultiLine,
  requiredSingleLine,
} from './primitives.js';

/** Minimum human completion time for the contact form; faster submissions are flagged as automated. */
export const MIN_CONTACT_FILL_MS = 2500;

export const contactSubmissionSchema: z.ZodType<ContactSubmissionInput> = z.object({
  name: requiredSingleLine(100, 'Name'),
  email: z.email('Enter a valid email address').max(160),
  subject: cleanSingleLine(140).nullable(),
  message: requiredMultiLine(4000, 'Message').refine((m) => m.length >= 10, {
    message: 'Message must be at least 10 characters',
  }),
  inquiryType: z.enum(PROJECT_INQUIRY_TYPES).nullable(),
  website: z.string().max(512),
  formStartedAt: z.number().int().nonnegative(),
});

export function detectContactSpamReason(
  submission: ContactSubmissionInput,
  nowEpochMs: number,
): 'honeypot' | 'submitted_too_fast' | 'clock_skew' | null {
  if (submission.website.trim().length > 0) {
    return 'honeypot';
  }
  const elapsed = nowEpochMs - submission.formStartedAt;
  if (elapsed < -60_000) {
    return 'clock_skew';
  }
  if (elapsed < MIN_CONTACT_FILL_MS) {
    return 'submitted_too_fast';
  }
  return null;
}

const pageLimitSchema = z.coerce
  .number()
  .int()
  .min(1)
  .max(MAX_PAGE_SIZE)
  .default(DEFAULT_PAGE_SIZE);
const cursorSchema = z.string().trim().min(1).max(512);

export const adminListQuerySchema: z.ZodType<AdminListQuery> = z.object({
  cursor: cursorSchema.optional(),
  limit: pageLimitSchema.optional(),
  status: z.enum(CONTENT_STATUSES).optional(),
  search: cleanSingleLine(80).optional(),
  sort: z.enum(ADMIN_SORT_FIELDS).optional(),
  direction: z.enum(['asc', 'desc']).optional(),
});

export const publicListQuerySchema: z.ZodType<PublicListQuery> = z.object({
  cursor: cursorSchema.optional(),
  limit: pageLimitSchema.optional(),
  featured: z
    .union([z.boolean(), z.enum(['true', 'false']).transform((v) => v === 'true')])
    .optional(),
  category: cleanSingleLine(80).optional(),
  collectionId: documentIdSchema.optional(),
});

export const mediaUploadMetaSchema: z.ZodType<MediaUploadMeta> = z.object({
  alt: cleanSingleLine(240),
  caption: cleanSingleLine(320).nullable(),
  category: z.enum(MEDIA_CATEGORIES),
  tags: z.array(requiredSingleLine(48, 'Tag')).max(24),
  replaceMediaId: documentIdSchema.nullable(),
});

export const mediaUpdateRequestSchema: z.ZodType<MediaUpdateRequest> = z.object({
  alt: cleanSingleLine(240).optional(),
  caption: cleanSingleLine(320).nullable().optional(),
  category: z.enum(MEDIA_CATEGORIES).optional(),
  tags: z.array(requiredSingleLine(48, 'Tag')).max(24).optional(),
});

export const mediaListQuerySchema: z.ZodType<MediaListQuery> = z.object({
  cursor: cursorSchema.optional(),
  limit: pageLimitSchema.optional(),
  category: z.enum(MEDIA_CATEGORIES).optional(),
  search: cleanSingleLine(80).optional(),
});

export const contactListQuerySchema: z.ZodType<ContactListQuery> = z.object({
  cursor: cursorSchema.optional(),
  limit: pageLimitSchema.optional(),
  status: z.enum(CONTACT_MESSAGE_STATUSES).optional(),
});

export const updateContactMessageRequestSchema: z.ZodType<UpdateContactMessageRequest> = z.object({
  status: z.enum(CONTACT_MESSAGE_STATUSES),
});

export const publishRequestSchema: z.ZodType<PublishRequest> = z.object({
  expectedUpdatedAt: isoDateTimeSchema,
  note: cleanSingleLine(240).nullable(),
});

export const reorderRequestSchema: z.ZodType<ReorderRequest> = z.object({
  orderedIds: z
    .array(documentIdSchema)
    .min(1)
    .max(500)
    .refine((ids) => new Set(ids).size === ids.length, {
      message: 'orderedIds must not contain duplicates',
    }),
});

export const revertRequestSchema: z.ZodType<RevertRequest> = z.object({
  revision: z.number().int().positive(),
});

export const createPreviewRequestSchema: z.ZodType<CreatePreviewRequest> = z.object({
  path: z
    .string()
    .trim()
    .min(1)
    .max(256)
    .refine((p) => p.startsWith('/') && !p.startsWith('//'), {
      message: 'Preview path must be a site-relative path starting with "/"',
    }),
});

export const revalidationRequestSchema: z.ZodType<RevalidationRequest> = z.object({
  tags: z.array(requiredSingleLine(80, 'Cache tag')).min(1).max(32),
});
