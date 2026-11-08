import {
  SINGLETON_DOC_IDS,
  type ActivityLog,
  type AdminRecord,
  type ContactMessageRecord,
  type ContactMessageStatus,
  type ContentCollection,
  type ContentCollectionMap,
  type DocumentId,
  type IsoDateTime,
  type MediaAssetRecord,
  type PublishableDocument,
  type PublishableSingleton,
  type RevisionDocument,
  type SingletonKey,
  type SingletonMap,
} from '@studio/shared-types';
import { Errors } from '../errors.js';
import type { PortfolioRepositoryPort, RateLimitDecision } from './repository-port.js';

/**
 * Deterministic, deep-cloning in-memory repository enforcing identical optimistic
 * concurrency, revision history, atomic reorder, and rate-limit semantics as Cloud Firestore.
 */
export class InMemoryRepositoryAdapter implements PortfolioRepositoryPort {
  private readonly admins = new Map<string, AdminRecord>();
  private readonly singletons = new Map<SingletonKey, PublishableSingleton<unknown>>();
  private readonly singletonRevisions = new Map<SingletonKey, RevisionDocument<unknown>[]>();
  private readonly collections = new Map<
    ContentCollection,
    Map<DocumentId, PublishableDocument<unknown>>
  >();
  private readonly collectionRevisions = new Map<string, RevisionDocument<unknown>[]>();
  private readonly media = new Map<DocumentId, MediaAssetRecord>();
  private readonly contacts = new Map<DocumentId, ContactMessageRecord>();
  private readonly activity: ActivityLog[] = [];
  private readonly rateBuckets = new Map<string, number[]>();

  private getCollectionMap(
    collection: ContentCollection,
  ): Map<DocumentId, PublishableDocument<unknown>> {
    let existing = this.collections.get(collection);
    if (!existing) {
      existing = new Map();
      this.collections.set(collection, existing);
    }
    return existing;
  }

  public async getAdmin(clerkUserId: string): Promise<AdminRecord | null> {
    const rec = this.admins.get(clerkUserId);
    return rec ? structuredClone(rec) : null;
  }

  public async upsertAdmin(record: AdminRecord): Promise<void> {
    this.admins.set(record.id, structuredClone(record));
  }

  public async touchAdminLastSeen(clerkUserId: string, isoNow: IsoDateTime): Promise<void> {
    const rec = this.admins.get(clerkUserId);
    if (rec) {
      rec.lastSeenAt = isoNow;
    }
  }

  public async getSingleton<K extends SingletonKey>(
    key: K,
  ): Promise<PublishableSingleton<SingletonMap[K]> | null> {
    const doc = this.singletons.get(key) as PublishableSingleton<SingletonMap[K]> | undefined;
    return doc ? structuredClone(doc) : null;
  }

  public async saveSingleton<K extends SingletonKey>(
    key: K,
    doc: PublishableSingleton<SingletonMap[K]>,
    expectedUpdatedAt: IsoDateTime | null,
  ): Promise<void> {
    const existing = this.singletons.get(key);
    if (existing && expectedUpdatedAt !== null && existing.updatedAt !== expectedUpdatedAt) {
      throw Errors.conflict(
        `Singleton "${key}" was modified by another session. Reload and reapply your changes.`,
      );
    }
    this.singletons.set(key, structuredClone({ ...doc, id: SINGLETON_DOC_IDS[key] }));
  }

  public async saveSingletonPublish<K extends SingletonKey>(
    key: K,
    doc: PublishableSingleton<SingletonMap[K]>,
    revision: RevisionDocument<SingletonMap[K]>,
    expectedUpdatedAt: IsoDateTime | null,
  ): Promise<void> {
    await this.saveSingleton(key, doc, expectedUpdatedAt);
    const list = this.singletonRevisions.get(key) ?? [];
    list.push(structuredClone(revision));
    this.singletonRevisions.set(key, list);
  }

  public async listSingletonRevisions<K extends SingletonKey>(
    key: K,
  ): Promise<RevisionDocument<SingletonMap[K]>[]> {
    const list = (this.singletonRevisions.get(key) ?? []) as RevisionDocument<SingletonMap[K]>[];
    return structuredClone(list).sort((a, b) => b.revision - a.revision);
  }

  public async getSingletonRevision<K extends SingletonKey>(
    key: K,
    revisionNumber: number,
  ): Promise<RevisionDocument<SingletonMap[K]> | null> {
    const list = (this.singletonRevisions.get(key) ?? []) as RevisionDocument<SingletonMap[K]>[];
    const found = list.find((r) => r.revision === revisionNumber);
    return found ? structuredClone(found) : null;
  }

  public async getDocument<C extends ContentCollection>(
    collection: C,
    id: DocumentId,
  ): Promise<PublishableDocument<ContentCollectionMap[C]> | null> {
    const map = this.getCollectionMap(collection);
    const doc = map.get(id) as PublishableDocument<ContentCollectionMap[C]> | undefined;
    return doc ? structuredClone(doc) : null;
  }

  public async listDocuments<C extends ContentCollection>(
    collection: C,
  ): Promise<PublishableDocument<ContentCollectionMap[C]>[]> {
    const map = this.getCollectionMap(collection);
    return Array.from(map.values()).map((doc) =>
      structuredClone(doc as PublishableDocument<ContentCollectionMap[C]>),
    );
  }

  public async nextSortOrder(collection: ContentCollection): Promise<number> {
    const docs = await this.listDocuments(collection);
    if (docs.length === 0) {
      return 10;
    }
    const maxOrder = docs.reduce((acc, item) => Math.max(acc, item.sortOrder), 0);
    return maxOrder + 10;
  }

  public async createDocument<C extends ContentCollection>(
    collection: C,
    doc: PublishableDocument<ContentCollectionMap[C]>,
  ): Promise<void> {
    const map = this.getCollectionMap(collection);
    if (map.has(doc.id)) {
      throw Errors.conflict(`Document "${doc.id}" already exists in "${collection}".`);
    }
    map.set(doc.id, structuredClone(doc));
  }

  public async saveDocument<C extends ContentCollection>(
    collection: C,
    doc: PublishableDocument<ContentCollectionMap[C]>,
    expectedUpdatedAt: IsoDateTime | null,
  ): Promise<void> {
    const map = this.getCollectionMap(collection);
    const existing = map.get(doc.id);
    if (!existing) {
      throw Errors.notFound(`Document "${doc.id}" does not exist in "${collection}".`);
    }
    if (expectedUpdatedAt !== null && existing.updatedAt !== expectedUpdatedAt) {
      throw Errors.conflict(
        `Document "${doc.id}" was updated since you opened it. Reload the latest version to avoid overwriting changes.`,
      );
    }
    map.set(doc.id, structuredClone(doc));
  }

  public async saveDocumentPublish<C extends ContentCollection>(
    collection: C,
    doc: PublishableDocument<ContentCollectionMap[C]>,
    revision: RevisionDocument<ContentCollectionMap[C]>,
    expectedUpdatedAt: IsoDateTime,
  ): Promise<void> {
    await this.saveDocument(collection, doc, expectedUpdatedAt);
    const revKey = `${collection}/${doc.id}`;
    const list = this.collectionRevisions.get(revKey) ?? [];
    list.push(structuredClone(revision));
    this.collectionRevisions.set(revKey, list);
  }

  public async deleteDocument(collection: ContentCollection, id: DocumentId): Promise<boolean> {
    const map = this.getCollectionMap(collection);
    const existed = map.delete(id);
    this.collectionRevisions.delete(`${collection}/${id}`);
    return existed;
  }

  public async reorderDocuments(
    collection: ContentCollection,
    orderedIds: readonly DocumentId[],
    actorId: string,
    isoNow: IsoDateTime,
  ): Promise<number> {
    const map = this.getCollectionMap(collection);
    for (const id of orderedIds) {
      if (!map.has(id)) {
        throw Errors.notFound(`Cannot reorder unknown document "${id}" in "${collection}".`);
      }
    }
    orderedIds.forEach((id, index) => {
      const doc = map.get(id);
      if (doc) {
        doc.sortOrder = (index + 1) * 10;
        doc.updatedAt = isoNow;
        doc.updatedBy = actorId;
      }
    });
    return orderedIds.length;
  }

  public async listRevisions<C extends ContentCollection>(
    collection: C,
    id: DocumentId,
  ): Promise<RevisionDocument<ContentCollectionMap[C]>[]> {
    const list = (this.collectionRevisions.get(`${collection}/${id}`) ?? []) as RevisionDocument<
      ContentCollectionMap[C]
    >[];
    return structuredClone(list).sort((a, b) => b.revision - a.revision);
  }

  public async getRevision<C extends ContentCollection>(
    collection: C,
    id: DocumentId,
    revisionNumber: number,
  ): Promise<RevisionDocument<ContentCollectionMap[C]> | null> {
    const list = (this.collectionRevisions.get(`${collection}/${id}`) ?? []) as RevisionDocument<
      ContentCollectionMap[C]
    >[];
    const found = list.find((r) => r.revision === revisionNumber);
    return found ? structuredClone(found) : null;
  }

  public async getMediaRecord(id: DocumentId): Promise<MediaAssetRecord | null> {
    const rec = this.media.get(id);
    return rec ? structuredClone(rec) : null;
  }

  public async listMediaRecords(): Promise<MediaAssetRecord[]> {
    return Array.from(this.media.values()).map((r) => structuredClone(r));
  }

  public async saveMediaRecord(record: MediaAssetRecord): Promise<void> {
    this.media.set(record.id, structuredClone(record));
  }

  public async deleteMediaRecord(id: DocumentId): Promise<boolean> {
    return this.media.delete(id);
  }

  public async createContactRecord(record: ContactMessageRecord): Promise<void> {
    this.contacts.set(record.id, structuredClone(record));
  }

  public async getContactRecord(id: DocumentId): Promise<ContactMessageRecord | null> {
    const rec = this.contacts.get(id);
    return rec ? structuredClone(rec) : null;
  }

  public async listContactRecords(): Promise<ContactMessageRecord[]> {
    return Array.from(this.contacts.values()).map((r) => structuredClone(r));
  }

  public async updateContactStatus(
    id: DocumentId,
    status: ContactMessageStatus,
    isoNow: IsoDateTime,
  ): Promise<ContactMessageRecord | null> {
    const rec = this.contacts.get(id);
    if (!rec) {
      return null;
    }
    rec.status = status;
    rec.updatedAt = isoNow;
    return structuredClone(rec);
  }

  public async deleteContactRecord(id: DocumentId): Promise<boolean> {
    return this.contacts.delete(id);
  }

  public async appendActivity(entry: ActivityLog): Promise<void> {
    this.activity.unshift(structuredClone(entry));
  }

  public async listRecentActivity(limit: number): Promise<ActivityLog[]> {
    return this.activity.slice(0, limit).map((item) => structuredClone(item));
  }

  public async consumeRateLimit(
    bucketKey: string,
    maxRequests: number,
    windowMs: number,
    nowMs: number,
  ): Promise<RateLimitDecision> {
    const existing = this.rateBuckets.get(bucketKey) ?? [];
    const valid = existing.filter((ts) => nowMs - ts < windowMs);
    if (valid.length >= maxRequests) {
      this.rateBuckets.set(bucketKey, valid);
      const oldest = valid[0] ?? nowMs;
      return {
        allowed: false,
        remaining: 0,
        resetAtMs: oldest + windowMs,
      };
    }
    valid.push(nowMs);
    this.rateBuckets.set(bucketKey, valid);
    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - valid.length),
      resetAtMs: nowMs + windowMs,
    };
  }
}
