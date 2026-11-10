import {
  CONTENT_COLLECTIONS,
  SINGLETON_DOC_IDS,
  SINGLETON_KEYS,
  type DocumentId,
  type ImageRef,
  type MediaAsset,
  type MediaAssetRecord,
  type MediaUsageRef,
} from '@studio/shared-types';
import type { PortfolioRepositoryPort } from '../persistence/repository-port.js';

function isImageRefLike(value: unknown): value is ImageRef {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.mediaId === 'string' &&
    typeof obj.url === 'string' &&
    typeof obj.width === 'number' &&
    typeof obj.height === 'number' &&
    typeof obj.alt === 'string'
  );
}

/** Walks any draft/published content tree and collects referenced `ImageRef.mediaId`s. */
export function collectMediaIdsFromValue(
  value: unknown,
  into: Set<string> = new Set(),
): Set<string> {
  if (value === null || value === undefined || typeof value !== 'object') {
    return into;
  }
  if (isImageRefLike(value)) {
    into.add(value.mediaId);
    return into;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      collectMediaIdsFromValue(item, into);
    }
    return into;
  }
  for (const child of Object.values(value as Record<string, unknown>)) {
    collectMediaIdsFromValue(child, into);
  }
  return into;
}

/** Recursively replaces every `ImageRef` matching `oldMediaId` with `replacement` while preserving `alt` if non-empty. */
export function replaceImageRefInValue<T>(
  value: T,
  oldMediaId: DocumentId,
  replacement: MediaAsset,
): { next: T; replaced: boolean } {
  if (value === null || value === undefined || typeof value !== 'object') {
    return { next: value, replaced: false };
  }

  if (isImageRefLike(value)) {
    if (value.mediaId !== oldMediaId) {
      return { next: value, replaced: false };
    }
    const updatedRef: ImageRef = {
      mediaId: replacement.id,
      url: replacement.url,
      thumbUrl: replacement.thumbUrl,
      width: replacement.width,
      height: replacement.height,
      alt: value.alt.trim().length > 0 ? value.alt : replacement.alt,
      blurDataUrl: null,
    };
    return { next: updatedRef as unknown as T, replaced: true };
  }

  if (Array.isArray(value)) {
    let anyReplaced = false;
    const mapped = value.map((item: unknown) => {
      const res = replaceImageRefInValue(item, oldMediaId, replacement);
      if (res.replaced) {
        anyReplaced = true;
      }
      return res.next;
    });
    return { next: (anyReplaced ? mapped : value) as unknown as T, replaced: anyReplaced };
  }

  let anyReplaced = false;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    const res = replaceImageRefInValue(v, oldMediaId, replacement);
    if (res.replaced) {
      anyReplaced = true;
    }
    out[k] = res.next;
  }
  return { next: (anyReplaced ? out : value) as T, replaced: anyReplaced };
}

/** Strips server-only `providerDeleteUrl` before sending a `MediaAsset` to any client. */
export function toPublicMediaAsset(record: MediaAssetRecord): MediaAsset {
  const { providerDeleteUrl: _omit, ...publicAsset } = record;
  return publicAsset;
}

/**
 * Recomputes accurate `usage` arrays across `media/*` by scanning singletons and collections.
 * Keeps reference tracking consistent after draft edits, publishes, replaces, and deletes.
 */
export async function syncAllMediaUsage(repo: PortfolioRepositoryPort): Promise<void> {
  const mediaRecords = await repo.listMediaRecords();
  if (mediaRecords.length === 0) {
    return;
  }

  const usageByMediaId = new Map<string, MediaUsageRef[]>();

  const recordRefs = (mediaIds: Set<string>, usageRef: MediaUsageRef) => {
    for (const mediaId of mediaIds) {
      const list = usageByMediaId.get(mediaId) ?? [];
      if (
        !list.some(
          (u) => u.collection === usageRef.collection && u.documentId === usageRef.documentId,
        )
      ) {
        list.push(usageRef);
        usageByMediaId.set(mediaId, list);
      }
    }
  };

  for (const key of SINGLETON_KEYS) {
    const doc = await repo.getSingleton(key);
    if (doc) {
      const ids = collectMediaIdsFromValue({ draft: doc.draft, published: doc.published });
      recordRefs(ids, { collection: key, documentId: SINGLETON_DOC_IDS[key] });
    }
  }

  for (const collection of CONTENT_COLLECTIONS) {
    const docs = await repo.listDocuments(collection);
    for (const doc of docs) {
      const ids = collectMediaIdsFromValue({ draft: doc.draft, published: doc.published });
      recordRefs(ids, { collection, documentId: doc.id });
    }
  }

  for (const media of mediaRecords) {
    const nextUsage = usageByMediaId.get(media.id) ?? [];
    if (JSON.stringify(media.usage) !== JSON.stringify(nextUsage)) {
      await repo.saveMediaRecord({
        ...media,
        usage: nextUsage,
      });
    }
  }
}

/**
 * Re-points draft `ImageRef`s referencing `oldMediaId` to `newAsset` across all content
 * collections and singletons, marking `hasUnpublishedChanges = true` where updated.
 */
export async function propagateMediaReplacement(
  repo: PortfolioRepositoryPort,
  oldMediaId: DocumentId,
  newAsset: MediaAsset,
  actorId: string,
  isoNow: string,
): Promise<void> {
  for (const key of SINGLETON_KEYS) {
    const doc = await repo.getSingleton(key);
    if (!doc) {
      continue;
    }
    const draftRes = replaceImageRefInValue(doc.draft, oldMediaId, newAsset);
    const pubRes = doc.published
      ? replaceImageRefInValue(doc.published, oldMediaId, newAsset)
      : { next: null, replaced: false };
    if (draftRes.replaced || pubRes.replaced) {
      const nextPublished = pubRes.replaced ? pubRes.next : doc.published;
      await repo.saveSingleton(
        key,
        {
          ...doc,
          draft: draftRes.next,
          published: nextPublished,
          hasUnpublishedChanges: true,
          updatedAt: isoNow,
          updatedBy: actorId,
        },
        null,
      );
    }
  }

  for (const collection of CONTENT_COLLECTIONS) {
    const docs = await repo.listDocuments(collection);
    for (const doc of docs) {
      const draftRes = replaceImageRefInValue(doc.draft, oldMediaId, newAsset);
      const pubRes = doc.published
        ? replaceImageRefInValue(doc.published, oldMediaId, newAsset)
        : { next: null, replaced: false };
      if (draftRes.replaced || pubRes.replaced) {
        const nextPublished = pubRes.replaced ? pubRes.next : doc.published;
        await repo.saveDocument(
          collection,
          {
            ...doc,
            draft: draftRes.next,
            published: nextPublished,
            hasUnpublishedChanges: true,
            updatedAt: isoNow,
            updatedBy: actorId,
          },
          null,
        );
      }
    }
  }
}
