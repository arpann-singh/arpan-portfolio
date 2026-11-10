/**
 * Shared contract re-exports for the Android CMS application.
 *
 * Architectural invariants:
 * - Zero web/DOM React components are imported here (`tsconfig.json` excludes DOM libs).
 * - All privileged mutations flow through `createAdminApiClient` authenticated with a
 *   Clerk session bearer token verified server-side in Cloud Functions.
 */
export {
  COLLECTION_ROUTE_SEGMENTS,
  E2EE_PROTOCOL_VERSION,
  SINGLETON_ROUTE_SEGMENTS,
  PortfolioApiError,
  createAdminApiClient,
  decryptE2EEPayload,
  deriveChannelKey,
  encryptE2EEPayload,
  isE2EEEnvelope,
  type AdminApiClient,
  type E2EEEnvelope,
} from '@studio/api-client';
export {
  ADMIN_NATIVE_TYPE_SCALE,
  DEFAULT_DESIGN_TOKENS,
  RADIUS_SCALES,
  SPACE_PX,
  STUDIO_DARK_COLORS,
  STUDIO_LIGHT_COLORS,
  THEME_CHROME,
  THEME_PRESETS,
  auditDesignTokensContrast,
  getContrastRatio,
  parseHexColor,
  type ThemeChromeTokens,
} from '@studio/design-tokens';
export {
  EnvValidationError,
  adminPublicEnvSchema,
  parseEnv,
  type AdminPublicEnv,
} from '@studio/shared-config';
export * from '@studio/shared-types';
export {
  createDefaultSingletonDraft,
  createEmptyContentDraft,
  draftContentSchemas,
  draftSingletonSchemas,
  mediaUpdateRequestSchema,
  mediaUploadMetaSchema,
  publishContentSchemas,
  publishSingletonSchemas,
} from '@studio/validation';
