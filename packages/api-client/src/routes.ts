import type { ContentCollection, SingletonKey } from '@studio/shared-types';

/** Maps underscore Firestore collection names to clean kebab-case HTTP path segments. */
export const COLLECTION_ROUTE_SEGMENTS: Record<ContentCollection, string> = {
  projects: 'projects',
  project_categories: 'project-categories',
  skills: 'skills',
  experience: 'experience',
  education: 'education',
  graphic_design: 'graphic-design',
  photography: 'photography',
  photography_collections: 'photography-collections',
  blog_posts: 'blog-posts',
};

export const SINGLETON_ROUTE_SEGMENTS: Record<SingletonKey, string> = {
  profile: 'profile',
  website_settings: 'website-settings',
  design_tokens: 'design-tokens',
  navigation: 'navigation',
};

/**
 * Canonical cache tags shared between Next.js `fetch(..., { next: { tags } })` and
 * the Cloud Functions publishing flow (`POST /api/revalidate`).
 */
export const CACHE_TAGS = {
  siteBundle: 'site:bundle',
  singleton: (key: SingletonKey) => `singleton:${key}`,
  collection: (collection: ContentCollection) => `collection:${collection}`,
  itemSlug: (collection: ContentCollection, slug: string) => `item:${collection}:${slug}`,
} as const;

export function cacheTagsForSingletonPublish(key: SingletonKey): string[] {
  return [CACHE_TAGS.siteBundle, CACHE_TAGS.singleton(key)];
}

export function cacheTagsForCollectionPublish(
  collection: ContentCollection,
  slug?: string | null,
): string[] {
  const tags = [CACHE_TAGS.collection(collection)];
  if (slug && slug.length > 0) {
    tags.push(CACHE_TAGS.itemSlug(collection, slug));
  }
  if (collection === 'projects') {
    // Featured projects can be referenced from homepage settings.
    tags.push(CACHE_TAGS.siteBundle);
  }
  return tags;
}

/** Header carrying an HMAC-signed draft preview token from Next.js Draft Mode to `/public/*`. */
export const PREVIEW_TOKEN_HEADER = 'x-studio-preview-token';

/** Header carrying the HMAC-SHA256 signature on `POST /api/revalidate`. */
export const REVALIDATION_SIGNATURE_HEADER = 'x-studio-signature';
