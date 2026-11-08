import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import {
  checkContentPublishReadiness,
  checkSingletonPublishReadiness,
  classifyApiError,
  type ClassifiedApiError,
} from '@/services/cms-helpers';
import {
  createDefaultSingletonDraft,
  createEmptyContentDraft,
  type ContentCollection,
  type ContentCollectionMap,
  type ContentStatus,
  type SingletonKey,
  type SingletonMap,
} from '@/services/contracts';
import { openSignedDraftPreview } from '@/services/preview';
import {
  useCollectionDocQuery,
  useCollectionMutations,
  useCollectionRevisionsQuery,
  useSingletonMutations,
  useSingletonQuery,
  useSingletonRevisionsQuery,
} from './use-admin-queries';
import { useAdminRuntime } from './use-api-client';

export function useCollectionDocumentEditor<C extends ContentCollection>({
  collection,
  id,
  onCreated,
  onDeleted,
}: {
  collection: C;
  id: string;
  onCreated: (createdId: string) => void;
  onDeleted: () => void;
}) {
  const isNew = id === 'new';
  const { api } = useAdminRuntime();
  const docQuery = useCollectionDocQuery(collection, isNew ? null : id);
  const mutations = useCollectionMutations(collection);
  const [revisionsRequested, setRevisionsRequested] = useState(false);
  const revisionsQuery = useCollectionRevisionsQuery(
    collection,
    isNew ? null : id,
    revisionsRequested,
  );

  const [draft, setDraft] = useState<ContentCollectionMap[C]>(() =>
    createEmptyContentDraft(collection),
  );
  const [serverUpdatedAt, setServerUpdatedAt] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [lastError, setLastError] = useState<ClassifiedApiError | null>(null);

  useEffect(() => {
    if (isNew) {
      setDraft(createEmptyContentDraft(collection));
      setServerUpdatedAt(null);
      setIsDirty(false);
      setLastError(null);
      return;
    }
    if (docQuery.data && docQuery.data.updatedAt !== serverUpdatedAt) {
      setDraft(docQuery.data.draft);
      setServerUpdatedAt(docQuery.data.updatedAt);
      setIsDirty(false);
      setLastError(null);
    }
  }, [isNew, collection, docQuery.data, serverUpdatedAt]);

  const updateField = useCallback(
    (updater: (prev: ContentCollectionMap[C]) => ContentCollectionMap[C]) => {
      setDraft((prev) => updater(prev));
      setIsDirty(true);
    },
    [],
  );

  const publishReadiness = useMemo(
    () => checkContentPublishReadiness(collection, draft),
    [collection, draft],
  );

  const handleError = useCallback(
    (err: unknown) => {
      const classified = classifyApiError(err);
      setLastError(classified);
      if (classified.isConflict) {
        Alert.alert(
          classified.title,
          'Another session saved newer changes to this document. Reload the latest version?',
          [
            { text: 'Keep My Local Draft', style: 'cancel' },
            {
              text: 'Reload Server Copy',
              style: 'destructive',
              onPress: () => {
                setServerUpdatedAt(null);
                void docQuery.refetch();
              },
            },
          ],
        );
      } else {
        Alert.alert(classified.title, classified.message);
      }
    },
    [docQuery],
  );

  const saveDraft = useCallback(async () => {
    setLastError(null);
    try {
      if (isNew) {
        const created = await mutations.create.mutateAsync({ draft });
        setDraft(created.draft);
        setServerUpdatedAt(created.updatedAt);
        setIsDirty(false);
        onCreated(created.id);
        return created;
      }
      if (!serverUpdatedAt) {
        return null;
      }
      const updated = await mutations.updateDraft.mutateAsync({
        id,
        payload: { draft, expectedUpdatedAt: serverUpdatedAt },
      });
      setDraft(updated.draft);
      setServerUpdatedAt(updated.updatedAt);
      setIsDirty(false);
      return updated;
    } catch (error) {
      handleError(error);
      return null;
    }
  }, [
    isNew,
    mutations.create,
    mutations.updateDraft,
    draft,
    serverUpdatedAt,
    id,
    onCreated,
    handleError,
  ]);

  const publish = useCallback(
    async (note: string | null) => {
      if (isNew) {
        return;
      }
      setLastError(null);
      try {
        let currentUpdatedAt = serverUpdatedAt;
        if (isDirty && serverUpdatedAt) {
          const saved = await mutations.updateDraft.mutateAsync({
            id,
            payload: { draft, expectedUpdatedAt: serverUpdatedAt },
          });
          currentUpdatedAt = saved.updatedAt;
          setDraft(saved.draft);
          setServerUpdatedAt(saved.updatedAt);
          setIsDirty(false);
        }
        if (!currentUpdatedAt) {
          return;
        }
        const result = await mutations.publish.mutateAsync({
          id,
          payload: { expectedUpdatedAt: currentUpdatedAt, note },
        });
        setDraft(result.document.draft);
        setServerUpdatedAt(result.document.updatedAt);
        setIsDirty(false);
        if (!result.revalidated) {
          Alert.alert(
            'Published (Cache Notice)',
            `Revision #${result.revision} is saved as published, though the website cache webhook did not respond immediately.`,
          );
        } else {
          Alert.alert('Published Live', `Revision #${result.revision} is now live on the website.`);
        }
      } catch (error) {
        handleError(error);
      }
    },
    [
      isNew,
      serverUpdatedAt,
      isDirty,
      mutations.updateDraft,
      mutations.publish,
      id,
      draft,
      handleError,
    ],
  );

  const previewPath = useCallback(
    async (targetPath: string) => {
      try {
        if (isDirty && !isNew && serverUpdatedAt) {
          const saved = await mutations.updateDraft.mutateAsync({
            id,
            payload: { draft, expectedUpdatedAt: serverUpdatedAt },
          });
          setDraft(saved.draft);
          setServerUpdatedAt(saved.updatedAt);
          setIsDirty(false);
        }
        await openSignedDraftPreview(api, targetPath);
      } catch (error) {
        handleError(error);
      }
    },
    [isDirty, isNew, serverUpdatedAt, mutations.updateDraft, id, draft, api, handleError],
  );

  const unpublish = useCallback(async () => {
    if (isNew) return;
    try {
      const updated = await mutations.unpublish.mutateAsync(id);
      setServerUpdatedAt(updated.updatedAt);
    } catch (error) {
      handleError(error);
    }
  }, [isNew, mutations.unpublish, id, handleError]);

  const archive = useCallback(async () => {
    if (isNew) return;
    try {
      const updated = await mutations.archive.mutateAsync(id);
      setServerUpdatedAt(updated.updatedAt);
    } catch (error) {
      handleError(error);
    }
  }, [isNew, mutations.archive, id, handleError]);

  const restore = useCallback(async () => {
    if (isNew) return;
    try {
      const updated = await mutations.restore.mutateAsync(id);
      setServerUpdatedAt(updated.updatedAt);
    } catch (error) {
      handleError(error);
    }
  }, [isNew, mutations.restore, id, handleError]);

  const remove = useCallback(async () => {
    if (isNew) return;
    try {
      await mutations.remove.mutateAsync(id);
      setIsDirty(false);
      onDeleted();
    } catch (error) {
      handleError(error);
    }
  }, [isNew, mutations.remove, id, onDeleted, handleError]);

  const revertToRevision = useCallback(
    async (revision: number) => {
      if (isNew) return;
      try {
        const updated = await mutations.revert.mutateAsync({ id, payload: { revision } });
        setDraft(updated.draft);
        setServerUpdatedAt(updated.updatedAt);
        setIsDirty(false);
      } catch (error) {
        handleError(error);
      }
    },
    [isNew, mutations.revert, id, handleError],
  );

  const status: ContentStatus = docQuery.data?.status ?? 'draft';
  const hasUnpublishedChanges = docQuery.data?.hasUnpublishedChanges ?? false;

  return {
    isNew,
    isLoading: !isNew && docQuery.isPending,
    isRefetching: docQuery.isRefetching,
    refetch: () => void docQuery.refetch(),
    draft,
    updateField,
    isDirty,
    status,
    hasUnpublishedChanges,
    publishReadiness,
    lastError,
    savingDraft: mutations.create.isPending || mutations.updateDraft.isPending,
    publishing: mutations.publish.isPending,
    revisions: revisionsQuery.data ?? [],
    requestRevisions: () => setRevisionsRequested(true),
    saveDraft,
    publish,
    previewPath,
    unpublish,
    archive,
    restore,
    remove,
    revertToRevision,
  };
}

export function useSingletonDocumentEditor<K extends SingletonKey>(key: K) {
  const { api } = useAdminRuntime();
  const docQuery = useSingletonQuery(key);
  const mutations = useSingletonMutations(key);
  const [revisionsRequested, setRevisionsRequested] = useState(false);
  const revisionsQuery = useSingletonRevisionsQuery(key, revisionsRequested);

  const [draft, setDraft] = useState<SingletonMap[K]>(() => createDefaultSingletonDraft(key));
  const [serverUpdatedAt, setServerUpdatedAt] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [lastError, setLastError] = useState<ClassifiedApiError | null>(null);

  useEffect(() => {
    if (docQuery.data && docQuery.data.updatedAt !== serverUpdatedAt) {
      setDraft(docQuery.data.draft);
      setServerUpdatedAt(docQuery.data.updatedAt);
      setIsDirty(false);
      setLastError(null);
    }
  }, [docQuery.data, serverUpdatedAt]);

  const updateField = useCallback((updater: (prev: SingletonMap[K]) => SingletonMap[K]) => {
    setDraft((prev) => updater(prev));
    setIsDirty(true);
  }, []);

  const publishReadiness = useMemo(() => checkSingletonPublishReadiness(key, draft), [key, draft]);

  const handleError = useCallback(
    (err: unknown) => {
      const classified = classifyApiError(err);
      setLastError(classified);
      if (classified.isConflict) {
        Alert.alert(
          classified.title,
          'Another session updated these studio settings. Reload the latest version?',
          [
            { text: 'Keep Local Draft', style: 'cancel' },
            {
              text: 'Reload Server Copy',
              style: 'destructive',
              onPress: () => {
                setServerUpdatedAt(null);
                void docQuery.refetch();
              },
            },
          ],
        );
      } else {
        Alert.alert(classified.title, classified.message);
      }
    },
    [docQuery],
  );

  const saveDraft = useCallback(async () => {
    if (!serverUpdatedAt) return null;
    setLastError(null);
    try {
      const updated = await mutations.updateDraft.mutateAsync({
        draft,
        expectedUpdatedAt: serverUpdatedAt,
      });
      setDraft(updated.draft);
      setServerUpdatedAt(updated.updatedAt);
      setIsDirty(false);
      return updated;
    } catch (error) {
      handleError(error);
      return null;
    }
  }, [serverUpdatedAt, mutations.updateDraft, draft, handleError]);

  const publish = useCallback(
    async (note: string | null) => {
      if (!serverUpdatedAt) return;
      setLastError(null);
      try {
        let currentUpdatedAt = serverUpdatedAt;
        if (isDirty) {
          const saved = await mutations.updateDraft.mutateAsync({
            draft,
            expectedUpdatedAt: serverUpdatedAt,
          });
          currentUpdatedAt = saved.updatedAt;
          setDraft(saved.draft);
          setServerUpdatedAt(saved.updatedAt);
          setIsDirty(false);
        }
        const result = await mutations.publish.mutateAsync({
          expectedUpdatedAt: currentUpdatedAt,
          note,
        });
        setDraft(result.document.draft);
        setServerUpdatedAt(result.document.updatedAt);
        setIsDirty(false);
        Alert.alert(
          result.revalidated ? 'Published Live' : 'Published (Cache Notice)',
          `Revision #${result.revision} saved.`,
        );
      } catch (error) {
        handleError(error);
      }
    },
    [serverUpdatedAt, isDirty, mutations.updateDraft, mutations.publish, draft, handleError],
  );

  const previewPath = useCallback(
    async (targetPath: string) => {
      try {
        if (isDirty && serverUpdatedAt) {
          const saved = await mutations.updateDraft.mutateAsync({
            draft,
            expectedUpdatedAt: serverUpdatedAt,
          });
          setDraft(saved.draft);
          setServerUpdatedAt(saved.updatedAt);
          setIsDirty(false);
        }
        await openSignedDraftPreview(api, targetPath);
      } catch (error) {
        handleError(error);
      }
    },
    [isDirty, serverUpdatedAt, mutations.updateDraft, draft, api, handleError],
  );

  const revertToRevision = useCallback(
    async (revision: number) => {
      try {
        const updated = await mutations.revert.mutateAsync({ revision });
        setDraft(updated.draft);
        setServerUpdatedAt(updated.updatedAt);
        setIsDirty(false);
      } catch (error) {
        handleError(error);
      }
    },
    [mutations.revert, handleError],
  );

  return {
    isLoading: docQuery.isPending,
    isRefetching: docQuery.isRefetching,
    refetch: () => void docQuery.refetch(),
    draft,
    updateField,
    isDirty,
    status: docQuery.data?.status ?? ('draft' as ContentStatus),
    hasUnpublishedChanges: docQuery.data?.hasUnpublishedChanges ?? false,
    publishReadiness,
    lastError,
    savingDraft: mutations.updateDraft.isPending,
    publishing: mutations.publish.isPending,
    revisions: revisionsQuery.data ?? [],
    requestRevisions: () => setRevisionsRequested(true),
    saveDraft,
    publish,
    previewPath,
    revertToRevision,
  };
}
