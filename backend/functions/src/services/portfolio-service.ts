import { randomUUID } from 'node:crypto';
import {
  CACHE_TAGS,
  cacheTagsForCollectionPublish,
  cacheTagsForSingletonPublish,
} from '@studio/api-client';
import {
  CONTENT_COLLECTIONS,
  DEFAULT_PAGE_SIZE,
  SINGLETON_DOC_IDS,
  SINGLETON_KEYS,
  SLUGGED_COLLECTIONS,
  type ActivityAction,
  type ActivityLog,
  type AdminListQuery,
  type AdminRecord,
  type ContactListQuery,
  type ContactMessage,
  type ContactMessageRecord,
  type ContentCollection,
  type ContentCollectionMap,
  type DashboardSummary,
  type DocumentId,
  type MediaAsset,
  type MediaAssetRecord,
  type MediaListQuery,
  type MediaProviderCapabilities,
  type Page,
  type PreviewLink,
  type ProjectCategoryContent,
  type ProjectContent,
  type ProjectTeaser,
  type PublicListQuery,
  type PublicProjectDetail,
  type PublicSiteBundle,
  type PublishResult,
  type PublishableDocument,
  type PublishableSingleton,
  type PublishedItem,
  type RevisionDocument,
  type SingletonKey,
  type SingletonMap,
  type StatusCounts,
} from '@studio/shared-types';
import {
  adminListQuerySchema,
  contactListQuerySchema,
  contactSubmissionSchema,
  createDefaultSingletonDraft,
  createEmptyContentDraft,
  createPreviewRequestSchema,
  detectContactSpamReason,
  draftContentSchemas,
  draftSingletonSchemas,
  mediaListQuerySchema,
  mediaUpdateRequestSchema,
  mediaUploadMetaSchema,
  publicListQuerySchema,
  publishContentSchemas,
  publishRequestSchema,
  publishSingletonSchemas,
  reorderRequestSchema,
  revertRequestSchema,
  updateContactMessageRequestSchema,
} from '@studio/validation';
import { Errors } from '../errors.js';
import { inspectImageBytes } from '../media/image-inspector.js';
import {
  propagateMediaReplacement,
  syncAllMediaUsage,
  toPublicMediaAsset,
} from '../media/usage-tracker.js';
import type { PortfolioRepositoryPort } from '../persistence/repository-port.js';
import type { MediaStoragePort, WebsiteCacheRevalidatorPort } from '../ports.js';
import {
  createSignedPreviewToken,
  hashClientIp,
  verifySignedPreviewToken,
} from '../security/crypto.js';

export interface PortfolioServiceConfig {
  previewSecret: string;
  contactIpSalt: string;
  websiteUrl: string;
  now?: (() => Date) | undefined;
}

export interface PortfolioServiceDeps {
  repo: PortfolioRepositoryPort;
  mediaStorage: MediaStoragePort;
  revalidator: WebsiteCacheRevalidatorPort;
  config: PortfolioServiceConfig;
}

function isSluggedCollection(collection: ContentCollection): boolean {
  return (SLUGGED_COLLECTIONS as readonly string[]).includes(collection);
}

function extractItemLabel(content: unknown): string | null {
  if (content === null || typeof content !== 'object') {
    return null;
  }
  const rec = content as Record<string, unknown>;
  for (const key of ['title', 'name', 'role', 'qualification', 'displayName', 'slug']) {
    const val = rec[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  return null;
}

function extractSlug(content: unknown): string | null {
  if (content === null || typeof content !== 'object') {
    return null;
  }
  const val = (content as Record<string, unknown>).slug;
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : null;
}

function toPublicContactMessage(record: ContactMessageRecord): ContactMessage {
  const { ipHash: _ip, userAgent: _ua, ...safe } = record;
  return safe;
}

function paginateItems<T extends { id: string }>(
  items: readonly T[],
  cursor: string | undefined,
  limit: number = DEFAULT_PAGE_SIZE,
): Page<T> {
  let startIndex = 0;
  if (cursor) {
    const idx = items.findIndex((item) => item.id === cursor);
    startIndex = idx >= 0 ? idx + 1 : items.length;
  }
  const slice = items.slice(startIndex, startIndex + limit);
  const hasMore = startIndex + limit < items.length;
  const last = slice[slice.length - 1];
  return {
    items: slice,
    nextCursor: hasMore && last ? last.id : null,
  };
}

export class PortfolioService {
  private readonly repo: PortfolioRepositoryPort;
  private readonly mediaStorage: MediaStoragePort;
  private readonly revalidator: WebsiteCacheRevalidatorPort;
  private readonly config: PortfolioServiceConfig;

  constructor(deps: PortfolioServiceDeps) {
    this.repo = deps.repo;
    this.mediaStorage = deps.mediaStorage;
    this.revalidator = deps.revalidator;
    this.config = deps.config;
  }

  private now(): Date {
    return this.config.now ? this.config.now() : new Date();
  }

  private isPreviewAuthorized(previewToken: string | null | undefined): boolean {
    if (!previewToken) {
      return false;
    }
    return (
      verifySignedPreviewToken(this.config.previewSecret, previewToken, this.now().getTime()) !==
      null
    );
  }

  private projectPublicItem<T>(
    doc: PublishableDocument<T>,
    allowDraftPreview: boolean,
  ): PublishedItem<T> | null {
    if (doc.status === 'archived') {
      return null;
    }
    if (allowDraftPreview) {
      return {
        ...doc.draft,
        id: doc.id,
        sortOrder: doc.sortOrder,
        publishedAt: doc.publishedAt ?? doc.updatedAt,
        updatedAt: doc.updatedAt,
      };
    }
    if (doc.status !== 'published' || doc.published === null) {
      return null;
    }
    return {
      ...doc.published,
      id: doc.id,
      sortOrder: doc.sortOrder,
      publishedAt: doc.publishedAt ?? doc.updatedAt,
      updatedAt: doc.updatedAt,
    };
  }

  private async logActivity(
    admin: AdminRecord,
    action: ActivityAction,
    collection: string,
    documentId: string,
    label: string | null,
    summary: string,
  ): Promise<void> {
    const entry: ActivityLog = {
      id: randomUUID(),
      actorId: admin.id,
      actorEmail: admin.email,
      action,
      target: {
        collection,
        documentId,
        label,
      },
      summary,
      createdAt: this.now().toISOString(),
    };
    await this.repo.appendActivity(entry);
  }

  private async assertUniqueSlug<C extends ContentCollection>(
    collection: C,
    candidateSlug: string | null,
    excludeId: DocumentId | null,
  ): Promise<void> {
    if (!isSluggedCollection(collection) || !candidateSlug) {
      return;
    }
    const existingDocs = await this.repo.listDocuments(collection);
    const duplicate = existingDocs.find((doc) => {
      if (excludeId && doc.id === excludeId) {
        return false;
      }
      const draftSlug = extractSlug(doc.draft);
      const pubSlug = extractSlug(doc.published);
      return draftSlug === candidateSlug || pubSlug === candidateSlug;
    });

    if (duplicate) {
      throw Errors.conflict(
        `Slug "${candidateSlug}" is already in use inside "${collection}". Choose a unique slug.`,
      );
    }
  }

  /* ======================================================================== */
  /*                                PUBLIC API                                */
  /* ======================================================================== */

  public async getPublicSingleton<K extends SingletonKey>(
    key: K,
    previewToken?: string | null,
  ): Promise<SingletonMap[K] | null> {
    const allowDraft = this.isPreviewAuthorized(previewToken);
    const doc = await this.repo.getSingleton(key);
    if (!doc) {
      return null;
    }
    if (allowDraft) {
      return doc.draft;
    }
    return doc.status === 'published' ? doc.published : null;
  }

  public async getPublicSiteBundle(previewToken?: string | null): Promise<PublicSiteBundle> {
    const [profile, settings, navigation, designTokens] = await Promise.all([
      this.getPublicSingleton('profile', previewToken),
      this.getPublicSingleton('website_settings', previewToken),
      this.getPublicSingleton('navigation', previewToken),
      this.getPublicSingleton('design_tokens', previewToken),
    ]);

    return {
      profile,
      settings,
      navigation,
      designTokens,
    };
  }

  public async listPublicItems<C extends ContentCollection>(
    collection: C,
    rawQuery: Record<string, string | undefined>,
    previewToken?: string | null,
  ): Promise<Page<PublishedItem<ContentCollectionMap[C]>>> {
    const parsedQuery = publicListQuerySchema.safeParse(rawQuery);
    if (!parsedQuery.success) {
      throw Errors.fromZod(parsedQuery.error, 'Invalid query parameters.');
    }
    const query: PublicListQuery = parsedQuery.data;
    const allowDraft = this.isPreviewAuthorized(previewToken);

    const rawDocs = await this.repo.listDocuments(collection);
    const projected = rawDocs
      .map((doc) => this.projectPublicItem(doc, allowDraft))
      .filter((item): item is PublishedItem<ContentCollectionMap[C]> => item !== null)
      .sort((a, b) => a.sortOrder - b.sortOrder || b.publishedAt.localeCompare(a.publishedAt));

    const filtered = projected.filter((item) => {
      const rec = item as unknown as Record<string, unknown>;
      if (query.featured !== undefined && Boolean(rec.featured) !== query.featured) {
        return false;
      }
      if (query.category !== undefined) {
        const matchCategory =
          rec.categoryId === query.category ||
          rec.category === query.category ||
          rec.kind === query.category;
        if (!matchCategory) {
          return false;
        }
      }
      if (query.collectionId !== undefined && rec.collectionId !== query.collectionId) {
        return false;
      }
      return true;
    });

    return paginateItems(filtered, query.cursor, query.limit ?? DEFAULT_PAGE_SIZE);
  }

  public async listAllPublicItems<C extends ContentCollection>(
    collection: C,
    previewToken?: string | null,
  ): Promise<PublishedItem<ContentCollectionMap[C]>[]> {
    const allowDraft = this.isPreviewAuthorized(previewToken);
    const rawDocs = await this.repo.listDocuments(collection);
    return rawDocs
      .map((doc) => this.projectPublicItem(doc, allowDraft))
      .filter((item): item is PublishedItem<ContentCollectionMap[C]> => item !== null)
      .sort((a, b) => a.sortOrder - b.sortOrder || b.publishedAt.localeCompare(a.publishedAt));
  }

  public async getPublicProjectDetail(
    slug: string,
    previewToken?: string | null,
  ): Promise<PublicProjectDetail> {
    const allProjects = await this.listAllPublicItems('projects', previewToken);
    const index = allProjects.findIndex((p) => p.slug === slug);
    const project = index >= 0 ? allProjects[index] : undefined;
    if (!project) {
      throw Errors.notFound(`Project "${slug}" was not found.`);
    }

    let category: PublishedItem<ProjectCategoryContent> | null = null;
    if (project.categoryId) {
      const categories = await this.listAllPublicItems('project_categories', previewToken);
      category = categories.find((c) => c.id === project.categoryId) ?? null;
    }

    let nextProject: PublishedItem<ProjectContent> | undefined;
    if (project.nextProjectId) {
      nextProject = allProjects.find((p) => p.id === project.nextProjectId && p.id !== project.id);
    }
    if (!nextProject && allProjects.length > 1) {
      nextProject = allProjects[(index + 1) % allProjects.length];
    }

    const next: ProjectTeaser | null = nextProject
      ? {
          id: nextProject.id,
          slug: nextProject.slug,
          title: nextProject.title,
          coverImage: nextProject.coverImage,
        }
      : null;

    return {
      project,
      category,
      next,
    };
  }

  public async getPublicItemBySlug<C extends 'graphic_design' | 'blog_posts'>(
    collection: C,
    slug: string,
    previewToken?: string | null,
  ): Promise<PublishedItem<ContentCollectionMap[C]>> {
    const items = await this.listAllPublicItems(collection, previewToken);
    const match = items.find((item) => item.slug === slug);
    if (!match) {
      throw Errors.notFound(`Published item "${slug}" was not found.`);
    }
    return match;
  }

  public async submitPublicContact(
    rawPayload: unknown,
    rawClientIp: string,
    userAgent: string | null,
  ): Promise<{ received: true; id: string }> {
    const nowMs = this.now().getTime();
    const ipHash = hashClientIp(this.config.contactIpSalt, rawClientIp);

    const rate = await this.repo.consumeRateLimit(`contact:${ipHash}`, 5, 10 * 60_000, nowMs);
    if (!rate.allowed) {
      throw Errors.rateLimited('Too many contact submissions. Please wait a few minutes.');
    }

    const parsed = contactSubmissionSchema.safeParse(rawPayload);
    if (!parsed.success) {
      throw Errors.fromZod(parsed.error, 'Please review the contact form fields.');
    }

    const spamReason = detectContactSpamReason(parsed.data, nowMs);
    if (spamReason === 'submitted_too_fast' || spamReason === 'clock_skew') {
      throw Errors.badRequest('Submission completed too quickly. Please try again.');
    }

    const isoNow = new Date(nowMs).toISOString();
    const id = randomUUID();

    const record: ContactMessageRecord = {
      id,
      name: parsed.data.name,
      email: parsed.data.email,
      subject: parsed.data.subject,
      message: parsed.data.message,
      inquiryType: parsed.data.inquiryType,
      status: spamReason === 'honeypot' ? 'spam' : 'new',
      createdAt: isoNow,
      updatedAt: isoNow,
      ipHash,
      userAgent: userAgent ? userAgent.slice(0, 256) : null,
    };

    await this.repo.createContactRecord(record);
    return { received: true, id };
  }

  /* ======================================================================== */
  /*                                ADMIN API                                 */
  /* ======================================================================== */

  public async getOrInitSingleton<K extends SingletonKey>(
    key: K,
    admin: AdminRecord,
  ): Promise<PublishableSingleton<SingletonMap[K]>> {
    const existing = await this.repo.getSingleton(key);
    if (existing) {
      return existing;
    }

    const isoNow = this.now().toISOString();
    const initial: PublishableSingleton<SingletonMap[K]> = {
      id: SINGLETON_DOC_IDS[key],
      status: 'draft',
      publishedAt: null,
      publishedRevision: 0,
      hasUnpublishedChanges: true,
      draft: createDefaultSingletonDraft(key),
      published: null,
      createdAt: isoNow,
      updatedAt: isoNow,
      createdBy: admin.id,
      updatedBy: admin.id,
    };
    await this.repo.saveSingleton(key, initial, null);
    return initial;
  }

  public async updateSingletonDraft<K extends SingletonKey>(
    key: K,
    rawBody: unknown,
    admin: AdminRecord,
  ): Promise<PublishableSingleton<SingletonMap[K]>> {
    if (rawBody === null || typeof rawBody !== 'object') {
      throw Errors.badRequest('Expected a JSON object body.');
    }
    const body = rawBody as { draft?: unknown; expectedUpdatedAt?: unknown };
    if (typeof body.expectedUpdatedAt !== 'string' || body.expectedUpdatedAt.length === 0) {
      throw Errors.badRequest('Missing expectedUpdatedAt concurrency token.');
    }
    if (body.draft === null || typeof body.draft !== 'object') {
      throw Errors.badRequest('Missing draft object.');
    }

    const current = await this.getOrInitSingleton(key, admin);
    const mergedCandidate = {
      ...current.draft,
      ...(body.draft as Record<string, unknown>),
    };

    const schema = draftSingletonSchemas[key];
    const validated = schema.safeParse(mergedCandidate);
    if (!validated.success) {
      throw Errors.fromZod(validated.error, `Invalid ${key} draft.`);
    }

    const isoNow = this.now().toISOString();
    const updated: PublishableSingleton<SingletonMap[K]> = {
      ...current,
      draft: validated.data,
      hasUnpublishedChanges:
        current.published === null ||
        JSON.stringify(validated.data) !== JSON.stringify(current.published),
      updatedAt: isoNow,
      updatedBy: admin.id,
    };

    await this.repo.saveSingleton(key, updated, body.expectedUpdatedAt);
    await syncAllMediaUsage(this.repo);
    await this.logActivity(
      admin,
      'update',
      key,
      SINGLETON_DOC_IDS[key],
      key,
      `Saved ${key.replace('_', ' ')} draft`,
    );
    return updated;
  }

  public async publishSingleton<K extends SingletonKey>(
    key: K,
    rawBody: unknown,
    admin: AdminRecord,
  ): Promise<PublishResult<PublishableSingleton<SingletonMap[K]>>> {
    const parsedReq = publishRequestSchema.safeParse(rawBody);
    if (!parsedReq.success) {
      throw Errors.fromZod(parsedReq.error, 'Invalid publish request.');
    }

    const current = await this.getOrInitSingleton(key, admin);
    const publishSchema = publishSingletonSchemas[key];
    const validated = publishSchema.safeParse(current.draft);
    if (!validated.success) {
      throw Errors.fromZod(
        validated.error,
        `Cannot publish ${key.replace('_', ' ')}: validation requirements are not yet met.`,
      );
    }

    const isoNow = this.now().toISOString();
    const nextRevision = current.publishedRevision + 1;
    const publishedSnapshot = structuredClone(validated.data);

    const updatedDoc: PublishableSingleton<SingletonMap[K]> = {
      ...current,
      status: 'published',
      publishedAt: isoNow,
      publishedRevision: nextRevision,
      hasUnpublishedChanges: false,
      draft: publishedSnapshot,
      published: structuredClone(publishedSnapshot),
      updatedAt: isoNow,
      updatedBy: admin.id,
    };

    const revisionDoc: RevisionDocument<SingletonMap[K]> = {
      id: String(nextRevision),
      revision: nextRevision,
      snapshot: structuredClone(publishedSnapshot),
      publishedAt: isoNow,
      publishedBy: admin.id,
      note: parsedReq.data.note,
    };

    await this.repo.saveSingletonPublish(
      key,
      updatedDoc,
      revisionDoc,
      parsedReq.data.expectedUpdatedAt,
    );
    await syncAllMediaUsage(this.repo);

    const { revalidated } = await this.revalidator.revalidateTags(
      cacheTagsForSingletonPublish(key),
    );

    await this.logActivity(
      admin,
      'publish',
      key,
      SINGLETON_DOC_IDS[key],
      key,
      `Published ${key.replace('_', ' ')} (rev ${nextRevision})`,
    );

    return {
      document: updatedDoc,
      revision: nextRevision,
      revalidated,
    };
  }

  public async listSingletonRevisions<K extends SingletonKey>(
    key: K,
  ): Promise<RevisionDocument<SingletonMap[K]>[]> {
    return this.repo.listSingletonRevisions(key);
  }

  public async revertSingleton<K extends SingletonKey>(
    key: K,
    rawBody: unknown,
    admin: AdminRecord,
  ): Promise<PublishableSingleton<SingletonMap[K]>> {
    const parsedReq = revertRequestSchema.safeParse(rawBody);
    if (!parsedReq.success) {
      throw Errors.fromZod(parsedReq.error, 'Invalid revert request.');
    }

    const current = await this.getOrInitSingleton(key, admin);
    const rev = await this.repo.getSingletonRevision(key, parsedReq.data.revision);
    if (!rev) {
      throw Errors.notFound(`Revision ${parsedReq.data.revision} does not exist for "${key}".`);
    }

    const isoNow = this.now().toISOString();
    const updated: PublishableSingleton<SingletonMap[K]> = {
      ...current,
      draft: structuredClone(rev.snapshot),
      hasUnpublishedChanges:
        current.published === null ||
        JSON.stringify(rev.snapshot) !== JSON.stringify(current.published),
      updatedAt: isoNow,
      updatedBy: admin.id,
    };

    await this.repo.saveSingleton(key, updated, null);
    await syncAllMediaUsage(this.repo);
    await this.logActivity(
      admin,
      'revert',
      key,
      SINGLETON_DOC_IDS[key],
      key,
      `Restored ${key.replace('_', ' ')} draft from revision ${rev.revision}`,
    );
    return updated;
  }

  /* ------------------------- Content Collections -------------------------- */

  public async listAdminCollection<C extends ContentCollection>(
    collection: C,
    rawQuery: Record<string, string | undefined>,
  ): Promise<Page<PublishableDocument<ContentCollectionMap[C]>>> {
    const parsed = adminListQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      throw Errors.fromZod(parsed.error, 'Invalid admin list query.');
    }
    const query: AdminListQuery = parsed.data;
    const docs = await this.repo.listDocuments(collection);

    const searchLower = query.search?.trim().toLowerCase();
    const filtered = docs.filter((doc) => {
      if (query.status && doc.status !== query.status) {
        return false;
      }
      if (searchLower) {
        const label = (extractItemLabel(doc.draft) ?? '').toLowerCase();
        const slug = (extractSlug(doc.draft) ?? '').toLowerCase();
        if (!label.includes(searchLower) && !slug.includes(searchLower)) {
          return false;
        }
      }
      return true;
    });

    const sortField = query.sort ?? 'sortOrder';
    const dir = query.direction ?? (sortField === 'sortOrder' ? 'asc' : 'desc');
    const factor = dir === 'asc' ? 1 : -1;

    filtered.sort((a, b) => {
      if (sortField === 'sortOrder') {
        const aOrder = typeof a.sortOrder === 'number' ? a.sortOrder : 0;
        const bOrder = typeof b.sortOrder === 'number' ? b.sortOrder : 0;
        const aUpdated = a.updatedAt || '';
        const bUpdated = b.updatedAt || '';
        return (aOrder - bOrder) * factor || bUpdated.localeCompare(aUpdated);
      }
      const av = String(a[sortField] ?? '');
      const bv = String(b[sortField] ?? '');
      return av.localeCompare(bv) * factor;
    });

    return paginateItems(filtered, query.cursor, query.limit ?? DEFAULT_PAGE_SIZE);
  }

  public async getAdminDocument<C extends ContentCollection>(
    collection: C,
    id: DocumentId,
  ): Promise<PublishableDocument<ContentCollectionMap[C]>> {
    const doc = await this.repo.getDocument(collection, id);
    if (!doc) {
      throw Errors.notFound(`Item "${id}" was not found in "${collection}".`);
    }
    return doc;
  }

  public async createAdminDocument<C extends ContentCollection>(
    collection: C,
    rawBody: unknown,
    admin: AdminRecord,
  ): Promise<PublishableDocument<ContentCollectionMap[C]>> {
    const partialDraft =
      rawBody !== null &&
      typeof rawBody === 'object' &&
      'draft' in rawBody &&
      rawBody.draft !== null &&
      typeof rawBody.draft === 'object'
        ? (rawBody.draft as Record<string, unknown>)
        : {};

    const template = createEmptyContentDraft(collection);
    const merged = { ...template, ...partialDraft };
    const validated = draftContentSchemas[collection].safeParse(merged);
    if (!validated.success) {
      throw Errors.fromZod(validated.error, `Invalid ${collection} draft.`);
    }

    await this.assertUniqueSlug(collection, extractSlug(validated.data), null);

    const isoNow = this.now().toISOString();
    const sortOrder = await this.repo.nextSortOrder(collection);
    const id = randomUUID();

    const doc: PublishableDocument<ContentCollectionMap[C]> = {
      id,
      sortOrder,
      status: 'draft',
      publishedAt: null,
      publishedRevision: 0,
      hasUnpublishedChanges: true,
      draft: validated.data,
      published: null,
      createdAt: isoNow,
      updatedAt: isoNow,
      createdBy: admin.id,
      updatedBy: admin.id,
    };

    await this.repo.createDocument(collection, doc);
    await syncAllMediaUsage(this.repo);

    const label = extractItemLabel(doc.draft);
    await this.logActivity(
      admin,
      'create',
      collection,
      id,
      label,
      `Created draft in ${collection}${label ? `: "${label}"` : ''}`,
    );
    return doc;
  }

  public async updateAdminDraft<C extends ContentCollection>(
    collection: C,
    id: DocumentId,
    rawBody: unknown,
    admin: AdminRecord,
  ): Promise<PublishableDocument<ContentCollectionMap[C]>> {
    if (rawBody === null || typeof rawBody !== 'object') {
      throw Errors.badRequest('Expected a JSON object body.');
    }
    const body = rawBody as { draft?: unknown; expectedUpdatedAt?: unknown };
    if (typeof body.expectedUpdatedAt !== 'string' || body.expectedUpdatedAt.length === 0) {
      throw Errors.badRequest('Missing expectedUpdatedAt concurrency token.');
    }
    if (body.draft === null || typeof body.draft !== 'object') {
      throw Errors.badRequest('Missing draft object.');
    }

    const existing = await this.getAdminDocument(collection, id);
    const merged = { ...existing.draft, ...(body.draft as Record<string, unknown>) };
    const validated = draftContentSchemas[collection].safeParse(merged);
    if (!validated.success) {
      throw Errors.fromZod(validated.error, `Invalid ${collection} draft.`);
    }

    await this.assertUniqueSlug(collection, extractSlug(validated.data), id);

    const isoNow = this.now().toISOString();
    const updated: PublishableDocument<ContentCollectionMap[C]> = {
      ...existing,
      draft: validated.data,
      hasUnpublishedChanges:
        existing.published === null ||
        JSON.stringify(validated.data) !== JSON.stringify(existing.published),
      updatedAt: isoNow,
      updatedBy: admin.id,
    };

    await this.repo.saveDocument(collection, updated, body.expectedUpdatedAt);
    await syncAllMediaUsage(this.repo);

    const label = extractItemLabel(updated.draft);
    await this.logActivity(
      admin,
      'update',
      collection,
      id,
      label,
      `Updated draft in ${collection}${label ? `: "${label}"` : ''}`,
    );
    return updated;
  }

  public async publishAdminDocument<C extends ContentCollection>(
    collection: C,
    id: DocumentId,
    rawBody: unknown,
    admin: AdminRecord,
  ): Promise<PublishResult<PublishableDocument<ContentCollectionMap[C]>>> {
    const parsedReq = publishRequestSchema.safeParse(rawBody);
    if (!parsedReq.success) {
      throw Errors.fromZod(parsedReq.error, 'Invalid publish request.');
    }

    const existing = await this.getAdminDocument(collection, id);
    const validated = publishContentSchemas[collection].safeParse(existing.draft);
    if (!validated.success) {
      throw Errors.fromZod(
        validated.error,
        'Cannot publish yet: required fields or accessibility checks are incomplete.',
      );
    }

    const nextSlug = extractSlug(validated.data);
    const previousSlug = extractSlug(existing.published);
    await this.assertUniqueSlug(collection, nextSlug, id);

    const isoNow = this.now().toISOString();
    const nextRevision = existing.publishedRevision + 1;
    const snapshot = structuredClone(validated.data);

    const updatedDoc: PublishableDocument<ContentCollectionMap[C]> = {
      ...existing,
      status: 'published',
      publishedAt: isoNow,
      publishedRevision: nextRevision,
      hasUnpublishedChanges: false,
      draft: snapshot,
      published: structuredClone(snapshot),
      updatedAt: isoNow,
      updatedBy: admin.id,
    };

    const revisionDoc: RevisionDocument<ContentCollectionMap[C]> = {
      id: String(nextRevision),
      revision: nextRevision,
      snapshot: structuredClone(snapshot),
      publishedAt: isoNow,
      publishedBy: admin.id,
      note: parsedReq.data.note,
    };

    await this.repo.saveDocumentPublish(
      collection,
      updatedDoc,
      revisionDoc,
      parsedReq.data.expectedUpdatedAt,
    );
    await syncAllMediaUsage(this.repo);

    const tags = [
      ...cacheTagsForCollectionPublish(collection, nextSlug),
      ...(previousSlug && previousSlug !== nextSlug
        ? cacheTagsForCollectionPublish(collection, previousSlug)
        : []),
    ];
    const { revalidated } = await this.revalidator.revalidateTags(tags);

    const label = extractItemLabel(updatedDoc.published);
    await this.logActivity(
      admin,
      'publish',
      collection,
      id,
      label,
      `Published ${collection} item${label ? ` "${label}"` : ''} (rev ${nextRevision})`,
    );

    return {
      document: updatedDoc,
      revision: nextRevision,
      revalidated,
    };
  }

  public async unpublishAdminDocument<C extends ContentCollection>(
    collection: C,
    id: DocumentId,
    admin: AdminRecord,
  ): Promise<PublishableDocument<ContentCollectionMap[C]>> {
    const existing = await this.getAdminDocument(collection, id);
    const prevSlug = extractSlug(existing.published);
    const isoNow = this.now().toISOString();

    const updated: PublishableDocument<ContentCollectionMap[C]> = {
      ...existing,
      status: 'draft',
      publishedAt: null,
      published: null,
      hasUnpublishedChanges: true,
      updatedAt: isoNow,
      updatedBy: admin.id,
    };

    await this.repo.saveDocument(collection, updated, null);
    await this.revalidator.revalidateTags(cacheTagsForCollectionPublish(collection, prevSlug));

    const label = extractItemLabel(updated.draft);
    await this.logActivity(
      admin,
      'unpublish',
      collection,
      id,
      label,
      `Unpublished ${collection} item${label ? ` "${label}"` : ''}`,
    );
    return updated;
  }

  public async archiveAdminDocument<C extends ContentCollection>(
    collection: C,
    id: DocumentId,
    admin: AdminRecord,
  ): Promise<PublishableDocument<ContentCollectionMap[C]>> {
    const existing = await this.getAdminDocument(collection, id);
    const prevSlug = extractSlug(existing.published);
    const isoNow = this.now().toISOString();

    const updated: PublishableDocument<ContentCollectionMap[C]> = {
      ...existing,
      status: 'archived',
      publishedAt: null,
      published: null,
      hasUnpublishedChanges: true,
      updatedAt: isoNow,
      updatedBy: admin.id,
    };

    await this.repo.saveDocument(collection, updated, null);
    if (prevSlug || existing.status === 'published') {
      await this.revalidator.revalidateTags(cacheTagsForCollectionPublish(collection, prevSlug));
    }

    const label = extractItemLabel(updated.draft);
    await this.logActivity(
      admin,
      'archive',
      collection,
      id,
      label,
      `Archived ${collection} item${label ? ` "${label}"` : ''}`,
    );
    return updated;
  }

  public async restoreAdminDocument<C extends ContentCollection>(
    collection: C,
    id: DocumentId,
    admin: AdminRecord,
  ): Promise<PublishableDocument<ContentCollectionMap[C]>> {
    const existing = await this.getAdminDocument(collection, id);
    const isoNow = this.now().toISOString();

    const updated: PublishableDocument<ContentCollectionMap[C]> = {
      ...existing,
      status: 'draft',
      updatedAt: isoNow,
      updatedBy: admin.id,
    };

    await this.repo.saveDocument(collection, updated, null);
    const label = extractItemLabel(updated.draft);
    await this.logActivity(
      admin,
      'restore',
      collection,
      id,
      label,
      `Restored ${collection} item${label ? ` "${label}"` : ''} to draft`,
    );
    return updated;
  }

  public async deleteAdminDocument<C extends ContentCollection>(
    collection: C,
    id: DocumentId,
    admin: AdminRecord,
  ): Promise<{ deleted: true; id: DocumentId }> {
    const existing = await this.getAdminDocument(collection, id);
    const prevSlug = extractSlug(existing.published);
    const label = extractItemLabel(existing.draft);

    await this.repo.deleteDocument(collection, id);
    await syncAllMediaUsage(this.repo);

    if (existing.status === 'published') {
      await this.revalidator.revalidateTags(cacheTagsForCollectionPublish(collection, prevSlug));
    }

    await this.logActivity(
      admin,
      'delete',
      collection,
      id,
      label,
      `Deleted ${collection} item${label ? ` "${label}"` : ''}`,
    );
    return { deleted: true, id };
  }

  public async reorderAdminCollection<C extends ContentCollection>(
    collection: C,
    rawBody: unknown,
    admin: AdminRecord,
  ): Promise<{ updated: number }> {
    const parsed = reorderRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw Errors.fromZod(parsed.error, 'Invalid reorder payload.');
    }

    const isoNow = this.now().toISOString();
    const updated = await this.repo.reorderDocuments(
      collection,
      parsed.data.orderedIds,
      admin.id,
      isoNow,
    );
    await this.revalidator.revalidateTags(cacheTagsForCollectionPublish(collection, null));
    await this.logActivity(
      admin,
      'reorder',
      collection,
      collection,
      collection,
      `Reordered ${updated} items in ${collection}`,
    );

    return { updated };
  }

  public async listAdminRevisions<C extends ContentCollection>(
    collection: C,
    id: DocumentId,
  ): Promise<RevisionDocument<ContentCollectionMap[C]>[]> {
    await this.getAdminDocument(collection, id);
    return this.repo.listRevisions(collection, id);
  }

  public async revertAdminDocument<C extends ContentCollection>(
    collection: C,
    id: DocumentId,
    rawBody: unknown,
    admin: AdminRecord,
  ): Promise<PublishableDocument<ContentCollectionMap[C]>> {
    const parsed = revertRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw Errors.fromZod(parsed.error, 'Invalid revert request.');
    }

    const existing = await this.getAdminDocument(collection, id);
    const rev = await this.repo.getRevision(collection, id, parsed.data.revision);
    if (!rev) {
      throw Errors.notFound(`Revision ${parsed.data.revision} was not found.`);
    }

    const isoNow = this.now().toISOString();
    const updated: PublishableDocument<ContentCollectionMap[C]> = {
      ...existing,
      draft: structuredClone(rev.snapshot),
      hasUnpublishedChanges:
        existing.published === null ||
        JSON.stringify(rev.snapshot) !== JSON.stringify(existing.published),
      updatedAt: isoNow,
      updatedBy: admin.id,
    };

    await this.repo.saveDocument(collection, updated, null);
    await syncAllMediaUsage(this.repo);

    const label = extractItemLabel(updated.draft);
    await this.logActivity(
      admin,
      'revert',
      collection,
      id,
      label,
      `Reverted ${collection} draft${label ? ` "${label}"` : ''} to revision ${rev.revision}`,
    );
    return updated;
  }

  /* ----------------------------- Media Library ---------------------------- */

  public getMediaCapabilities(): MediaProviderCapabilities {
    return this.mediaStorage.capabilities;
  }

  public async listAdminMedia(
    rawQuery: Record<string, string | undefined>,
  ): Promise<Page<MediaAsset>> {
    const parsed = mediaListQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      throw Errors.fromZod(parsed.error, 'Invalid media query.');
    }
    const query: MediaListQuery = parsed.data;
    const records = await this.repo.listMediaRecords();
    const searchLower = query.search?.trim().toLowerCase();

    const filtered = records
      .filter((rec) => {
        if (query.category && rec.category !== query.category) {
          return false;
        }
        if (searchLower) {
          const hay =
            `${rec.originalFilename} ${rec.alt} ${rec.caption ?? ''} ${rec.tags.join(' ')}`.toLowerCase();
          if (!hay.includes(searchLower)) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(toPublicMediaAsset);

    return paginateItems(filtered, query.cursor, query.limit ?? DEFAULT_PAGE_SIZE);
  }

  public async uploadAdminMedia(
    bytes: Uint8Array,
    originalFilename: string,
    rawMeta: unknown,
    admin: AdminRecord,
  ): Promise<MediaAsset> {
    const nowMs = this.now().getTime();
    const rate = await this.repo.consumeRateLimit(`upload:${admin.id}`, 120, 10 * 60_000, nowMs);
    if (!rate.allowed) {
      throw Errors.rateLimited('Upload rate limit reached. Please wait a moment and try again.');
    }

    const parsedMeta = mediaUploadMetaSchema.safeParse(rawMeta);
    if (!parsedMeta.success) {
      throw Errors.fromZod(parsedMeta.error, 'Invalid media metadata.');
    }
    const meta = parsedMeta.data;

    let oldRecord: MediaAssetRecord | null = null;
    if (meta.replaceMediaId) {
      oldRecord = await this.repo.getMediaRecord(meta.replaceMediaId);
    }

    const inspected = inspectImageBytes(bytes);
    const stored = await this.mediaStorage.upload({
      bytes,
      mimeType: inspected.mimeType,
      filename: originalFilename || 'upload',
    });

    const isoNow = new Date(nowMs).toISOString();
    const mediaId = randomUUID();

    const record: MediaAssetRecord = {
      id: mediaId,
      provider: stored.provider,
      providerAssetId: stored.providerAssetId,
      url: stored.url,
      displayUrl: stored.displayUrl,
      thumbUrl: stored.thumbUrl,
      mediumUrl: stored.mediumUrl,
      width: stored.width,
      height: stored.height,
      sizeBytes: stored.sizeBytes,
      mimeType: stored.mimeType,
      originalFilename: originalFilename.slice(0, 180) || 'image',
      alt: meta.alt,
      caption: meta.caption,
      tags: meta.tags,
      category: meta.category,
      usage: [],
      replacedBy: null,
      createdAt: isoNow,
      updatedAt: isoNow,
      uploadedBy: admin.id,
      providerDeleteUrl: stored.providerDeleteUrl,
    };

    await this.repo.saveMediaRecord(record);
    const publicAsset = toPublicMediaAsset(record);

    if (meta.replaceMediaId) {
      if (oldRecord) {
        await this.repo.saveMediaRecord({
          ...oldRecord,
          replacedBy: mediaId,
          updatedAt: isoNow,
        });
      }
      await propagateMediaReplacement(
        this.repo,
        meta.replaceMediaId,
        publicAsset,
        admin.id,
        isoNow,
      );
      if (meta.category === 'profile') {
        const profileDoc = await this.repo.getSingleton('profile');
        if (profileDoc) {
          const nextPortrait = {
            mediaId: publicAsset.id,
            url: publicAsset.url,
            thumbUrl: publicAsset.thumbUrl,
            width: publicAsset.width,
            height: publicAsset.height,
            alt: publicAsset.alt,
            blurDataUrl: null,
          };
          const nextDraft = { ...profileDoc.draft, portrait: nextPortrait };
          const nextPublished = profileDoc.published
            ? { ...profileDoc.published, portrait: nextPortrait }
            : nextDraft;
          await this.repo.saveSingleton(
            'profile',
            {
              ...profileDoc,
              draft: nextDraft,
              published: nextPublished,
              status: 'published',
              hasUnpublishedChanges: false,
              updatedAt: isoNow,
              publishedAt: isoNow,
              updatedBy: admin.id,
            },
            null,
          );
        }
      }
      await syncAllMediaUsage(this.repo);
      await this.revalidator.revalidateTags([
        CACHE_TAGS.siteBundle,
        CACHE_TAGS.singleton('profile'),
        CACHE_TAGS.singleton('website_settings'),
        CACHE_TAGS.collection('projects'),
        CACHE_TAGS.collection('graphic_design'),
        CACHE_TAGS.collection('photography'),
        CACHE_TAGS.collection('blog_posts'),
      ]);
      const refreshed = await this.repo.getMediaRecord(mediaId);
      await this.logActivity(
        admin,
        'replace-media',
        'media',
        mediaId,
        record.originalFilename,
        `Replaced media "${oldRecord?.originalFilename ?? meta.replaceMediaId}" with "${record.originalFilename}"`,
      );
      return refreshed ? toPublicMediaAsset(refreshed) : publicAsset;
    }

    if (meta.category === 'profile') {
      const profileDoc = await this.repo.getSingleton('profile');
      if (profileDoc) {
        const nextPortrait = {
          mediaId: publicAsset.id,
          url: publicAsset.url,
          thumbUrl: publicAsset.thumbUrl,
          width: publicAsset.width,
          height: publicAsset.height,
          alt: publicAsset.alt,
          blurDataUrl: null,
        };
        const nextDraft = { ...profileDoc.draft, portrait: nextPortrait };
        const nextPublished = profileDoc.published
          ? { ...profileDoc.published, portrait: nextPortrait }
          : nextDraft;
        await this.repo.saveSingleton(
          'profile',
          {
            ...profileDoc,
            draft: nextDraft,
            published: nextPublished,
            status: 'published',
            hasUnpublishedChanges: false,
            updatedAt: isoNow,
            publishedAt: isoNow,
            updatedBy: admin.id,
          },
          null,
        );
        await syncAllMediaUsage(this.repo);
        await this.revalidator.revalidateTags(cacheTagsForSingletonPublish('profile'));
      }
    }

    await this.logActivity(
      admin,
      'upload',
      'media',
      mediaId,
      record.originalFilename,
      `Uploaded media "${record.originalFilename}"`,
    );
    const refreshed = await this.repo.getMediaRecord(mediaId);
    return refreshed ? toPublicMediaAsset(refreshed) : publicAsset;
  }

  public async updateAdminMediaMetadata(
    id: DocumentId,
    rawBody: unknown,
    admin: AdminRecord,
  ): Promise<MediaAsset> {
    const parsed = mediaUpdateRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw Errors.fromZod(parsed.error, 'Invalid media metadata update.');
    }

    const existing = await this.repo.getMediaRecord(id);
    if (!existing) {
      throw Errors.notFound(`Media asset "${id}" was not found.`);
    }

    const isoNow = this.now().toISOString();
    const updated: MediaAssetRecord = {
      ...existing,
      ...(parsed.data.alt !== undefined ? { alt: parsed.data.alt } : {}),
      ...(parsed.data.caption !== undefined ? { caption: parsed.data.caption } : {}),
      ...(parsed.data.category !== undefined ? { category: parsed.data.category } : {}),
      ...(parsed.data.tags !== undefined ? { tags: parsed.data.tags } : {}),
      updatedAt: isoNow,
    };

    await this.repo.saveMediaRecord(updated);
    await this.logActivity(
      admin,
      'update',
      'media',
      id,
      updated.originalFilename,
      `Updated metadata for "${updated.originalFilename}"`,
    );
    return toPublicMediaAsset(updated);
  }

  public async deleteAdminMedia(
    id: DocumentId,
    admin: AdminRecord,
  ): Promise<{ deleted: true; id: DocumentId; remoteDeleted: boolean }> {
    await syncAllMediaUsage(this.repo);
    const existing = await this.repo.getMediaRecord(id);
    if (!existing) {
      throw Errors.notFound(`Media asset "${id}" was not found.`);
    }

    if (existing.usage.length > 0) {
      const refs = existing.usage.map((u) => `${u.collection}/${u.documentId}`).join(', ');
      throw Errors.conflict(
        `Cannot delete media while referenced by content (${refs}). Replace or remove those references first.`,
      );
    }

    const remoteDeleted = await this.mediaStorage.deleteRemote({
      providerAssetId: existing.providerAssetId,
      providerDeleteUrl: existing.providerDeleteUrl,
    });
    await this.repo.deleteMediaRecord(id);

    await this.logActivity(
      admin,
      'delete',
      'media',
      id,
      existing.originalFilename,
      `Removed media "${existing.originalFilename}" from library`,
    );

    return { deleted: true, id, remoteDeleted };
  }

  /* ----------------------- Contact Inbox & Operations --------------------- */

  public async listContactMessages(
    rawQuery: Record<string, string | undefined>,
  ): Promise<Page<ContactMessage>> {
    const parsed = contactListQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      throw Errors.fromZod(parsed.error, 'Invalid contact list query.');
    }
    const query: ContactListQuery = parsed.data;
    const records = await this.repo.listContactRecords();

    const filtered = records
      .filter((r) => (query.status ? r.status === query.status : r.status !== 'spam'))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(toPublicContactMessage);

    return paginateItems(filtered, query.cursor, query.limit ?? DEFAULT_PAGE_SIZE);
  }

  public async updateContactMessageStatus(
    id: DocumentId,
    rawBody: unknown,
    admin: AdminRecord,
  ): Promise<ContactMessage> {
    const parsed = updateContactMessageRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw Errors.fromZod(parsed.error, 'Invalid contact status update.');
    }

    const isoNow = this.now().toISOString();
    const updated = await this.repo.updateContactStatus(id, parsed.data.status, isoNow);
    if (!updated) {
      throw Errors.notFound(`Contact message "${id}" was not found.`);
    }

    await this.logActivity(
      admin,
      'update',
      'contact_messages',
      id,
      updated.email,
      `Marked inquiry from ${updated.name} as ${updated.status}`,
    );
    return toPublicContactMessage(updated);
  }

  public async deleteContactMessage(
    id: DocumentId,
    admin: AdminRecord,
  ): Promise<{ deleted: true; id: DocumentId }> {
    const existing = await this.repo.getContactRecord(id);
    if (!existing) {
      throw Errors.notFound(`Contact message "${id}" was not found.`);
    }
    await this.repo.deleteContactRecord(id);
    await this.logActivity(
      admin,
      'delete',
      'contact_messages',
      id,
      existing.email,
      `Deleted contact inquiry from ${existing.name}`,
    );
    return { deleted: true, id };
  }

  public async getDashboardSummary(): Promise<DashboardSummary> {
    const contentCounts = {} as Record<ContentCollection, StatusCounts>;
    let lastPublishedAt: string | null = null;

    const considerPublishedAt = (ts: string | null) => {
      if (ts && (!lastPublishedAt || ts.localeCompare(lastPublishedAt) > 0)) {
        lastPublishedAt = ts;
      }
    };

    for (const collection of CONTENT_COLLECTIONS) {
      const docs = await this.repo.listDocuments(collection);
      const counts: StatusCounts = { draft: 0, published: 0, archived: 0 };
      for (const doc of docs) {
        counts[doc.status] += 1;
        considerPublishedAt(doc.publishedAt);
      }
      contentCounts[collection] = counts;
    }

    for (const key of SINGLETON_KEYS) {
      const s = await this.repo.getSingleton(key);
      if (s) {
        considerPublishedAt(s.publishedAt);
      }
    }

    const [mediaRecords, contactRecords, recentActivity] = await Promise.all([
      this.repo.listMediaRecords(),
      this.repo.listContactRecords(),
      this.repo.listRecentActivity(15),
    ]);

    const nonSpamContacts = contactRecords.filter((c) => c.status !== 'spam');
    const unreadContacts = nonSpamContacts.filter((c) => c.status === 'new');

    return {
      content: contentCounts,
      mediaAssets: mediaRecords.length,
      contactMessages: {
        total: nonSpamContacts.length,
        unread: unreadContacts.length,
      },
      recentActivity,
      lastPublishedAt,
    };
  }

  public createPreviewLink(rawBody: unknown, admin: AdminRecord): PreviewLink {
    const parsed = createPreviewRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw Errors.fromZod(parsed.error, 'Invalid preview target path.');
    }

    const exp = this.now().getTime() + 15 * 60_000;
    const token = createSignedPreviewToken(this.config.previewSecret, {
      actorId: admin.id,
      exp,
    });

    const base = this.config.websiteUrl.replace(/\/+$/, '');
    const url = `${base}/api/preview?token=${encodeURIComponent(token)}&path=${encodeURIComponent(parsed.data.path)}`;

    return {
      url,
      expiresAt: new Date(exp).toISOString(),
    };
  }
}
