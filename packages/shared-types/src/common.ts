import type { ImageRef } from './media.js';

/**
 * Primitive and cross-cutting models.
 *
 * Persistence conventions (enforced by the validation package and the backend):
 * - Persisted documents never contain `undefined`; absent values are `null`.
 * - On the wire every timestamp is an ISO-8601 UTC string ({@link IsoDateTime}).
 *   Firestore stores native `Timestamp` values; the backend converts at its boundary.
 * - Calendar-only values (e.g. employment dates) use {@link YearMonth}.
 */

/** ISO-8601 UTC timestamp, e.g. `2026-11-02T15:30:00.000Z`. */
export type IsoDateTime = string;

/** Calendar month, `YYYY-MM`. */
export type YearMonth = string;

/** Calendar date, `YYYY-MM-DD`. */
export type IsoDate = string;

/** Firestore document id. */
export type DocumentId = string;

/** URL-safe identifier: lowercase letters, digits and single hyphens. */
export type Slug = string;

/** `#RRGGBB` colour. */
export type HexColor = string;

export const CONTENT_STATUSES = ['draft', 'published', 'archived'] as const;
/**
 * - `draft`: never published, or unpublished. Invisible to the public.
 * - `published`: a `published` snapshot is live. Draft edits may still be pending
 *   (see {@link PublicationState.hasUnpublishedChanges}).
 * - `archived`: hidden everywhere except the admin archive; restorable.
 */
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

/** Clerk user id of the administrator who performed an action. */
export type ActorId = string;

export interface AuditFields {
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
  createdBy: ActorId;
  updatedBy: ActorId;
}

export interface PublicationState {
  status: ContentStatus;
  /** When the current `published` snapshot went live. */
  publishedAt: IsoDateTime | null;
  /** Monotonic counter incremented on every publish; matches the latest revision document. */
  publishedRevision: number;
  /** True when `draft` differs from `published`. */
  hasUnpublishedChanges: boolean;
}

/**
 * Every piece of public content uses this envelope.
 *
 * `draft` is the editable working copy. Publishing validates `draft` with the stricter
 * publish schema, copies it into `published` and writes a revision snapshot. The public
 * API only ever serialises `published`, so drafts can never leak to the website.
 */
export interface PublishableDocument<TContent> extends AuditFields, PublicationState {
  id: DocumentId;
  sortOrder: number;
  draft: TContent;
  published: TContent | null;
}

/** Singleton documents (`profile/main`, `website_settings/global`, …) share the same lifecycle. */
export interface PublishableSingleton<TContent> extends AuditFields, PublicationState {
  id: string;
  draft: TContent;
  published: TContent | null;
}

/** Immutable snapshot stored at `{collection}/{id}/revisions/{revision}`. */
export interface RevisionDocument<TContent> {
  id: string;
  revision: number;
  snapshot: TContent;
  publishedAt: IsoDateTime;
  publishedBy: ActorId;
  note: string | null;
}

/** Public projection of a published collection item, as served to the website. */
export type PublishedItem<TContent> = TContent & {
  id: DocumentId;
  sortOrder: number;
  publishedAt: IsoDateTime;
  updatedAt: IsoDateTime;
};

export interface ExternalLink {
  id: string;
  label: string;
  url: string;
}

export interface SeoOverrides {
  title: string | null;
  description: string | null;
  /** Falls back to the item's cover image, then the site default. */
  ogImage: ImageRef | null;
  noIndex: boolean;
}
