import type { ActorId, DocumentId, IsoDateTime } from './common.js';

/**
 * Media is stored with an external provider (ImgBB initially) behind a provider-agnostic
 * interface. Content documents embed {@link ImageRef}s — a denormalised copy of the fields
 * needed to render — so public reads never need a join against the `media` collection.
 */

export const MEDIA_PROVIDERS = ['imgbb', 'firebase-storage', 'custom'] as const;
export type MediaProvider = (typeof MEDIA_PROVIDERS)[number];

export const MEDIA_CATEGORIES = [
  'project',
  'graphic-design',
  'photography',
  'blog',
  'profile',
  'site',
  'other',
] as const;
export type MediaCategory = (typeof MEDIA_CATEGORIES)[number];

export const ACCEPTED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;
export type AcceptedImageMimeType = (typeof ACCEPTED_IMAGE_MIME_TYPES)[number];

/** Upload ceiling after client-side compression (ImgBB itself allows 32 MB). */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

/** Longest edge the admin app resizes to before uploading. */
export const UPLOAD_MAX_DIMENSION_PX = 3200;

/** Render-ready reference embedded in content documents. */
export interface ImageRef {
  mediaId: DocumentId;
  url: string;
  thumbUrl: string | null;
  width: number;
  height: number;
  alt: string;
  /** Optional tiny base64 placeholder for blur-up loading. */
  blurDataUrl: string | null;
}

export interface MediaUsageRef {
  collection: string;
  documentId: DocumentId;
}

/** `media/{mediaId}` — public-safe fields, returned by admin APIs. */
export interface MediaAsset {
  id: DocumentId;
  provider: MediaProvider;
  /** Provider-side identifier (e.g. ImgBB `data.id` or GCS object path). */
  providerAssetId: string;
  url: string;
  displayUrl: string;
  thumbUrl: string | null;
  mediumUrl: string | null;
  width: number;
  height: number;
  sizeBytes: number;
  mimeType: AcceptedImageMimeType;
  originalFilename: string;
  alt: string;
  caption: string | null;
  tags: string[];
  category: MediaCategory;
  /** Documents currently referencing this asset; maintained by the backend. */
  usage: MediaUsageRef[];
  /** Set when the asset was replaced; points to the newer asset. */
  replacedBy: DocumentId | null;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
  uploadedBy: ActorId;
}

/**
 * Server-only extension stored in Firestore but NEVER serialised to any client.
 *
 * ImgBB's API returns a `delete_url` that points to a web page, not a deletion endpoint;
 * there is no supported programmatic delete. "Deleting" an asset therefore removes it
 * from the library and its usages, while the provider copy may persist. The CMS must
 * communicate this honestly via {@link MediaProviderCapabilities.supportsRemoteDelete}.
 */
export interface MediaAssetRecord extends MediaAsset {
  providerDeleteUrl: string | null;
}

/** Capabilities advertised by the active backend media adapter so the CMS UI stays honest. */
export interface MediaProviderCapabilities {
  provider: MediaProvider;
  maxUploadBytes: number;
  /** False for ImgBB (API provides no authenticated programmatic delete endpoint). */
  supportsRemoteDelete: boolean;
}

/** Normalised output returned by any server-side media storage adapter (ImgBB, Firebase Storage, etc.). */
export interface StoredMediaObject {
  provider: MediaProvider;
  providerAssetId: string;
  url: string;
  displayUrl: string;
  thumbUrl: string | null;
  mediumUrl: string | null;
  width: number;
  height: number;
  sizeBytes: number;
  mimeType: AcceptedImageMimeType;
  providerDeleteUrl: string | null;
}
