import {
  type ActivityLog,
  type AdminApiClient,
  type AdminContentDocument,
  type AdminListQuery,
  type AdminRevision,
  type AdminSession,
  type AdminSingletonDocument,
  type ContactListQuery,
  type ContactMessage,
  type ContentCollection,
  type ContentCollectionMap,
  type CreateContentRequest,
  type CreatePreviewRequest,
  type DashboardSummary,
  type DocumentId,
  type MediaAsset,
  type MediaListQuery,
  type MediaProviderCapabilities,
  type MediaUpdateRequest,
  type Page,
  type PreviewLink,
  type PublishRequest,
  type PublishResult,
  type ReorderRequest,
  type RevertRequest,
  SINGLETON_DOC_IDS,
  type SingletonKey,
  type SingletonMap,
  type StatusCounts,
  type UpdateContactMessageRequest,
  type UpdateDraftRequest,
  createDefaultSingletonDraft,
  createEmptyContentDraft,
} from './contracts';

function createTimestamp(): string {
  return new Date().toISOString();
}

/**
 * Self-contained in-memory Admin API Client for local development, offline demos,
 * and PC browser testing without third-party identity dependencies.
 */
export function createMockAdminApiClient(): AdminApiClient {
  const now = createTimestamp();

  // Seed singletons with canonical defaults
  const singletons = new Map<SingletonKey, AdminSingletonDocument<any>>([
    [
      'website_settings',
      {
        id: SINGLETON_DOC_IDS.website_settings,
        draft: createDefaultSingletonDraft('website_settings'),
        published: createDefaultSingletonDraft('website_settings'),
        status: 'published',
        publishedRevision: 1,
        hasUnpublishedChanges: false,
        createdAt: now,
        updatedAt: now,
        publishedAt: now,
        createdBy: 'demo-admin',
        updatedBy: 'demo-admin',
      },
    ],
    [
      'navigation',
      {
        id: SINGLETON_DOC_IDS.navigation,
        draft: createDefaultSingletonDraft('navigation'),
        published: createDefaultSingletonDraft('navigation'),
        status: 'published',
        publishedRevision: 1,
        hasUnpublishedChanges: false,
        createdAt: now,
        updatedAt: now,
        publishedAt: now,
        createdBy: 'demo-admin',
        updatedBy: 'demo-admin',
      },
    ],
    [
      'design_tokens',
      {
        id: SINGLETON_DOC_IDS.design_tokens,
        draft: createDefaultSingletonDraft('design_tokens'),
        published: createDefaultSingletonDraft('design_tokens'),
        status: 'published',
        publishedRevision: 1,
        hasUnpublishedChanges: false,
        createdAt: now,
        updatedAt: now,
        publishedAt: now,
        createdBy: 'demo-admin',
        updatedBy: 'demo-admin',
      },
    ],
    [
      'profile',
      {
        id: SINGLETON_DOC_IDS.profile,
        draft: createDefaultSingletonDraft('profile'),
        published: createDefaultSingletonDraft('profile'),
        status: 'published',
        publishedRevision: 1,
        hasUnpublishedChanges: false,
        createdAt: now,
        updatedAt: now,
        publishedAt: now,
        createdBy: 'demo-admin',
        updatedBy: 'demo-admin',
      },
    ],
  ]);

  // Seed initial sample project
  const initialProjectDraft = createEmptyContentDraft('projects');
  initialProjectDraft.title = 'Kinetic Type & Spatial Identity';
  initialProjectDraft.slug = 'kinetic-type-spatial-identity';
  initialProjectDraft.summary =
    'Award-winning kinetic identity system exploring dynamic typography and responsive modular grids.';
  initialProjectDraft.year = 2026;
  initialProjectDraft.featured = true;

  const collections: Record<string, Map<string, AdminContentDocument<any>>> = {
    projects: new Map([
      [
        'proj-1',
        {
          id: 'proj-1',
          draft: initialProjectDraft,
          published: initialProjectDraft,
          status: 'published',
          publishedRevision: 1,
          hasUnpublishedChanges: false,
          sortOrder: 0,
          createdAt: now,
          updatedAt: now,
          publishedAt: now,
          createdBy: 'demo-admin',
          updatedBy: 'demo-admin',
        },
      ],
    ]),
    project_categories: new Map(),
    skills: new Map(),
    experience: new Map(),
    education: new Map(),
    graphic_design: new Map(),
    photography: new Map(),
    photography_collections: new Map(),
    blog_posts: new Map(),
  };

  const sampleMedia: MediaAsset[] = [
    {
      id: 'media-1',
      provider: 'imgbb',
      providerAssetId: 'img-1',
      url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
      displayUrl:
        'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
      thumbUrl:
        'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=300&q=80',
      mediumUrl: null,
      width: 1200,
      height: 800,
      sizeBytes: 184000,
      mimeType: 'image/jpeg',
      originalFilename: 'studio-abstract.jpg',
      alt: 'Atmospheric fluid rendering',
      caption: 'Studio Abstract Composition',
      tags: ['branding', 'abstract'],
      category: 'project',
      usage: [],
      replacedBy: null,
      createdAt: now,
      updatedAt: now,
      uploadedBy: 'demo-admin',
    },
  ];

  function getColMap(collection: string): Map<string, AdminContentDocument<any>> {
    let m = collections[collection];
    if (!m) {
      m = new Map();
      collections[collection] = m;
    }
    return m;
  }

  return {
    async getSession(): Promise<AdminSession> {
      return {
        admin: {
          id: 'demo-admin',
          email: 'demo@creativestudio.local',
          displayName: 'Creative Director (Demo)',
          role: 'owner',
          active: true,
          createdAt: now,
          updatedAt: now,
          lastSeenAt: now,
        },
      };
    },

    async getDashboard(): Promise<DashboardSummary> {
      const zeroCounts = (): StatusCounts => ({ draft: 0, published: 0, archived: 0 });
      const projCount = collections.projects?.size ?? 0;

      return {
        content: {
          projects: { draft: 0, published: projCount, archived: 0 },
          project_categories: zeroCounts(),
          skills: zeroCounts(),
          experience: zeroCounts(),
          education: zeroCounts(),
          graphic_design: zeroCounts(),
          photography: zeroCounts(),
          photography_collections: zeroCounts(),
          blog_posts: zeroCounts(),
        },
        mediaAssets: sampleMedia.length,
        contactMessages: { total: 0, unread: 0 },
        recentActivity: [
          {
            id: 'act-1',
            actorId: 'demo-admin',
            actorEmail: 'demo@creativestudio.local',
            action: 'update',
            target: {
              collection: 'website_settings',
              documentId: 'global',
              label: 'Website Settings',
            },
            summary: 'Updated website settings draft in local demo session',
            createdAt: createTimestamp(),
          },
        ],
        lastPublishedAt: now,
      };
    },

    collection<C extends ContentCollection>(collection: C) {
      const col = getColMap(collection);

      return {
        async list(query: AdminListQuery = {}): Promise<Page<AdminContentDocument<C>>> {
          const items = Array.from(col.values()) as AdminContentDocument<C>[];
          return {
            items,
            nextCursor: null,
          };
        },

        async get(id: DocumentId): Promise<AdminContentDocument<C>> {
          const existing = col.get(id);
          if (existing) {
            return existing as AdminContentDocument<C>;
          }
          const draft = createEmptyContentDraft(collection);
          const created: AdminContentDocument<C> = {
            id,
            draft,
            published: null,
            status: 'draft',
            publishedRevision: 0,
            hasUnpublishedChanges: true,
            sortOrder: col.size,
            createdAt: createTimestamp(),
            updatedAt: createTimestamp(),
            publishedAt: null,
            createdBy: 'demo-admin',
            updatedBy: 'demo-admin',
          };
          col.set(id, created);
          return created;
        },

        async create(payload: CreateContentRequest<ContentCollectionMap[C]>): Promise<AdminContentDocument<C>> {
          const id = `${collection}-${Date.now().toString(36)}`;
          const doc: AdminContentDocument<C> = {
            id,
            draft: { ...createEmptyContentDraft(collection), ...payload.draft },
            published: null,
            status: 'draft',
            publishedRevision: 0,
            hasUnpublishedChanges: true,
            sortOrder: col.size,
            createdAt: createTimestamp(),
            updatedAt: createTimestamp(),
            publishedAt: null,
            createdBy: 'demo-admin',
            updatedBy: 'demo-admin',
          };
          col.set(id, doc);
          return doc;
        },

        async updateDraft(
          id: DocumentId,
          payload: UpdateDraftRequest<ContentCollectionMap[C]>,
        ): Promise<AdminContentDocument<C>> {
          const doc = (await this.get(id)) as unknown as AdminContentDocument<C>;
          doc.draft = { ...doc.draft, ...payload.draft };
          doc.hasUnpublishedChanges = true;
          doc.updatedAt = createTimestamp();
          col.set(id, doc);
          return doc;
        },

        async publish(id: DocumentId, payload: PublishRequest): Promise<PublishResult<AdminContentDocument<C>>> {
          const doc = (await this.get(id)) as unknown as AdminContentDocument<C>;
          doc.published = { ...doc.draft };
          doc.status = 'published';
          doc.publishedRevision += 1;
          doc.hasUnpublishedChanges = false;
          doc.publishedAt = createTimestamp();
          doc.updatedAt = createTimestamp();
          col.set(id, doc);
          return {
            document: doc,
            revision: doc.publishedRevision,
            revalidated: true,
          };
        },

        async unpublish(id: DocumentId): Promise<AdminContentDocument<C>> {
          const doc = (await this.get(id)) as unknown as AdminContentDocument<C>;
          doc.status = 'draft';
          doc.hasUnpublishedChanges = true;
          col.set(id, doc);
          return doc;
        },

        async archive(id: DocumentId): Promise<AdminContentDocument<C>> {
          const doc = (await this.get(id)) as unknown as AdminContentDocument<C>;
          doc.status = 'archived';
          col.set(id, doc);
          return doc;
        },

        async restore(id: DocumentId): Promise<AdminContentDocument<C>> {
          const doc = (await this.get(id)) as unknown as AdminContentDocument<C>;
          doc.status = doc.published ? 'published' : 'draft';
          col.set(id, doc);
          return doc;
        },

        async remove(id: DocumentId): Promise<{ deleted: true; id: DocumentId }> {
          col.delete(id);
          return { deleted: true, id };
        },

        async reorder(payload: ReorderRequest): Promise<{ updated: number }> {
          payload.orderedIds.forEach((id, index) => {
            const item = col.get(id);
            if (item) {
              item.sortOrder = index;
            }
          });
          return { updated: payload.orderedIds.length };
        },

        async listRevisions(id: DocumentId): Promise<AdminRevision<ContentCollectionMap[C]>[]> {
          return [];
        },

        async revertToRevision(
          id: DocumentId,
          payload: RevertRequest,
        ): Promise<AdminContentDocument<C>> {
          return (await this.get(id)) as unknown as AdminContentDocument<C>;
        },
      };
    },

    singleton<K extends SingletonKey>(key: K) {
      return {
        async get(): Promise<AdminSingletonDocument<K>> {
          let doc = singletons.get(key) as AdminSingletonDocument<K> | undefined;
          if (!doc) {
            const defaultDraft = createDefaultSingletonDraft(key);
            doc = {
              id: SINGLETON_DOC_IDS[key],
              draft: defaultDraft,
              published: defaultDraft,
              status: 'published',
              publishedRevision: 1,
              hasUnpublishedChanges: false,
              createdAt: createTimestamp(),
              updatedAt: createTimestamp(),
              publishedAt: createTimestamp(),
              createdBy: 'demo-admin',
              updatedBy: 'demo-admin',
            } as AdminSingletonDocument<K>;
            singletons.set(key, doc);
          }
          return doc;
        },

        async updateDraft(
          payload: UpdateDraftRequest<SingletonMap[K]>,
        ): Promise<AdminSingletonDocument<K>> {
          const doc = (await this.get()) as AdminSingletonDocument<K>;
          doc.draft = { ...doc.draft, ...payload.draft };
          doc.hasUnpublishedChanges = true;
          doc.updatedAt = createTimestamp();
          singletons.set(key, doc);
          return doc;
        },

        async publish(payload: PublishRequest): Promise<PublishResult<AdminSingletonDocument<K>>> {
          const doc = (await this.get()) as AdminSingletonDocument<K>;
          doc.published = { ...doc.draft };
          doc.publishedRevision += 1;
          doc.hasUnpublishedChanges = false;
          doc.publishedAt = createTimestamp();
          doc.updatedAt = createTimestamp();
          singletons.set(key, doc);
          return {
            document: doc,
            revision: doc.publishedRevision,
            revalidated: true,
          };
        },

        async listRevisions(): Promise<AdminRevision<SingletonMap[K]>[]> {
          return [];
        },

        async revertToRevision(payload: RevertRequest): Promise<AdminSingletonDocument<K>> {
          return (await this.get()) as AdminSingletonDocument<K>;
        },
      };
    },

    media: {
      async getCapabilities(): Promise<MediaProviderCapabilities> {
        return {
          provider: 'imgbb',
          maxUploadBytes: 16 * 1024 * 1024,
          supportsRemoteDelete: false,
        };
      },

      async list(query: MediaListQuery = {}): Promise<Page<MediaAsset>> {
        return {
          items: sampleMedia,
          nextCursor: null,
        };
      },

      async upload(formData: FormData): Promise<MediaAsset> {
        const jsonUpload = (
          formData as unknown as {
            __studioJsonUpload?: {
              fileBase64?: string;
              filename?: string;
              mimeType?: string;
              meta?: {
                alt?: string;
                caption?: string | null;
                category?: MediaAsset['category'];
                tags?: string[];
              };
            };
          }
        )?.__studioJsonUpload;
        const filePart = (formData as unknown as { _parts?: [string, any][] })?._parts?.find(
          (p) => p[0] === 'file',
        )?.[1];
        const resolvedUrl =
          typeof filePart?.uri === 'string' && filePart.uri.startsWith('http')
            ? filePart.uri
            : jsonUpload?.fileBase64
              ? `data:${jsonUpload.mimeType ?? 'image/jpeg'};base64,${jsonUpload.fileBase64}`
              : 'https://i.ibb.co/d0Fc41gj/creator-portrait.jpg';
        const item: MediaAsset = {
          id: `media-${Date.now().toString(36)}`,
          provider: 'imgbb',
          providerAssetId: `f-${Date.now().toString(36)}`,
          url: resolvedUrl,
          displayUrl: resolvedUrl,
          thumbUrl: resolvedUrl,
          mediumUrl: null,
          width: 1200,
          height: 800,
          sizeBytes: 180000,
          mimeType: 'image/jpeg',
          originalFilename: jsonUpload?.filename ?? filePart?.name ?? 'uploaded-artwork.jpg',
          alt: jsonUpload?.meta?.alt ?? 'Portfolio visual asset',
          caption: jsonUpload?.meta?.caption ?? 'Uploaded Artwork',
          tags: jsonUpload?.meta?.tags ?? ['portfolio'],
          category: jsonUpload?.meta?.category ?? 'project',
          usage: [],
          replacedBy: null,
          createdAt: createTimestamp(),
          updatedAt: createTimestamp(),
          uploadedBy: 'demo-admin',
        };
        sampleMedia.unshift(item);
        return item;
      },

      async updateMetadata(id: DocumentId, payload: MediaUpdateRequest): Promise<MediaAsset> {
        const existing = sampleMedia.find((m) => m.id === id);
        if (existing) {
          if (payload.caption !== undefined) existing.caption = payload.caption;
          if (payload.alt !== undefined) existing.alt = payload.alt;
          if (payload.category !== undefined) existing.category = payload.category;
          if (payload.tags !== undefined) existing.tags = payload.tags;
          existing.updatedAt = createTimestamp();
          return existing;
        }
        return sampleMedia[0]!;
      },

      async remove(id: DocumentId): Promise<{ deleted: true; id: DocumentId; remoteDeleted: boolean }> {
        const idx = sampleMedia.findIndex((m) => m.id === id);
        if (idx >= 0) {
          sampleMedia.splice(idx, 1);
        }
        return { deleted: true, id, remoteDeleted: false };
      },
    },

    contactMessages: {
      async list(query: ContactListQuery = {}): Promise<Page<ContactMessage>> {
        return {
          items: [],
          nextCursor: null,
        };
      },

      async updateStatus(id: DocumentId, payload: UpdateContactMessageRequest): Promise<ContactMessage> {
        return {
          id,
          name: 'Inquirer',
          email: 'hello@example.com',
          subject: 'Inquiry',
          message: 'Hello!',
          inquiryType: 'ui-ux',
          status: payload.status,
          createdAt: createTimestamp(),
          updatedAt: createTimestamp(),
        };
      },

      async remove(id: DocumentId): Promise<{ deleted: true; id: DocumentId }> {
        return { deleted: true, id };
      },
    },

    async createPreviewLink(payload: CreatePreviewRequest): Promise<PreviewLink> {
      return {
        url: `http://localhost:3000${payload.path}`,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      };
    },
  };
}
