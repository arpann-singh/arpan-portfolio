import type {
  AcceptedImageMimeType,
  AdminRecord,
  AdminRole,
  MediaProviderCapabilities,
  StoredMediaObject,
} from '@studio/shared-types';

/**
 * Hexagonal backend service ports established in Phase 1 and implemented in Phase 4.
 *
 * Keeping external integrations behind narrow ports guarantees:
 * 1. ImgBB can be replaced by Firebase Storage / Cloudflare R2 without changing CMS routes
 *    or client code (Section 4 architectural directive).
 * 2. Clerk JWT verification and Firestore admin-allowlist checks are unit-testable in
 *    isolation with deterministic fakes.
 */

export interface VerifiedIdentity {
  userId: string;
  email: string | null;
  sessionId?: string | null;
  provider: 'firebase' | 'clerk';
  authorizedParty?: string | null;
  /** Backwards compatibility field for Clerk integrations */
  clerkUserId?: string;
}

export type VerifiedClerkIdentity = VerifiedIdentity & {
  clerkUserId: string;
  sessionId: string;
};

export interface TokenVerifierPort {
  verifyBearerToken(token: string): Promise<VerifiedIdentity>;
}

export type ClerkTokenVerifierPort = TokenVerifierPort;

export interface AdminAuthorizerPort {
  /**
   * Resolves the caller's server-controlled `admins/{userId}` record and enforces
   * `active === true` and `role >= minimumRole` (`owner` > `editor`).
   * Arbitrary sign-ups without an active allowlist record are rejected.
   */
  requireAdmin(userId: string, minimumRole: AdminRole): Promise<AdminRecord>;
}

export interface MediaUploadInput {
  bytes: Uint8Array;
  mimeType: AcceptedImageMimeType;
  filename: string;
}

export interface MediaStoragePort {
  readonly capabilities: MediaProviderCapabilities;
  upload(input: MediaUploadInput): Promise<StoredMediaObject>;
  /**
   * Best-effort remote deletion. Returns `false` when the active provider (e.g. ImgBB)
   * offers no authenticated programmatic delete API.
   */
  deleteRemote(asset: {
    providerAssetId: string;
    providerDeleteUrl: string | null;
  }): Promise<boolean>;
}

export interface WebsiteCacheRevalidatorPort {
  revalidateTags(tags: readonly string[]): Promise<{ revalidated: boolean }>;
}
