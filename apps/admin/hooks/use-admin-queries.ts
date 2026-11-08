import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminQueryKeys } from '@/services/api';
import {
  type AdminListQuery,
  type ContactListQuery,
  type ContentCollection,
  type ContentCollectionMap,
  type CreateContentRequest,
  type DocumentId,
  type MediaListQuery,
  type MediaUpdateRequest,
  type MediaUploadMeta,
  type PublishRequest,
  type ReorderRequest,
  type RevertRequest,
  type SingletonKey,
  type SingletonMap,
  type UpdateContactMessageRequest,
  type UpdateDraftRequest,
} from '@/services/contracts';
import { type PreparedLocalImage, uploadPreparedMedia } from '@/services/media-upload';
import { useAdminRuntime } from './use-api-client';

export function useDashboardQuery() {
  const { api } = useAdminRuntime();
  return useQuery({
    queryKey: adminQueryKeys.dashboard(),
    queryFn: () => api.getDashboard(),
    staleTime: 15_000,
  });
}

export function useCollectionListQuery<C extends ContentCollection>(
  collection: C,
  query: AdminListQuery = {},
) {
  const { api } = useAdminRuntime();
  return useQuery({
    queryKey: adminQueryKeys.collectionList(collection, query),
    queryFn: () => api.collection(collection).list(query),
  });
}

export function useCollectionDocQuery<C extends ContentCollection>(
  collection: C,
  id: DocumentId | null,
) {
  const { api } = useAdminRuntime();
  return useQuery({
    queryKey: adminQueryKeys.collectionDoc(collection, id ?? 'new'),
    queryFn: () => api.collection(collection).get(id!),
    enabled: Boolean(id && id !== 'new'),
  });
}

export function useCollectionRevisionsQuery<C extends ContentCollection>(
  collection: C,
  id: DocumentId | null,
  enabled = false,
) {
  const { api } = useAdminRuntime();
  return useQuery({
    queryKey: adminQueryKeys.collectionRevisions(collection, id ?? 'none'),
    queryFn: () => api.collection(collection).listRevisions(id!),
    enabled: Boolean(enabled && id && id !== 'new'),
  });
}

export function useCollectionMutations<C extends ContentCollection>(collection: C) {
  const { api } = useAdminRuntime();
  const queryClient = useQueryClient();

  const invalidateAll = async (id?: string) => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.collectionAll(collection) }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard() }),
      id
        ? queryClient.invalidateQueries({ queryKey: adminQueryKeys.collectionDoc(collection, id) })
        : Promise.resolve(),
    ]);
  };

  const create = useMutation({
    mutationFn: (payload: CreateContentRequest<ContentCollectionMap[C]>) =>
      api.collection(collection).create(payload),
    onSuccess: async (doc) => {
      await invalidateAll(doc.id);
    },
  });

  const updateDraft = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: DocumentId;
      payload: UpdateDraftRequest<ContentCollectionMap[C]>;
    }) => api.collection(collection).updateDraft(id, payload),
    onSuccess: async (doc) => {
      await invalidateAll(doc.id);
    },
  });

  const publish = useMutation({
    mutationFn: ({ id, payload }: { id: DocumentId; payload: PublishRequest }) =>
      api.collection(collection).publish(id, payload),
    onSuccess: async (result) => {
      await invalidateAll(result.document.id);
    },
  });

  const unpublish = useMutation({
    mutationFn: (id: DocumentId) => api.collection(collection).unpublish(id),
    onSuccess: async (doc) => {
      await invalidateAll(doc.id);
    },
  });

  const archive = useMutation({
    mutationFn: (id: DocumentId) => api.collection(collection).archive(id),
    onSuccess: async (doc) => {
      await invalidateAll(doc.id);
    },
  });

  const restore = useMutation({
    mutationFn: (id: DocumentId) => api.collection(collection).restore(id),
    onSuccess: async (doc) => {
      await invalidateAll(doc.id);
    },
  });

  const remove = useMutation({
    mutationFn: (id: DocumentId) => api.collection(collection).remove(id),
    onSuccess: async () => {
      await invalidateAll();
    },
  });

  const reorder = useMutation({
    mutationFn: (payload: ReorderRequest) => api.collection(collection).reorder(payload),
    onSuccess: async () => {
      await invalidateAll();
    },
  });

  const revert = useMutation({
    mutationFn: ({ id, payload }: { id: DocumentId; payload: RevertRequest }) =>
      api.collection(collection).revertToRevision(id, payload),
    onSuccess: async (doc) => {
      await invalidateAll(doc.id);
    },
  });

  return { create, updateDraft, publish, unpublish, archive, restore, remove, reorder, revert };
}

export function useSingletonQuery<K extends SingletonKey>(key: K) {
  const { api } = useAdminRuntime();
  return useQuery({
    queryKey: adminQueryKeys.singleton(key),
    queryFn: () => api.singleton(key).get(),
  });
}

export function useSingletonRevisionsQuery<K extends SingletonKey>(key: K, enabled = false) {
  const { api } = useAdminRuntime();
  return useQuery({
    queryKey: adminQueryKeys.singletonRevisions(key),
    queryFn: () => api.singleton(key).listRevisions(),
    enabled,
  });
}

export function useSingletonMutations<K extends SingletonKey>(key: K) {
  const { api } = useAdminRuntime();
  const queryClient = useQueryClient();

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.singleton(key) }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.singletonRevisions(key) }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard() }),
    ]);
  };

  const updateDraft = useMutation({
    mutationFn: (payload: UpdateDraftRequest<SingletonMap[K]>) =>
      api.singleton(key).updateDraft(payload),
    onSuccess: invalidate,
  });

  const publish = useMutation({
    mutationFn: (payload: PublishRequest) => api.singleton(key).publish(payload),
    onSuccess: invalidate,
  });

  const revert = useMutation({
    mutationFn: (payload: RevertRequest) => api.singleton(key).revertToRevision(payload),
    onSuccess: invalidate,
  });

  return { updateDraft, publish, revert };
}

export function useMediaCapabilitiesQuery() {
  const { api } = useAdminRuntime();
  return useQuery({
    queryKey: adminQueryKeys.mediaCapabilities(),
    queryFn: () => api.media.getCapabilities(),
    staleTime: 300_000,
  });
}

export function useMediaListQuery(query: MediaListQuery = {}) {
  const { api } = useAdminRuntime();
  return useQuery({
    queryKey: adminQueryKeys.mediaList(query),
    queryFn: () => api.media.list(query),
  });
}

export function useMediaMutations() {
  const { api } = useAdminRuntime();
  const queryClient = useQueryClient();

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.mediaAll() }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard() }),
    ]);
  };

  const upload = useMutation({
    mutationFn: ({ prepared, meta }: { prepared: PreparedLocalImage; meta: MediaUploadMeta }) =>
      uploadPreparedMedia(api, prepared, meta),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: adminQueryKeys.all });
    },
  });

  const updateMetadata = useMutation({
    mutationFn: ({ id, payload }: { id: DocumentId; payload: MediaUpdateRequest }) =>
      api.media.updateMetadata(id, payload),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: DocumentId) => api.media.remove(id),
    onSuccess: invalidate,
  });

  return { upload, updateMetadata, remove };
}

export function useContactListQuery(query: ContactListQuery = {}) {
  const { api } = useAdminRuntime();
  return useQuery({
    queryKey: adminQueryKeys.contactsList(query),
    queryFn: () => api.contactMessages.list(query),
  });
}

export function useContactMutations() {
  const { api } = useAdminRuntime();
  const queryClient = useQueryClient();

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.contactsAll() }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard() }),
    ]);
  };

  const updateStatus = useMutation({
    mutationFn: ({ id, payload }: { id: DocumentId; payload: UpdateContactMessageRequest }) =>
      api.contactMessages.updateStatus(id, payload),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: DocumentId) => api.contactMessages.remove(id),
    onSuccess: invalidate,
  });

  return { updateStatus, remove };
}
