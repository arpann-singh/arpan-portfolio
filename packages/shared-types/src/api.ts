import type {
  ContentCollectionMap,
  ContentCollection,
  SingletonKey,
  SingletonMap,
} from './collections.js';
import type {
  ContentStatus,
  DocumentId,
  IsoDateTime,
  PublishableDocument,
  PublishableSingleton,
  PublishedItem,
  RevisionDocument,
} from './common.js';
import type { DesignTokensContent } from './design.js';
import type { MediaCategory } from './media.js';
import type { ActivityLog, AdminRecord, ContactMessageStatus } from './operations.js';
import type { ProjectCategoryContent, ProjectContent } from './portfolio.js';
import type { ProfileContent } from './profile.js';
import type { NavigationContent, WebsiteSettingsContent } from './site.js';

/* -------------------------------------------------------------------------- */
/*                                   Envelope                                 */
/* -------------------------------------------------------------------------- */

export const API_ERROR_CODES = [
  'bad_request',
  'validation_failed',
  'unauthenticated',
  'forbidden',
  'not_found',
  'conflict',
  'rate_limited',
  'payload_too_large',
  'unsupported_media_type',
  'upstream_failed',
  'internal',
] as const;
export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export interface ValidationIssue {
  path: (string | number)[];
  message: string;
}

export interface ApiErrorBody {
  code: ApiErrorCode;
  /** Human-readable, safe to show; never contains stack traces or secrets. */
  message: string;
  /** Correlates with server logs. */
  requestId: string;
  details: ValidationIssue[] | null;
}

export interface ApiSuccess<T> {
  ok: true;
  data: T;
}

export interface ApiFailure {
  ok: false;
  error: ApiErrorBody;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

/* -------------------------------------------------------------------------- */
/*                                  Pagination                                */
/* -------------------------------------------------------------------------- */

export const DEFAULT_PAGE_SIZE = 24;
export const MAX_PAGE_SIZE = 100;

/** Cursor-based page. `nextCursor` is opaque; pass it back unchanged. */
export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

export const ADMIN_SORT_FIELDS = ['sortOrder', 'updatedAt', 'createdAt', 'publishedAt'] as const;
export type AdminSortField = (typeof ADMIN_SORT_FIELDS)[number];
export type SortDirection = 'asc' | 'desc';

export interface AdminListQuery {
  cursor?: string | undefined;
  limit?: number | undefined;
  status?: ContentStatus | undefined;
  /** Case-insensitive prefix match on the item's title/name. */
  search?: string | undefined;
  sort?: AdminSortField | undefined;
  direction?: SortDirection | undefined;
}

export interface PublicListQuery {
  cursor?: string | undefined;
  limit?: number | undefined;
  featured?: boolean | undefined;
  /** Category id (projects) or category label (photography). */
  category?: string | undefined;
  /** Photography collection id. */
  collectionId?: string | undefined;
}

/* -------------------------------------------------------------------------- */
/*                                 Public API                                 */
/* -------------------------------------------------------------------------- */

/**
 * Everything the website layout needs, in one cached request. Each field is null until
 * first published; the website then falls back to its built-in defaults so it keeps
 * working independently of the CMS.
 */
export interface PublicSiteBundle {
  profile: ProfileContent | null;
  settings: WebsiteSettingsContent | null;
  navigation: NavigationContent | null;
  designTokens: DesignTokensContent | null;
}

export type PublicItem<C extends ContentCollection> = PublishedItem<ContentCollectionMap[C]>;

export interface ProjectTeaser {
  id: DocumentId;
  slug: string;
  title: string;
  coverImage: ProjectContent['coverImage'];
}

export interface PublicProjectDetail {
  project: PublishedItem<ProjectContent>;
  category: PublishedItem<ProjectCategoryContent> | null;
  next: ProjectTeaser | null;
}

/* -------------------------------------------------------------------------- */
/*                                  Admin API                                 */
/* -------------------------------------------------------------------------- */

export interface AdminSession {
  admin: AdminRecord;
}

export interface CreateContentRequest<T> {
  /** Merged over the collection's empty template, then validated as a draft. */
  draft: Partial<T>;
}

/** Optimistic concurrency: rejected with `conflict` if the document changed since `expectedUpdatedAt`. */
export interface UpdateDraftRequest<T> {
  draft: Partial<T>;
  expectedUpdatedAt: IsoDateTime;
}

export interface PublishRequest {
  expectedUpdatedAt: IsoDateTime;
  note: string | null;
}

export interface PublishResult<TDoc> {
  document: TDoc;
  revision: number;
  /** False when the website revalidation webhook failed; content is still published. */
  revalidated: boolean;
}

export interface ReorderRequest {
  /** Complete ordered list of ids in the collection segment being reordered. */
  orderedIds: DocumentId[];
}

/** Copies a revision snapshot back into `draft`; publishing it is a separate step. */
export interface RevertRequest {
  revision: number;
}

export type AdminContentDocument<C extends ContentCollection> = PublishableDocument<
  ContentCollectionMap[C]
>;
export type AdminSingletonDocument<K extends SingletonKey> = PublishableSingleton<SingletonMap[K]>;
export type AdminRevision<T> = RevisionDocument<T>;

export interface StatusCounts {
  draft: number;
  published: number;
  archived: number;
}

/** Only counts the backend can compute exactly. No visitor analytics are collected. */
export interface DashboardSummary {
  content: Record<ContentCollection, StatusCounts>;
  mediaAssets: number;
  contactMessages: { total: number; unread: number };
  recentActivity: ActivityLog[];
  lastPublishedAt: IsoDateTime | null;
}

/** Multipart field `meta` accompanying the `file` field of `POST /admin/media/upload`. */
export interface MediaUploadMeta {
  alt: string;
  caption: string | null;
  category: MediaCategory;
  tags: string[];
  /** When set, the new asset replaces this one and references are re-pointed. */
  replaceMediaId: DocumentId | null;
}

export interface MediaListQuery {
  cursor?: string | undefined;
  limit?: number | undefined;
  category?: MediaCategory | undefined;
  search?: string | undefined;
}

export interface MediaUpdateRequest {
  alt?: string | undefined;
  caption?: string | null | undefined;
  category?: MediaCategory | undefined;
  tags?: string[] | undefined;
}

export interface ContactListQuery {
  cursor?: string | undefined;
  limit?: number | undefined;
  status?: ContactMessageStatus | undefined;
}

export interface UpdateContactMessageRequest {
  status: ContactMessageStatus;
}

export interface CreatePreviewRequest {
  /** Website path to open in draft mode, e.g. `/work/my-project`. */
  path: string;
}

export interface PreviewLink {
  url: string;
  expiresAt: IsoDateTime;
}

/** Contrast findings returned when design tokens fail publish validation. */
export interface ContrastFinding {
  mode: 'light' | 'dark';
  foreground: string;
  background: string;
  ratio: number;
  required: number;
  level: 'error' | 'warning';
}

/* -------------------------------------------------------------------------- */
/*                          Website revalidation webhook                      */
/* -------------------------------------------------------------------------- */

/** Body of `POST {website}/api/revalidate`, HMAC-signed by the backend. */
export interface RevalidationRequest {
  tags: string[];
}
