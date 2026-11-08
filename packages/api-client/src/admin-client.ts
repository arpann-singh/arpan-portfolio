import type {
  AdminContentDocument,
  AdminListQuery,
  AdminRevision,
  AdminSession,
  AdminSingletonDocument,
  ContactListQuery,
  ContactMessage,
  ContentCollection,
  ContentCollectionMap,
  CreateContentRequest,
  CreatePreviewRequest,
  DashboardSummary,
  DocumentId,
  MediaAsset,
  MediaListQuery,
  MediaProviderCapabilities,
  MediaUpdateRequest,
  Page,
  PreviewLink,
  PublishRequest,
  PublishResult,
  ReorderRequest,
  RevertRequest,
  SingletonKey,
  SingletonMap,
  UpdateContactMessageRequest,
  UpdateDraftRequest,
} from '@studio/shared-types';
import { COLLECTION_ROUTE_SEGMENTS, SINGLETON_ROUTE_SEGMENTS } from './routes.js';
import { createHttpTransport, type TransportOptions } from './transport.js';

export type AdminApiClientOptions = TransportOptions;

export function createAdminApiClient(options: AdminApiClientOptions) {
  const request = createHttpTransport(options);

  function collectionResource<C extends ContentCollection>(collection: C) {
    const seg = COLLECTION_ROUTE_SEGMENTS[collection];
    type Doc = AdminContentDocument<C>;
    type Content = ContentCollectionMap[C];

    return {
      list: (query: AdminListQuery = {}, signal?: AbortSignal) =>
        request<Page<Doc>>(`/admin/${seg}`, {
          query: { ...query },
          ...(signal ? { signal } : {}),
        }),

      get: (id: DocumentId, signal?: AbortSignal) =>
        request<Doc>(`/admin/${seg}/${encodeURIComponent(id)}`, {
          ...(signal ? { signal } : {}),
        }),

      create: (payload: CreateContentRequest<Content>) =>
        request<Doc>(`/admin/${seg}`, { method: 'POST', body: payload }),

      updateDraft: (id: DocumentId, payload: UpdateDraftRequest<Content>) =>
        request<Doc>(`/admin/${seg}/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: payload,
        }),

      publish: (id: DocumentId, payload: PublishRequest) =>
        request<PublishResult<Doc>>(`/admin/${seg}/${encodeURIComponent(id)}/publish`, {
          method: 'POST',
          body: payload,
        }),

      unpublish: (id: DocumentId) =>
        request<Doc>(`/admin/${seg}/${encodeURIComponent(id)}/unpublish`, {
          method: 'POST',
        }),

      archive: (id: DocumentId) =>
        request<Doc>(`/admin/${seg}/${encodeURIComponent(id)}/archive`, {
          method: 'POST',
        }),

      restore: (id: DocumentId) =>
        request<Doc>(`/admin/${seg}/${encodeURIComponent(id)}/restore`, {
          method: 'POST',
        }),

      remove: (id: DocumentId) =>
        request<{ deleted: true; id: DocumentId }>(`/admin/${seg}/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        }),

      reorder: (payload: ReorderRequest) =>
        request<{ updated: number }>(`/admin/${seg}/reorder`, {
          method: 'POST',
          body: payload,
        }),

      listRevisions: (id: DocumentId, signal?: AbortSignal) =>
        request<AdminRevision<Content>[]>(`/admin/${seg}/${encodeURIComponent(id)}/revisions`, {
          ...(signal ? { signal } : {}),
        }),

      revertToRevision: (id: DocumentId, payload: RevertRequest) =>
        request<Doc>(`/admin/${seg}/${encodeURIComponent(id)}/revert`, {
          method: 'POST',
          body: payload,
        }),
    };
  }

  function singletonResource<K extends SingletonKey>(key: K) {
    const seg = SINGLETON_ROUTE_SEGMENTS[key];
    type Doc = AdminSingletonDocument<K>;
    type Content = SingletonMap[K];

    return {
      get: (signal?: AbortSignal) =>
        request<Doc>(`/admin/${seg}`, {
          ...(signal ? { signal } : {}),
        }),

      updateDraft: (payload: UpdateDraftRequest<Content>) =>
        request<Doc>(`/admin/${seg}`, { method: 'PATCH', body: payload }),

      publish: (payload: PublishRequest) =>
        request<PublishResult<Doc>>(`/admin/${seg}/publish`, {
          method: 'POST',
          body: payload,
        }),

      listRevisions: (signal?: AbortSignal) =>
        request<AdminRevision<Content>[]>(`/admin/${seg}/revisions`, {
          ...(signal ? { signal } : {}),
        }),

      revertToRevision: (payload: RevertRequest) =>
        request<Doc>(`/admin/${seg}/revert`, { method: 'POST', body: payload }),
    };
  }

  return {
    getSession: (signal?: AbortSignal) =>
      request<AdminSession>('/admin/session', { ...(signal ? { signal } : {}) }),

    getDashboard: (signal?: AbortSignal) =>
      request<DashboardSummary>('/admin/dashboard', { ...(signal ? { signal } : {}) }),

    collection: collectionResource,
    singleton: singletonResource,

    media: {
      getCapabilities: (signal?: AbortSignal) =>
        request<MediaProviderCapabilities>('/admin/media/capabilities', {
          ...(signal ? { signal } : {}),
        }),

      list: (query: MediaListQuery = {}, signal?: AbortSignal) =>
        request<Page<MediaAsset>>('/admin/media', {
          query: { ...query },
          ...(signal ? { signal } : {}),
        }),

      upload: (formData: FormData, signal?: AbortSignal) =>
        request<MediaAsset>('/admin/media/upload', {
          method: 'POST',
          formData,
          ...(signal ? { signal } : {}),
        }),

      updateMetadata: (id: DocumentId, payload: MediaUpdateRequest) =>
        request<MediaAsset>(`/admin/media/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: payload,
        }),

      remove: (id: DocumentId) =>
        request<{ deleted: true; id: DocumentId; remoteDeleted: boolean }>(
          `/admin/media/${encodeURIComponent(id)}`,
          { method: 'DELETE' },
        ),
    },

    contactMessages: {
      list: (query: ContactListQuery = {}, signal?: AbortSignal) =>
        request<Page<ContactMessage>>('/admin/contact-messages', {
          query: { ...query },
          ...(signal ? { signal } : {}),
        }),

      updateStatus: (id: DocumentId, payload: UpdateContactMessageRequest) =>
        request<ContactMessage>(`/admin/contact-messages/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: payload,
        }),

      remove: (id: DocumentId) =>
        request<{ deleted: true; id: DocumentId }>(
          `/admin/contact-messages/${encodeURIComponent(id)}`,
          { method: 'DELETE' },
        ),
    },

    createPreviewLink: (payload: CreatePreviewRequest) =>
      request<PreviewLink>('/admin/preview', { method: 'POST', body: payload }),
  };
}

export type AdminApiClient = ReturnType<typeof createAdminApiClient>;
