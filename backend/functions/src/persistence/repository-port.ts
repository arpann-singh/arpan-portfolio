import type {
  ActivityLog,
  AdminRecord,
  ContactMessageRecord,
  ContactMessageStatus,
  ContentCollection,
  ContentCollectionMap,
  DocumentId,
  IsoDateTime,
  MediaAssetRecord,
  PublishableDocument,
  PublishableSingleton,
  RevisionDocument,
  SingletonKey,
  SingletonMap,
} from '@studio/shared-types';

export interface RateLimitDecision {
  allowed: boolean;
  remaining: number;
  resetAtMs: number;
}

/**
 * Persistence boundary abstracting Cloud Firestore so all domain workflows, concurrency
 * checks, revisions, and HTTP routes are identically executable against Cloud Firestore
 * and the deterministic in-memory test adapter.
 */
export interface PortfolioRepositoryPort {
  /* ------------------------------ Admin records ----------------------------- */
  getAdmin(clerkUserId: string): Promise<AdminRecord | null>;
  upsertAdmin(record: AdminRecord): Promise<void>;
  touchAdminLastSeen(clerkUserId: string, isoNow: IsoDateTime): Promise<void>;

  /* -------------------------------- Singletons ------------------------------ */
  getSingleton<K extends SingletonKey>(
    key: K,
  ): Promise<PublishableSingleton<SingletonMap[K]> | null>;

  saveSingleton<K extends SingletonKey>(
    key: K,
    doc: PublishableSingleton<SingletonMap[K]>,
    expectedUpdatedAt: IsoDateTime | null,
  ): Promise<void>;

  saveSingletonPublish<K extends SingletonKey>(
    key: K,
    doc: PublishableSingleton<SingletonMap[K]>,
    revision: RevisionDocument<SingletonMap[K]>,
    expectedUpdatedAt: IsoDateTime | null,
  ): Promise<void>;

  listSingletonRevisions<K extends SingletonKey>(
    key: K,
  ): Promise<RevisionDocument<SingletonMap[K]>[]>;

  getSingletonRevision<K extends SingletonKey>(
    key: K,
    revisionNumber: number,
  ): Promise<RevisionDocument<SingletonMap[K]> | null>;

  /* --------------------------- Content collections -------------------------- */
  getDocument<C extends ContentCollection>(
    collection: C,
    id: DocumentId,
  ): Promise<PublishableDocument<ContentCollectionMap[C]> | null>;

  listDocuments<C extends ContentCollection>(
    collection: C,
  ): Promise<PublishableDocument<ContentCollectionMap[C]>[]>;

  nextSortOrder(collection: ContentCollection): Promise<number>;

  createDocument<C extends ContentCollection>(
    collection: C,
    doc: PublishableDocument<ContentCollectionMap[C]>,
  ): Promise<void>;

  saveDocument<C extends ContentCollection>(
    collection: C,
    doc: PublishableDocument<ContentCollectionMap[C]>,
    expectedUpdatedAt: IsoDateTime | null,
  ): Promise<void>;

  saveDocumentPublish<C extends ContentCollection>(
    collection: C,
    doc: PublishableDocument<ContentCollectionMap[C]>,
    revision: RevisionDocument<ContentCollectionMap[C]>,
    expectedUpdatedAt: IsoDateTime,
  ): Promise<void>;

  deleteDocument(collection: ContentCollection, id: DocumentId): Promise<boolean>;

  reorderDocuments(
    collection: ContentCollection,
    orderedIds: readonly DocumentId[],
    actorId: string,
    isoNow: IsoDateTime,
  ): Promise<number>;

  listRevisions<C extends ContentCollection>(
    collection: C,
    id: DocumentId,
  ): Promise<RevisionDocument<ContentCollectionMap[C]>[]>;

  getRevision<C extends ContentCollection>(
    collection: C,
    id: DocumentId,
    revisionNumber: number,
  ): Promise<RevisionDocument<ContentCollectionMap[C]> | null>;

  /* ------------------------------- Media library ---------------------------- */
  getMediaRecord(id: DocumentId): Promise<MediaAssetRecord | null>;
  listMediaRecords(): Promise<MediaAssetRecord[]>;
  saveMediaRecord(record: MediaAssetRecord): Promise<void>;
  deleteMediaRecord(id: DocumentId): Promise<boolean>;

  /* ----------------------------- Contact messages --------------------------- */
  createContactRecord(record: ContactMessageRecord): Promise<void>;
  getContactRecord(id: DocumentId): Promise<ContactMessageRecord | null>;
  listContactRecords(): Promise<ContactMessageRecord[]>;
  updateContactStatus(
    id: DocumentId,
    status: ContactMessageStatus,
    isoNow: IsoDateTime,
  ): Promise<ContactMessageRecord | null>;
  deleteContactRecord(id: DocumentId): Promise<boolean>;

  /* ------------------------------- Activity logs ---------------------------- */
  appendActivity(entry: ActivityLog): Promise<void>;
  listRecentActivity(limit: number): Promise<ActivityLog[]>;

  /* ------------------------------- Rate limiting ---------------------------- */
  consumeRateLimit(
    bucketKey: string,
    maxRequests: number,
    windowMs: number,
    nowMs: number,
  ): Promise<RateLimitDecision>;
}
