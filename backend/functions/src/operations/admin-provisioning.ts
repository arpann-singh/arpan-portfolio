import { z } from 'zod';
import {
  ADMIN_ROLES,
  DEFAULT_PROJECT_CATEGORIES,
  SINGLETON_DOC_IDS,
  type AdminRecord,
  type ProjectCategoryContent,
  type PublishableDocument,
  type PublishableSingleton,
  type RevisionDocument,
  type SingletonKey,
  type SingletonMap,
} from '@studio/shared-types';
import { createDefaultSingletonDraft, publishSingletonSchemas } from '@studio/validation';
import type { PortfolioRepositoryPort } from '../persistence/repository-port.js';

export const provisionAdminInputSchema = z.object({
  clerkUserId: z
    .string()
    .trim()
    .min(3, 'clerkUserId must be at least 3 characters')
    .max(128, 'clerkUserId must be at most 128 characters'),
  email: z.email('email must be a valid email address').transform((v) => v.toLowerCase()),
  displayName: z.string().trim().min(1).max(120).nullable().default(null),
  role: z.enum(ADMIN_ROLES).default('owner'),
  active: z.boolean().default(true),
});

export type ProvisionAdminInput = z.input<typeof provisionAdminInputSchema>;

/**
 * Creates or updates a server-controlled `admins/{clerkUserId}` allowlist record.
 * Preserves `createdAt` and `lastSeenAt` when updating an existing administrator.
 */
export async function provisionAdminRecord(
  repo: PortfolioRepositoryPort,
  rawInput: ProvisionAdminInput,
  now: Date = new Date(),
): Promise<{ record: AdminRecord; created: boolean }> {
  const input = provisionAdminInputSchema.parse(rawInput);
  const nowIso = now.toISOString();
  const existing = await repo.getAdmin(input.clerkUserId);

  const record: AdminRecord = {
    id: input.clerkUserId,
    email: input.email,
    displayName: input.displayName,
    role: input.role,
    active: input.active,
    createdAt: existing?.createdAt ?? nowIso,
    updatedAt: nowIso,
    lastSeenAt: existing?.lastSeenAt ?? null,
  };

  await repo.upsertAdmin(record);
  return { record, created: existing === null };
}

export interface SeedStudioResult {
  seededSingletons: SingletonKey[];
  skippedSingletons: SingletonKey[];
  seededCategories: string[];
  skippedCategories: string[];
}

const PUBLISHABLE_INITIAL_SINGLETONS: readonly SingletonKey[] = [
  'website_settings',
  'design_tokens',
  'navigation',
];

/**
 * Idempotently initializes the studio's structural singletons and the 8 canonical
 * `DEFAULT_PROJECT_CATEGORIES` without inventing any personal projects, experience,
 * education, testimonials, or biographical claims.
 */
export async function seedStudioWorkspace(
  repo: PortfolioRepositoryPort,
  actorId: string,
  now: Date = new Date(),
): Promise<SeedStudioResult> {
  const cleanActorId = actorId.trim();
  if (!cleanActorId) {
    throw new Error('actorId is required to seed studio documents.');
  }

  const nowIso = now.toISOString();
  const seededSingletons: SingletonKey[] = [];
  const skippedSingletons: SingletonKey[] = [];

  const singletonKeys: readonly SingletonKey[] = [
    'profile',
    'website_settings',
    'design_tokens',
    'navigation',
  ];

  for (const key of singletonKeys) {
    const existing = await repo.getSingleton(key);
    if (existing) {
      skippedSingletons.push(key);
      continue;
    }

    const initialDraft = createDefaultSingletonDraft(key);
    const shouldPublishInitial = PUBLISHABLE_INITIAL_SINGLETONS.includes(key);

    if (shouldPublishInitial) {
      const validated = publishSingletonSchemas[key].parse(
        initialDraft,
      ) as SingletonMap[typeof key];
      const doc: PublishableSingleton<SingletonMap[typeof key]> = {
        id: SINGLETON_DOC_IDS[key],
        status: 'published',
        draft: structuredClone(validated),
        published: structuredClone(validated),
        hasUnpublishedChanges: false,
        publishedRevision: 1,
        publishedAt: nowIso,
        createdAt: nowIso,
        createdBy: cleanActorId,
        updatedAt: nowIso,
        updatedBy: cleanActorId,
      };
      const rev: RevisionDocument<SingletonMap[typeof key]> = {
        id: '1',
        revision: 1,
        snapshot: structuredClone(validated),
        note: 'Initial studio seed',
        publishedAt: nowIso,
        publishedBy: cleanActorId,
      };
      await repo.saveSingletonPublish(key, doc, rev, null);
    } else {
      // `profile/main` stays an honest draft until the owner enters their real identity.
      const doc: PublishableSingleton<SingletonMap[typeof key]> = {
        id: SINGLETON_DOC_IDS[key],
        status: 'draft',
        draft: initialDraft,
        published: null,
        hasUnpublishedChanges: true,
        publishedRevision: 0,
        publishedAt: null,
        createdAt: nowIso,
        createdBy: cleanActorId,
        updatedAt: nowIso,
        updatedBy: cleanActorId,
      };
      await repo.saveSingleton(key, doc, null);
    }

    seededSingletons.push(key);
  }

  const existingCategories = await repo.listDocuments('project_categories');
  const existingSlugs = new Set(
    existingCategories.flatMap((doc) =>
      [doc.draft.slug, doc.published?.slug].filter((s): s is string => Boolean(s)),
    ),
  );

  const seededCategories: string[] = [];
  const skippedCategories: string[] = [];

  for (const [index, categorySeed] of DEFAULT_PROJECT_CATEGORIES.entries()) {
    if (existingSlugs.has(categorySeed.slug)) {
      skippedCategories.push(categorySeed.slug);
      continue;
    }

    const docId = `cat-${categorySeed.slug}`;
    const content: ProjectCategoryContent = {
      slug: categorySeed.slug,
      name: categorySeed.name,
      description: null,
      visible: true,
    };

    const draftDoc: PublishableDocument<ProjectCategoryContent> = {
      id: docId,
      status: 'draft',
      sortOrder: (index + 1) * 10,
      draft: structuredClone(content),
      published: null,
      hasUnpublishedChanges: true,
      publishedRevision: 0,
      publishedAt: null,
      createdAt: nowIso,
      createdBy: cleanActorId,
      updatedAt: nowIso,
      updatedBy: cleanActorId,
    };
    await repo.createDocument('project_categories', draftDoc);

    const publishedDoc: PublishableDocument<ProjectCategoryContent> = {
      ...draftDoc,
      status: 'published',
      published: structuredClone(content),
      hasUnpublishedChanges: false,
      publishedRevision: 1,
      publishedAt: nowIso,
    };
    const revision: RevisionDocument<ProjectCategoryContent> = {
      id: '1',
      revision: 1,
      snapshot: structuredClone(content),
      note: 'Initial studio category seed',
      publishedAt: nowIso,
      publishedBy: cleanActorId,
    };
    await repo.saveDocumentPublish('project_categories', publishedDoc, revision, nowIso);
    seededCategories.push(categorySeed.slug);
  }

  return {
    seededSingletons,
    skippedSingletons,
    seededCategories,
    skippedCategories,
  };
}
