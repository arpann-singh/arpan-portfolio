import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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

function extractMediaSignature(value: unknown): string {
  if (!value || typeof value !== 'object') {
    return '';
  }
  const signatures: string[] = [];
  const visit = (node: unknown) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) {
        visit(item);
      }
      return;
    }
    const rec = node as Record<string, unknown>;
    if (typeof rec.mediaId === 'string' && typeof rec.url === 'string') {
      signatures.push(`${rec.mediaId}:${rec.url}`);
    }
    for (const val of Object.values(rec)) {
      if (val && typeof val === 'object') {
        visit(val);
      }
    }
  };
  visit(value);
  return signatures.join('|');
}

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

  const draftRef = useRef<ContentCollectionMap[C]>(draft);
  const serverUpdatedAtRef = useRef<string | null>(null);
  const isDirtyRef = useRef<boolean>(false);
  const autoSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isNew) {
      const initial = createEmptyContentDraft(collection);
      draftRef.current = initial;
      serverUpdatedAtRef.current = null;
      isDirtyRef.current = false;
      setDraft(initial);
      setServerUpdatedAt(null);
      setIsDirty(false);
      setLastError(null);
      return;
    }
    if (docQuery.data && docQuery.data.updatedAt !== serverUpdatedAtRef.current) {
      serverUpdatedAtRef.current = docQuery.data.updatedAt;
      setServerUpdatedAt(docQuery.data.updatedAt);
      if (!isDirtyRef.current) {
        draftRef.current = docQuery.data.draft;
        setDraft(docQuery.data.draft);
      }
      setLastError(null);
    }
  }, [isNew, collection, docQuery.data]);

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
                isDirtyRef.current = false;
                serverUpdatedAtRef.current = null;
                setIsDirty(false);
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

  const updateDraftWithConflictRetry = useCallback(
    async (nextDraft: ContentCollectionMap[C]) => {
      let expectedUpdatedAt = serverUpdatedAtRef.current;
      if (!expectedUpdatedAt) {
        const latest = await api.collection(collection).get(id);
        expectedUpdatedAt = latest.updatedAt;
        serverUpdatedAtRef.current = expectedUpdatedAt;
      }
      try {
        return await mutations.updateDraft.mutateAsync({
          id,
          payload: { draft: nextDraft, expectedUpdatedAt },
        });
      } catch (error) {
        if (classifyApiError(error).isConflict) {
          const latest = await api.collection(collection).get(id);
          serverUpdatedAtRef.current = latest.updatedAt;
          return await mutations.updateDraft.mutateAsync({
            id,
            payload: { draft: nextDraft, expectedUpdatedAt: latest.updatedAt },
          });
        }
        throw error;
      }
    },
    [api, collection, id, mutations.updateDraft],
  );

  const saveDraft = useCallback(async () => {
    if (autoSyncTimerRef.current) {
      clearTimeout(autoSyncTimerRef.current);
      autoSyncTimerRef.current = null;
    }
    setLastError(null);
    const currentDraft = draftRef.current;
    try {
      if (isNew) {
        const created = await mutations.create.mutateAsync({ draft: currentDraft });
        draftRef.current = created.draft;
        serverUpdatedAtRef.current = created.updatedAt;
        isDirtyRef.current = false;
        setDraft(created.draft);
        setServerUpdatedAt(created.updatedAt);
        setIsDirty(false);
        onCreated(created.id);
        return created;
      }
      const updated = await updateDraftWithConflictRetry(currentDraft);
      draftRef.current = updated.draft;
      serverUpdatedAtRef.current = updated.updatedAt;
      isDirtyRef.current = false;
      setDraft(updated.draft);
      setServerUpdatedAt(updated.updatedAt);
      setIsDirty(false);
      return updated;
    } catch (error) {
      handleError(error);
      return null;
    }
  }, [isNew, mutations.create, onCreated, updateDraftWithConflictRetry, handleError]);

  const publish = useCallback(
    async (note: string | null, options?: { silent?: boolean }) => {
      if (isNew) {
        return;
      }
      if (autoSyncTimerRef.current) {
        clearTimeout(autoSyncTimerRef.current);
        autoSyncTimerRef.current = null;
      }
      setLastError(null);
      try {
        let currentUpdatedAt = serverUpdatedAtRef.current;
        if (isDirtyRef.current || !currentUpdatedAt) {
          const saved = await updateDraftWithConflictRetry(draftRef.current);
          currentUpdatedAt = saved.updatedAt;
          draftRef.current = saved.draft;
          serverUpdatedAtRef.current = saved.updatedAt;
          isDirtyRef.current = false;
          setDraft(saved.draft);
          setServerUpdatedAt(saved.updatedAt);
          setIsDirty(false);
        }
        if (!currentUpdatedAt) {
          return;
        }
        let result;
        try {
          result = await mutations.publish.mutateAsync({
            id,
            payload: { expectedUpdatedAt: currentUpdatedAt, note },
          });
        } catch (pubErr) {
          if (classifyApiError(pubErr).isConflict) {
            const saved = await updateDraftWithConflictRetry(draftRef.current);
            result = await mutations.publish.mutateAsync({
              id,
              payload: { expectedUpdatedAt: saved.updatedAt, note },
            });
          } else {
            throw pubErr;
          }
        }
        draftRef.current = result.document.draft;
        serverUpdatedAtRef.current = result.document.updatedAt;
        isDirtyRef.current = false;
        setDraft(result.document.draft);
        setServerUpdatedAt(result.document.updatedAt);
        setIsDirty(false);
        if (!options?.silent) {
          if (!result.revalidated) {
            Alert.alert(
              'Published (Cache Notice)',
              `Revision #${result.revision} is saved as published, though the website cache webhook did not respond immediately.`,
            );
          } else {
            Alert.alert('Published Live', `Revision #${result.revision} is now live on the website.`);
          }
        }
      } catch (error) {
        if (!options?.silent) {
          handleError(error);
        }
      }
    },
    [isNew, updateDraftWithConflictRetry, mutations.publish, id, handleError],
  );

  const updateField = useCallback(
    (updater: (prev: ContentCollectionMap[C]) => ContentCollectionMap[C]) => {
      const prev = draftRef.current;
      const next = updater(prev);
      const prevSig = extractMediaSignature(prev);
      const nextSig = extractMediaSignature(next);
      draftRef.current = next;
      isDirtyRef.current = true;
      setDraft(next);
      setIsDirty(true);

      if (!isNew && prevSig !== nextSig) {
        if (autoSyncTimerRef.current) {
          clearTimeout(autoSyncTimerRef.current);
        }
        autoSyncTimerRef.current = setTimeout(() => {
          autoSyncTimerRef.current = null;
          const readiness = checkContentPublishReadiness(collection, draftRef.current);
          if (readiness.ready) {
            void publish('Updated studio media asset', { silent: true });
          } else {
            void saveDraft();
          }
        }, 180);
      }
    },
    [isNew, collection, publish, saveDraft],
  );

  const previewPath = useCallback(
    async (targetPath: string) => {
      try {
        if (isDirtyRef.current && !isNew) {
          const saved = await updateDraftWithConflictRetry(draftRef.current);
          draftRef.current = saved.draft;
          serverUpdatedAtRef.current = saved.updatedAt;
          isDirtyRef.current = false;
          setDraft(saved.draft);
          setServerUpdatedAt(saved.updatedAt);
          setIsDirty(false);
        }
        await openSignedDraftPreview(api, targetPath);
      } catch (error) {
        handleError(error);
      }
    },
    [isNew, updateDraftWithConflictRetry, api, handleError],
  );

  const unpublish = useCallback(async () => {
    if (isNew) return;
    try {
      const updated = await mutations.unpublish.mutateAsync(id);
      serverUpdatedAtRef.current = updated.updatedAt;
      setServerUpdatedAt(updated.updatedAt);
    } catch (error) {
      handleError(error);
    }
  }, [isNew, mutations.unpublish, id, handleError]);

  const archive = useCallback(async () => {
    if (isNew) return;
    try {
      const updated = await mutations.archive.mutateAsync(id);
      serverUpdatedAtRef.current = updated.updatedAt;
      setServerUpdatedAt(updated.updatedAt);
    } catch (error) {
      handleError(error);
    }
  }, [isNew, mutations.archive, id, handleError]);

  const restore = useCallback(async () => {
    if (isNew) return;
    try {
      const updated = await mutations.restore.mutateAsync(id);
      serverUpdatedAtRef.current = updated.updatedAt;
      setServerUpdatedAt(updated.updatedAt);
    } catch (error) {
      handleError(error);
    }
  }, [isNew, mutations.restore, id, handleError]);

  const remove = useCallback(async () => {
    if (isNew) return;
    try {
      await mutations.remove.mutateAsync(id);
      isDirtyRef.current = false;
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
        draftRef.current = updated.draft;
        serverUpdatedAtRef.current = updated.updatedAt;
        isDirtyRef.current = false;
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

  const draftRef = useRef<SingletonMap[K]>(draft);
  const serverUpdatedAtRef = useRef<string | null>(null);
  const isDirtyRef = useRef<boolean>(false);
  const autoSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (docQuery.data && docQuery.data.updatedAt !== serverUpdatedAtRef.current) {
      serverUpdatedAtRef.current = docQuery.data.updatedAt;
      setServerUpdatedAt(docQuery.data.updatedAt);
      if (!isDirtyRef.current) {
        draftRef.current = docQuery.data.draft;
        setDraft(docQuery.data.draft);
      }
      setLastError(null);
    }
  }, [docQuery.data]);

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
                isDirtyRef.current = false;
                serverUpdatedAtRef.current = null;
                setIsDirty(false);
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

  const updateDraftWithConflictRetry = useCallback(
    async (nextDraft: SingletonMap[K]) => {
      let expectedUpdatedAt = serverUpdatedAtRef.current;
      if (!expectedUpdatedAt) {
        const latest = await api.singleton(key).get();
        expectedUpdatedAt = latest.updatedAt;
        serverUpdatedAtRef.current = expectedUpdatedAt;
      }
      try {
        return await mutations.updateDraft.mutateAsync({
          draft: nextDraft,
          expectedUpdatedAt,
        });
      } catch (error) {
        if (classifyApiError(error).isConflict) {
          const latest = await api.singleton(key).get();
          serverUpdatedAtRef.current = latest.updatedAt;
          return await mutations.updateDraft.mutateAsync({
            draft: nextDraft,
            expectedUpdatedAt: latest.updatedAt,
          });
        }
        throw error;
      }
    },
    [api, key, mutations.updateDraft],
  );

  const saveDraft = useCallback(async () => {
    if (autoSyncTimerRef.current) {
      clearTimeout(autoSyncTimerRef.current);
      autoSyncTimerRef.current = null;
    }
    setLastError(null);
    try {
      const updated = await updateDraftWithConflictRetry(draftRef.current);
      draftRef.current = updated.draft;
      serverUpdatedAtRef.current = updated.updatedAt;
      isDirtyRef.current = false;
      setDraft(updated.draft);
      setServerUpdatedAt(updated.updatedAt);
      setIsDirty(false);
      return updated;
    } catch (error) {
      handleError(error);
      return null;
    }
  }, [updateDraftWithConflictRetry, handleError]);

  const publish = useCallback(
    async (note: string | null, options?: { silent?: boolean }) => {
      if (autoSyncTimerRef.current) {
        clearTimeout(autoSyncTimerRef.current);
        autoSyncTimerRef.current = null;
      }
      setLastError(null);
      try {
        let currentUpdatedAt = serverUpdatedAtRef.current;
        if (isDirtyRef.current || !currentUpdatedAt) {
          const saved = await updateDraftWithConflictRetry(draftRef.current);
          currentUpdatedAt = saved.updatedAt;
          draftRef.current = saved.draft;
          serverUpdatedAtRef.current = saved.updatedAt;
          isDirtyRef.current = false;
          setDraft(saved.draft);
          setServerUpdatedAt(saved.updatedAt);
          setIsDirty(false);
        }
        if (!currentUpdatedAt) return;
        let result;
        try {
          result = await mutations.publish.mutateAsync({
            expectedUpdatedAt: currentUpdatedAt,
            note,
          });
        } catch (pubErr) {
          if (classifyApiError(pubErr).isConflict) {
            const saved = await updateDraftWithConflictRetry(draftRef.current);
            result = await mutations.publish.mutateAsync({
              expectedUpdatedAt: saved.updatedAt,
              note,
            });
          } else {
            throw pubErr;
          }
        }
        draftRef.current = result.document.draft;
        serverUpdatedAtRef.current = result.document.updatedAt;
        isDirtyRef.current = false;
        setDraft(result.document.draft);
        setServerUpdatedAt(result.document.updatedAt);
        setIsDirty(false);
        if (!options?.silent) {
          Alert.alert(
            result.revalidated ? 'Published Live' : 'Published (Cache Notice)',
            `Revision #${result.revision} saved.`,
          );
        }
      } catch (error) {
        if (!options?.silent) {
          handleError(error);
        }
      }
    },
    [updateDraftWithConflictRetry, mutations.publish, handleError],
  );

  const updateField = useCallback(
    (updater: (prev: SingletonMap[K]) => SingletonMap[K]) => {
      const prev = draftRef.current;
      const next = updater(prev);
      const prevSig = extractMediaSignature(prev);
      const nextSig = extractMediaSignature(next);
      draftRef.current = next;
      isDirtyRef.current = true;
      setDraft(next);
      setIsDirty(true);

      if (prevSig !== nextSig) {
        if (autoSyncTimerRef.current) {
          clearTimeout(autoSyncTimerRef.current);
        }
        autoSyncTimerRef.current = setTimeout(() => {
          autoSyncTimerRef.current = null;
          const readiness = checkSingletonPublishReadiness(key, draftRef.current);
          if (readiness.ready) {
            void publish('Updated studio media asset', { silent: true });
          } else {
            void saveDraft();
          }
        }, 180);
      }
    },
    [key, publish, saveDraft],
  );

  const previewPath = useCallback(
    async (targetPath: string) => {
      try {
        if (isDirtyRef.current) {
          const saved = await updateDraftWithConflictRetry(draftRef.current);
          draftRef.current = saved.draft;
          serverUpdatedAtRef.current = saved.updatedAt;
          isDirtyRef.current = false;
          setDraft(saved.draft);
          setServerUpdatedAt(saved.updatedAt);
          setIsDirty(false);
        }
        await openSignedDraftPreview(api, targetPath);
      } catch (error) {
        handleError(error);
      }
    },
    [updateDraftWithConflictRetry, api, handleError],
  );

  const revertToRevision = useCallback(
    async (revision: number) => {
      try {
        const updated = await mutations.revert.mutateAsync({ revision });
        draftRef.current = updated.draft;
        serverUpdatedAtRef.current = updated.updatedAt;
        isDirtyRef.current = false;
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
