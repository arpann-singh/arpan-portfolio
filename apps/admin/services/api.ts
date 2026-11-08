import {
  createAdminApiClient,
  type AdminApiClient,
  type AdminListQuery,
  type ContactListQuery,
  type ContentCollection,
  type MediaListQuery,
  type SingletonKey,
} from './contracts';

export function buildAdminApiClient(
  baseUrl: string,
  getToken: () => Promise<string | null>,
): AdminApiClient {
  return createAdminApiClient({
    baseUrl,
    getToken,
  });
}

/** Canonical TanStack Query key hierarchy for deterministic cache invalidation. */
export const adminQueryKeys = {
  all: ['admin'] as const,
  session: () => ['admin', 'session'] as const,
  dashboard: () => ['admin', 'dashboard'] as const,
  collectionAll: (collection: ContentCollection) => ['admin', 'collection', collection] as const,
  collectionList: (collection: ContentCollection, query: AdminListQuery = {}) =>
    ['admin', 'collection', collection, 'list', query] as const,
  collectionDoc: (collection: ContentCollection, id: string) =>
    ['admin', 'collection', collection, 'doc', id] as const,
  collectionRevisions: (collection: ContentCollection, id: string) =>
    ['admin', 'collection', collection, 'revisions', id] as const,
  singleton: (key: SingletonKey) => ['admin', 'singleton', key] as const,
  singletonRevisions: (key: SingletonKey) => ['admin', 'singleton', key, 'revisions'] as const,
  mediaAll: () => ['admin', 'media'] as const,
  mediaCapabilities: () => ['admin', 'media', 'capabilities'] as const,
  mediaList: (query: MediaListQuery = {}) => ['admin', 'media', 'list', query] as const,
  contactsAll: () => ['admin', 'contacts'] as const,
  contactsList: (query: ContactListQuery = {}) => ['admin', 'contacts', 'list', query] as const,
};
