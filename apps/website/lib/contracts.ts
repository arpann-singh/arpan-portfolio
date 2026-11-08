/**
 * Shared contract re-exports for the public website.
 *
 * Framework dependencies (Next.js App Router, Tailwind CSS, Motion, GSAP, React Three Fiber)
 * and UI/page implementations are introduced in Phases 2 and 3.
 *
 * Architectural invariant: the website reads published content exclusively through
 * `@studio/api-client` (`createPublicApiClient`) and remains operational with built-in
 * token/content defaults even when the CMS has not yet published overrides.
 */
export {
  CACHE_TAGS,
  PREVIEW_TOKEN_HEADER,
  PortfolioApiError,
  REVALIDATION_SIGNATURE_HEADER,
  createPublicApiClient,
  type PublicApiClient,
} from '@studio/api-client';
export {
  DEFAULT_DESIGN_TOKENS,
  resolveMotionConfig,
  toCssCustomProperties,
} from '@studio/design-tokens';
export { parseEnv, websitePublicEnvSchema, websiteServerEnvSchema } from '@studio/shared-config';
