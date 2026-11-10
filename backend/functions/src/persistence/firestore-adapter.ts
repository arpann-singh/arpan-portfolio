import { Timestamp, type Firestore } from 'firebase-admin/firestore';
import {
  COLLECTIONS,
  REVISIONS_SUBCOLLECTION,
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
import { decryptFieldAes256Gcm, encryptFieldAes256Gcm } from '../security/crypto.js';
import type { PortfolioRepositoryPort, RateLimitDecision } from './repository-port.js';

function encryptContactRecord(record: ContactMessageRecord): ContactMessageRecord {
  return {
    ...record,
    name: encryptFieldAes256Gcm(record.name),
    email: encryptFieldAes256Gcm(record.email),
    subject: encryptFieldAes256Gcm(record.subject),
    message: encryptFieldAes256Gcm(record.message),
  };
}

function decryptContactRecord(record: ContactMessageRecord): ContactMessageRecord {
  return {
    ...record,
    name: decryptFieldAes256Gcm(record.name),
    email: decryptFieldAes256Gcm(record.email),
    subject: decryptFieldAes256Gcm(record.subject),
    message: decryptFieldAes256Gcm(record.message),
  };
}

/** Recursively normalizes Firestore `Timestamp` instances to ISO-8601 UTC strings and strips `undefined`. */
function normalizeFromFirestore<T>(value: unknown): T {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString() as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => normalizeFromFirestore(item)) as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = normalizeFromFirestore(v);
      }
    }
    return out as T;
  }
  return value as T;
}

function sanitizeForFirestore<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeForFirestore(item)) as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = v === undefined ? null : sanitizeForFirestore(v);
    }
    return out as T;
  }
  return value;
}

function toFirestoreRecord(value: unknown): Record<string, unknown> {
  return sanitizeForFirestore(value) as Record<string, unknown>;
}

/**
 * Production Cloud Firestore repository backed by the Firebase Admin SDK (`firebase-admin/firestore`).
 * Enforces optimistic concurrency (`expectedUpdatedAt`), atomic publish + revision writes,
 * batch reordering, and transactional sliding-window rate limits.
 */
export class FirestoreRepositoryAdapter implements PortfolioRepositoryPort {
  private readonly db: Firestore;

  constructor(db: Firestore) {
    this.db = db;
  }

  public async getAdmin(clerkUserId: string): Promise<AdminRecord | null> {
    const snap = await this.db.collection(COLLECTIONS.admins).doc(clerkUserId).get();
    if (!snap.exists) {
      return null;
    }
    return normalizeFromFirestore<AdminRecord>({ id: snap.id, ...snap.data() });
  }

  public async upsertAdmin(record: AdminRecord): Promise<void> {
    await this.db.collection(COLLECTIONS.admins).doc(record.id).set(toFirestoreRecord(record));
  }

  public async touchAdminLastSeen(clerkUserId: string, isoNow: IsoDateTime): Promise<void> {
    const ref = this.db.collection(COLLECTIONS.admins).doc(clerkUserId);
    await ref.set({ lastSeenAt: isoNow }, { merge: true });
  }

  public async getSingleton<K extends SingletonKey>(
    key: K,
  ): Promise<PublishableSingleton<SingletonMap[K]> | null> {
    const docId = SINGLETON_DOC_IDS[key];
    const snap = await this.db.collection(key).doc(docId).get();
    if (!snap.exists) {
      return null;
    }
    return normalizeFromFirestore<PublishableSingleton<SingletonMap[K]>>({
      id: snap.id,
      ...snap.data(),
    });
  }

  public async saveSingleton<K extends SingletonKey>(
    key: K,
    doc: PublishableSingleton<SingletonMap[K]>,
    expectedUpdatedAt: IsoDateTime | null,
  ): Promise<void> {
    const docId = SINGLETON_DOC_IDS[key];
    const ref = this.db.collection(key).doc(docId);

    await this.db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (snap.exists && expectedUpdatedAt !== null) {
        const current = normalizeFromFirestore<{ updatedAt?: string }>(snap.data());
        if (current.updatedAt !== expectedUpdatedAt) {
          throw Errors.conflict(
            `Singleton "${key}" was modified by another session. Reload and reapply your changes.`,
          );
        }
      }
      tx.set(ref, toFirestoreRecord({ ...doc, id: docId }));
    });
  }

  public async saveSingletonPublish<K extends SingletonKey>(
    key: K,
    doc: PublishableSingleton<SingletonMap[K]>,
    revision: RevisionDocument<SingletonMap[K]>,
    expectedUpdatedAt: IsoDateTime | null,
  ): Promise<void> {
    const docId = SINGLETON_DOC_IDS[key];
    const ref = this.db.collection(key).doc(docId);
    const revRef = ref.collection(REVISIONS_SUBCOLLECTION).doc(String(revision.revision));

    await this.db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (snap.exists && expectedUpdatedAt !== null) {
        const current = normalizeFromFirestore<{ updatedAt?: string }>(snap.data());
        if (current.updatedAt !== expectedUpdatedAt) {
          throw Errors.conflict(
            `Singleton "${key}" was modified by another session. Reload and reapply your changes.`,
          );
        }
      }
      tx.set(ref, toFirestoreRecord({ ...doc, id: docId }));
      tx.set(revRef, toFirestoreRecord(revision));
    });
  }

  public async listSingletonRevisions<K extends SingletonKey>(
    key: K,
  ): Promise<RevisionDocument<SingletonMap[K]>[]> {
    const docId = SINGLETON_DOC_IDS[key];
    const snaps = await this.db
      .collection(key)
      .doc(docId)
      .collection(REVISIONS_SUBCOLLECTION)
      .orderBy('revision', 'desc')
      .limit(50)
      .get();

    return snaps.docs.map((d) =>
      normalizeFromFirestore<RevisionDocument<SingletonMap[K]>>({ id: d.id, ...d.data() }),
    );
  }

  public async getSingletonRevision<K extends SingletonKey>(
    key: K,
    revisionNumber: number,
  ): Promise<RevisionDocument<SingletonMap[K]> | null> {
    const docId = SINGLETON_DOC_IDS[key];
    const snap = await this.db
      .collection(key)
      .doc(docId)
      .collection(REVISIONS_SUBCOLLECTION)
      .doc(String(revisionNumber))
      .get();

    if (!snap.exists) {
      return null;
    }
    return normalizeFromFirestore<RevisionDocument<SingletonMap[K]>>({
      id: snap.id,
      ...snap.data(),
    });
  }

  public async getDocument<C extends ContentCollection>(
    collection: C,
    id: DocumentId,
  ): Promise<PublishableDocument<ContentCollectionMap[C]> | null> {
    const snap = await this.db.collection(collection).doc(id).get();
    if (!snap.exists) {
      return null;
    }
    return normalizeFromFirestore<PublishableDocument<ContentCollectionMap[C]>>({
      id: snap.id,
      ...snap.data(),
    });
  }

  public async listDocuments<C extends ContentCollection>(
    collection: C,
  ): Promise<PublishableDocument<ContentCollectionMap[C]>[]> {
    const snaps = await this.db.collection(collection).get();
    return snaps.docs
      .map((d) =>
        normalizeFromFirestore<PublishableDocument<ContentCollectionMap[C]>>({
          id: d.id,
          ...d.data(),
        }),
      )
      .filter(
        (doc: any): doc is PublishableDocument<ContentCollectionMap[C]> =>
          Boolean(doc && typeof doc.draft === 'object' && doc.draft !== null),
      );
  }

  public async nextSortOrder(collection: ContentCollection): Promise<number> {
    const snap = await this.db.collection(collection).orderBy('sortOrder', 'desc').limit(1).get();
    const first = snap.docs[0];
    if (!first) {
      return 10;
    }
    const data = first.data() as { sortOrder?: number };
    return (typeof data.sortOrder === 'number' ? data.sortOrder : 0) + 10;
  }

  public async createDocument<C extends ContentCollection>(
    collection: C,
    doc: PublishableDocument<ContentCollectionMap[C]>,
  ): Promise<void> {
    const ref = this.db.collection(collection).doc(doc.id);
    await ref.create(toFirestoreRecord(doc));
  }

  public async saveDocument<C extends ContentCollection>(
    collection: C,
    doc: PublishableDocument<ContentCollectionMap[C]>,
    expectedUpdatedAt: IsoDateTime | null,
  ): Promise<void> {
    const ref = this.db.collection(collection).doc(doc.id);
    await this.db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) {
        throw Errors.notFound(`Document "${doc.id}" does not exist in "${collection}".`);
      }
      if (expectedUpdatedAt !== null) {
        const current = normalizeFromFirestore<{ updatedAt?: string }>(snap.data());
        if (current.updatedAt !== expectedUpdatedAt) {
          throw Errors.conflict(
            `Document "${doc.id}" was updated since you opened it. Reload the latest version to avoid overwriting changes.`,
          );
        }
      }
      tx.set(ref, toFirestoreRecord(doc));
    });
  }

  public async saveDocumentPublish<C extends ContentCollection>(
    collection: C,
    doc: PublishableDocument<ContentCollectionMap[C]>,
    revision: RevisionDocument<ContentCollectionMap[C]>,
    expectedUpdatedAt: IsoDateTime,
  ): Promise<void> {
    const ref = this.db.collection(collection).doc(doc.id);
    const revRef = ref.collection(REVISIONS_SUBCOLLECTION).doc(String(revision.revision));

    await this.db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) {
        throw Errors.notFound(`Document "${doc.id}" does not exist in "${collection}".`);
      }
      const current = normalizeFromFirestore<{ updatedAt?: string }>(snap.data());
      if (current.updatedAt !== expectedUpdatedAt) {
        throw Errors.conflict(
          `Document "${doc.id}" was updated since you opened it. Reload before publishing.`,
        );
      }
      tx.set(ref, toFirestoreRecord(doc));
      tx.set(revRef, toFirestoreRecord(revision));
    });
  }

  public async deleteDocument(collection: ContentCollection, id: DocumentId): Promise<boolean> {
    const ref = this.db.collection(collection).doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return false;
    }

    const revSnaps = await ref.collection(REVISIONS_SUBCOLLECTION).get();
    const batch = this.db.batch();
    for (const revDoc of revSnaps.docs) {
      batch.delete(revDoc.ref);
    }
    batch.delete(ref);
    await batch.commit();
    return true;
  }

  public async reorderDocuments(
    collection: ContentCollection,
    orderedIds: readonly DocumentId[],
    actorId: string,
    isoNow: IsoDateTime,
  ): Promise<number> {
    await this.db.runTransaction(async (tx) => {
      const refs = orderedIds.map((id) => this.db.collection(collection).doc(id));
      const snaps = await Promise.all(refs.map((ref) => tx.get(ref)));
      for (let i = 0; i < snaps.length; i += 1) {
        if (!snaps[i]?.exists) {
          throw Errors.notFound(
            `Cannot reorder unknown document "${orderedIds[i]}" in "${collection}".`,
          );
        }
      }
      refs.forEach((ref, index) => {
        tx.update(ref, {
          sortOrder: (index + 1) * 10,
          updatedAt: isoNow,
          updatedBy: actorId,
        });
      });
    });
    return orderedIds.length;
  }

  public async listRevisions<C extends ContentCollection>(
    collection: C,
    id: DocumentId,
  ): Promise<RevisionDocument<ContentCollectionMap[C]>[]> {
    const snaps = await this.db
      .collection(collection)
      .doc(id)
      .collection(REVISIONS_SUBCOLLECTION)
      .orderBy('revision', 'desc')
      .limit(50)
      .get();

    return snaps.docs.map((d) =>
      normalizeFromFirestore<RevisionDocument<ContentCollectionMap[C]>>({
        id: d.id,
        ...d.data(),
      }),
    );
  }

  public async getRevision<C extends ContentCollection>(
    collection: C,
    id: DocumentId,
    revisionNumber: number,
  ): Promise<RevisionDocument<ContentCollectionMap[C]> | null> {
    const snap = await this.db
      .collection(collection)
      .doc(id)
      .collection(REVISIONS_SUBCOLLECTION)
      .doc(String(revisionNumber))
      .get();

    if (!snap.exists) {
      return null;
    }
    return normalizeFromFirestore<RevisionDocument<ContentCollectionMap[C]>>({
      id: snap.id,
      ...snap.data(),
    });
  }

  public async getMediaRecord(id: DocumentId): Promise<MediaAssetRecord | null> {
    const snap = await this.db.collection(COLLECTIONS.media).doc(id).get();
    if (!snap.exists) {
      return null;
    }
    return normalizeFromFirestore<MediaAssetRecord>({ id: snap.id, ...snap.data() });
  }

  public async listMediaRecords(): Promise<MediaAssetRecord[]> {
    const snaps = await this.db.collection(COLLECTIONS.media).orderBy('createdAt', 'desc').get();
    return snaps.docs.map((d) =>
      normalizeFromFirestore<MediaAssetRecord>({ id: d.id, ...d.data() }),
    );
  }

  public async saveMediaRecord(record: MediaAssetRecord): Promise<void> {
    await this.db.collection(COLLECTIONS.media).doc(record.id).set(toFirestoreRecord(record));
  }

  public async deleteMediaRecord(id: DocumentId): Promise<boolean> {
    const ref = this.db.collection(COLLECTIONS.media).doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return false;
    }
    await ref.delete();
    return true;
  }

  public async createContactRecord(record: ContactMessageRecord): Promise<void> {
    await this.db
      .collection(COLLECTIONS.contactMessages)
      .doc(record.id)
      .create(toFirestoreRecord(encryptContactRecord(record)));
  }

  public async getContactRecord(id: DocumentId): Promise<ContactMessageRecord | null> {
    const snap = await this.db.collection(COLLECTIONS.contactMessages).doc(id).get();
    if (!snap.exists) {
      return null;
    }
    return decryptContactRecord(
      normalizeFromFirestore<ContactMessageRecord>({ id: snap.id, ...snap.data() }),
    );
  }

  public async listContactRecords(): Promise<ContactMessageRecord[]> {
    const snaps = await this.db
      .collection(COLLECTIONS.contactMessages)
      .orderBy('createdAt', 'desc')
      .get();
    return snaps.docs.map((d) =>
      decryptContactRecord(normalizeFromFirestore<ContactMessageRecord>({ id: d.id, ...d.data() })),
    );
  }

  public async updateContactStatus(
    id: DocumentId,
    status: ContactMessageStatus,
    isoNow: IsoDateTime,
  ): Promise<ContactMessageRecord | null> {
    const ref = this.db.collection(COLLECTIONS.contactMessages).doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return null;
    }
    await ref.update({ status, updatedAt: isoNow });
    const updated = await ref.get();
    return decryptContactRecord(
      normalizeFromFirestore<ContactMessageRecord>({ id: updated.id, ...updated.data() }),
    );
  }

  public async deleteContactRecord(id: DocumentId): Promise<boolean> {
    const ref = this.db.collection(COLLECTIONS.contactMessages).doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return false;
    }
    await ref.delete();
    return true;
  }

  public async appendActivity(entry: ActivityLog): Promise<void> {
    await this.db
      .collection(COLLECTIONS.activityLogs)
      .doc(entry.id)
      .create(toFirestoreRecord(entry));
  }

  public async listRecentActivity(limit: number): Promise<ActivityLog[]> {
    const snaps = await this.db
      .collection(COLLECTIONS.activityLogs)
      .orderBy('createdAt', 'desc')
      .limit(limit)
      .get();
    return snaps.docs.map((d) => normalizeFromFirestore<ActivityLog>({ id: d.id, ...d.data() }));
  }

  public async consumeRateLimit(
    bucketKey: string,
    maxRequests: number,
    windowMs: number,
    nowMs: number,
  ): Promise<RateLimitDecision> {
    const ref = this.db.collection(COLLECTIONS.rateLimits).doc(bucketKey);

    return this.db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const existing = snap.exists ? ((snap.data()?.timestamps as number[] | undefined) ?? []) : [];
      const valid = existing.filter((ts) => typeof ts === 'number' && nowMs - ts < windowMs);

      if (valid.length >= maxRequests) {
        tx.set(ref, { timestamps: valid, updatedAt: new Date(nowMs).toISOString() });
        const oldest = valid[0] ?? nowMs;
        return {
          allowed: false,
          remaining: 0,
          resetAtMs: oldest + windowMs,
        };
      }

      valid.push(nowMs);
      tx.set(ref, { timestamps: valid, updatedAt: new Date(nowMs).toISOString() });
      return {
        allowed: true,
        remaining: Math.max(0, maxRequests - valid.length),
        resetAtMs: nowMs + windowMs,
      };
    });
  }
}
