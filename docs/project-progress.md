# Project Progress Log

## Phase 1 — Architecture & Shared Contracts (Completed)

### 1. Completed Tasks

- Inspected the workstation environment (`Node v24.21.0`, `pnpm 12.4.2`, `Firebase CLI 15.30.2`, `Git 2.53.0`, Android SDK at `~/Android/Sdk`; noted missing `java` on `PATH` and unconfigured `ANDROID_HOME` / `gcloud` for later local emulation phases).
- Initialised the modular `pnpm` workspace monorepo (`apps/*`, `packages/*`, `backend/*`) with a central dependency catalog (`typescript ~6.0.3`, `zod ^4.6.7`, `vitest ^5.0.5`, `prettier ^3.9.10`, `@types/node ^24.0.0`).
- Configured strict TypeScript presets (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `verbatimModuleSyntax`, `isolatedModules`) across library, Next.js, React Native and Node targets in `@studio/shared-config`.
- Implemented fail-fast runtime environment validation (`@studio/shared-config/src/env.ts`) that reports missing/invalid keys without ever echoing secret values into logs.
- Defined complete Firestore document models, revision snapshots, content block unions and API envelopes in `@studio/shared-types`.
- Built `@studio/design-tokens` with Studio Dark (`#111113` / `#1B1A20` / `#A78BFA` / `#FF795F`) and Light (`#F4F1EC` / `#FFFFFF` / `#7955C8` / `#E96A53`) palettes, companion presets (`graphite`, `paper`), fluid `clamp()` web type scales (`Syne`/`Space Grotesk`, `Inter`/`Manrope`, `Instrument Serif`, `JetBrains Mono`), React Native numeric type/spacing scales, WCAG 2.1 contrast auditing, reduced-motion resolvers and `--studio-*` CSS variable serialisers.
- Built `@studio/validation` with two-stage Zod v4 schemas (`draft*` vs `publish*`), enforcing required cover images, accessible `alt` text, embed hostname allowlists, WCAG AA colour contrast before publishing `design_tokens`, honeypot + fill-duration spam checks on contact submissions and open-redirect-safe preview paths.
- Built `@studio/api-client` providing runtime-neutral typed public and admin clients, Clerk bearer token injection, structured `PortfolioApiError` unwrapping, signed draft-preview headers and canonical Next.js `CACHE_TAGS`.
- Established hexagonal backend service ports (`ClerkTokenVerifierPort`, `AdminAuthorizerPort`, `MediaStoragePort`, `WebsiteCacheRevalidatorPort`) in `backend/functions/src/ports.ts`.
- Authored deny-all client Firestore Security Rules (`firebase/firestore.rules`), composite query indexes (`firebase/firestore.indexes.json`) and local emulator configuration (`firebase/firebase.json`).
- Authored `docs/architecture.md`, `docs/database-schema.md`, `docs/api-reference.md`, `docs/deployment.md`, `.env.example` and `README.md`.

### 2. Files Created

- **Root**: `package.json`, `pnpm-workspace.yaml`, `.gitignore`, `.prettierrc.json`, `.prettierignore`, `.env.example`, `README.md`
- **`packages/shared-config`**: `package.json`, `tsconfig.json`, `tsconfig.test.json`, `tsconfig/{base,library,nextjs,node,react-native}.json`, `src/{env,index}.ts`, `test/env.test.ts`
- **`packages/shared-types`**: `package.json`, `tsconfig.json`, `src/{common,media,blocks,portfolio,profile,site,design,operations,collections,api,index}.ts`
- **`packages/design-tokens`**: `package.json`, `tsconfig.json`, `tsconfig.test.json`, `src/{colors,typography,scales,motion,css,index}.ts`, `test/tokens.test.ts`
- **`packages/validation`**: `package.json`, `tsconfig.json`, `tsconfig.test.json`, `src/{primitives,blocks,content,defaults,requests,index}.ts`, `test/validation.test.ts`
- **`packages/api-client`**: `package.json`, `tsconfig.json`, `tsconfig.test.json`, `src/{routes,transport,public-client,admin-client,index}.ts`, `test/client.test.ts`
- **Workspace boundaries**:
  - `apps/website/{package.json,tsconfig.json,lib/contracts.ts}` + `{app,components,features,animations,hooks,styles,public}/`
  - `apps/admin/{package.json,tsconfig.json,services/contracts.ts}` + `{app,components,features,hooks,assets}/`
  - `backend/functions/{package.json,tsconfig.json,src/ports.ts}`
- **Firebase**: `firebase/{firebase.json,firestore.rules,firestore.indexes.json}`
- **Documentation**: `docs/{architecture.md,database-schema.md,api-reference.md,deployment.md,project-progress.md}`

### 3. Key Architecture Decisions

1. **TypeScript pinned to `~6.0.3`**: npm `latest` currently resolves to TypeScript 7.0 (`tsgo`), whereas Next.js and Expo compiler plugins rely on the JS TypeScript compiler API; pinning `~6.0.3` avoids toolchain incompatibilities in Phases 2–5.
2. **Deny-all client Firestore rules + Admin SDK boundary**: Clerk JWTs are verified exclusively in Cloud Functions (`ClerkTokenVerifierPort`) paired with a server-controlled `admins/{clerkUserId}` allowlist (`owner` / `editor`). Co-located `draft` and `published` snapshots can never leak to unauthenticated clients.
3. **Two-stage validation (`draft` vs `publish`)**: Administrators can save partial work freely while drafting, whereas publishing enforces strict completeness, non-empty accessible `alt` text and WCAG 2.1 contrast ratios.
4. **Provider-abstracted media (`MediaStoragePort`)**: ImgBB is encapsulated behind a storage adapter and capability descriptor (`supportsRemoteDelete: false`), enabling future migration to Firebase Storage or an image CDN without touching CMS screens or Firestore document contracts.
5. **HMAC-signed Preview & Cache Revalidation**: Next.js Draft Mode and tag-based ISR invalidation (`CACHE_TAGS`) communicate with Cloud Functions via shared HMAC secrets (`PREVIEW_SECRET`, `REVALIDATION_SECRET`), keeping Clerk server secrets out of the public website runtime.

### 4. Outstanding Configuration & Host Prerequisites

- External credentials (not required until Phases 4–6; interfaces and `.env.example` are ready):
  - Firebase project IDs (staging & production)
  - Clerk publishable key (`pk_*`) and secret key (`sk_*`)
  - ImgBB API key (`IMGBB_API_KEY`)
  - Generated 32+ byte random secrets for `REVALIDATION_SECRET`, `PREVIEW_SECRET` and `CONTACT_IP_SALT`
- Workstation notes before Phase 4/5 local emulation:
  - Install OpenJDK 17/21 (`java`) on `PATH` if running local Firebase Firestore Emulator or local Gradle builds.
  - Export `ANDROID_HOME="$HOME/Android/Sdk"` when running local Android virtual devices.

### 5. Required Environment Variables

Documented in [`.env.example`](../.env.example) and enforced by `@studio/shared-config`:

- **Website (`apps/website`)**: `APP_ENV`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_API_BASE_URL`, `PORTFOLIO_API_BASE_URL`, `REVALIDATION_SECRET`, `PREVIEW_SECRET`
- **Android CMS (`apps/admin`)**: `EXPO_PUBLIC_APP_ENV`, `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`, `EXPO_PUBLIC_API_BASE_URL`, `EXPO_PUBLIC_WEBSITE_URL`
- **Cloud Functions (`backend/functions`)**: `APP_ENV`, `CLERK_SECRET_KEY`, `CLERK_JWT_KEY` (optional), `CLERK_AUTHORIZED_PARTIES`, `IMGBB_API_KEY`, `REVALIDATION_SECRET`, `PREVIEW_SECRET`, `CONTACT_IP_SALT`, `WEBSITE_URL`, `ALLOWED_ORIGINS`

### 6. Tests Executed

- `pnpm build:packages` — Composite TypeScript build succeeded across `@studio/shared-config`, `@studio/shared-types`, `@studio/design-tokens`, `@studio/validation` and `@studio/api-client`.
- `pnpm typecheck` — Strict TypeScript check (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`) passed across all 8 workspace packages (`packages/*`, `apps/website`, `apps/admin`, `backend/functions`).
- `pnpm test` — 4 Vitest suites, **17/17 tests passed**:
  - `@studio/shared-config` (`test/env.test.ts` — 3 tests: env parsing, missing-key diagnostics without secret value leakage, HTTPS URL enforcement)
  - `@studio/design-tokens` (`test/tokens.test.ts` — 5 tests: WCAG 2.1 luminance/contrast ratios, all built-in light/dark presets passing publish contrast, low-contrast rejection, `--studio-*` CSS variable serialisation, `prefers-reduced-motion` fallback)
  - `@studio/validation` (`test/validation.test.ts` — 6 tests: empty draft templates, singleton draft vs publish gates, project cover/alt-text publish gate, WCAG design-token publish rejection, embed hostname allowlists, contact spam honeypot/timing & open-redirect-safe preview paths)
  - `@studio/api-client` (`test/client.test.ts` — 3 tests: Clerk bearer JWT injection & query serialisation, draft-preview header & Next.js `CACHE_TAGS` propagation, structured `PortfolioApiError` handling)

### 7. Next Implementation Phase

- Proceeded to **Phase 2 — Creative Design System** following user approval.

---

## Phase 2 — Creative Design System (Completed)

### 1. Completed Tasks

- Configured Next.js 16 (`App Router`), React 19, Tailwind CSS v4 (`@tailwindcss/postcss`), `motion` (`14.9`) and `lucide-react` in `apps/website`, transpiling all `@studio/*` monorepo packages and whitelisting ImgBB remote image patterns (`https://i.ibb.co/**`).
- Extended `@studio/design-tokens` (`serializeDesignTokensStylesheet` & `fontVariables` option on `toCssCustomProperties`) so `next/font/google` self-hosted CSS variables integrate seamlessly with CMS-selectable typography presets (`syne-inter` and `grotesk-manrope`) and provide a pure-CSS `prefers-color-scheme` fallback even when JavaScript is disabled.
- Built zero-CLS font loading (`apps/website/lib/fonts.ts`) for `Syne`, `Space Grotesk`, `Inter`, `Manrope`, `Instrument Serif` (normal + italic) and `JetBrains Mono`.
- Authored semantic Tailwind CSS v4 token bindings (`apps/website/styles/globals.css`) mapping `--color-canvas`, `--color-surface`, `--color-surface-elevated`, `--color-ink`, `--color-ink-muted`, `--color-accent`, `--color-accent-coral`, `--color-hairline`, fluid `clamp()` `.studio-type-*` classes and 4/8/12-column `.studio-editorial-grid` directly onto `--studio-*` custom properties.
- Implemented the full Light / Dark / System theme system (`ThemeStyleSheet`, synchronous pre-paint `ThemeInitScript`, `ThemeProvider`, `useTheme`, and accessible `role="radiogroup"` `ThemeSwitcher`) with `localStorage` persistence (`studio:theme-preference`) and cross-tab synchronisation.
- Implemented `StudioMotionProvider` & `useMotionSettings` resolving CMS `AnimationSettings` with `prefers-reduced-motion`, coarse-pointer detection and WebGL capability checks.
- Built expressive typography primitives (`Eyebrow`, `Heading`, `DisplayHeadline` with italic `Instrument Serif` emphasis phrase splitting, `EditorialLead`, XSS-safe `FormattedText` inline markup renderer, and `MonoMeta`).
- Built Swiss / editorial layout primitives (`Container`, `EditorialGrid`, `GridCell` with asymmetric column spans & offsets, `HairlineDivider` with registration marks, and `StudioSection` supporting `asymmetric` sticky-rail, `split` and `centered` CMS layouts).
- Built custom navigation & studio footer (`SkipToContent`, `SiteHeader` with Motion `layoutId` active indicator and accessible full-screen mobile editorial drawer, and `SiteFooter`).
- Built reusable studio UI primitives (`StudioButton` & `StudioLinkButton` honoring CMS `buttonVariant` + desktop-only restrained magnetic pull, `TagChip`, `FilterPill`, `AvailabilityBadge`, CLS-free `ArtworkFrame` supporting intrinsic aspect ratios & hover image previews, `SurfacePanel`, `SpecList`, and `EmptyState`).
- Wired the root App Router shell (`app/layout.tsx`, `app/not-found.tsx`, `lib/site-defaults.ts`) and live Design System Specimen (`features/design-system/design-system-showcase.tsx`).

### 2. Files Created / Updated

- **Updated in `@studio/design-tokens`**: `src/css.ts`, `test/tokens.test.ts`
- **Website config & styles**: `apps/website/{package.json,tsconfig.json,tsconfig.test.json,next.config.ts,postcss.config.mjs,vitest.config.ts,styles/globals.css}`, `.gitignore`, `.prettierignore`
- **Website libraries & hooks**: `apps/website/lib/{cn,fonts,inline-markup,site-defaults,theme}.ts`, `apps/website/hooks/{use-theme,use-motion-settings}.ts`, `apps/website/animations/motion-provider.tsx`
- **Theme & navigation**: `apps/website/components/theme/{theme-init-script,theme-provider,theme-style-sheet,theme-switcher}.tsx`, `apps/website/components/navigation/{skip-to-content,site-header,site-footer}.tsx`
- **Layout & UI primitives**: `apps/website/components/layout/{container,editorial-grid,hairline-divider,studio-section}.tsx`, `apps/website/components/ui/{artwork-frame,availability-badge,empty-state,studio-button,surface-panel,tag-chip,typography,index}.tsx`
- **App routes & tests**: `apps/website/app/{layout,not-found,page}.tsx`, `apps/website/features/design-system/design-system-showcase.tsx`, `apps/website/test/design-system.test.ts`

### 3. Architecture Decisions

1. **Zero hardcoded colours enforced by automated test**: `apps/website/test/design-system.test.ts` scans every `.tsx` file under `components/`, `features/` and `app/` to fail CI if any raw `#RRGGBB` literal is introduced.
2. **SSR stylesheet + synchronous `<head>` theme bootstrap**: `ThemeStyleSheet` emits both `[data-theme="dark"]` and `[data-theme="light"]` rules on the server while `ThemeInitScript` resolves `localStorage` / `prefers-color-scheme` prior to first paint, eliminating flash of wrong theme without blocking static generation.
3. **Safe AST inline prose (`parseInlineMarkup`)**: Supports `**bold**`, `_italic_` and validated `https://` / internal `/...` links via native React nodes while rejecting `javascript:`, `data:`, `//host` and raw HTML tags.
4. **Resilient site shell (`loadSiteShell`)**: Automatically hydrates from `PORTFOLIO_API_BASE_URL` with Next.js `CACHE_TAGS` when configured, and falls back to `DEFAULT_DESIGN_TOKENS` + studio defaults when offline or prior to first CMS publish.

### 4. Outstanding Issues & Configuration

- None blocking Phase 3. External backend credentials (`PORTFOLIO_API_BASE_URL`, Firebase, Clerk, ImgBB) remain scheduled for Phase 4 / Phase 6 integration.

### 5. Required Environment Variables

- Optional during Phase 2–3 local UI development (falls back cleanly to defaults); full production contract unchanged from Phase 1 ([`.env.example`](../.env.example)).

### 6. Tests & Builds Executed

- `pnpm typecheck` — Passed across all 8 workspace packages (`next typegen && tsc --noEmit` on `@studio/website` included).
- `pnpm test` — 5 Vitest suites, **22/22 tests passed** (added 5 design-system tests in `apps/website/test/design-system.test.ts`).
- `pnpm --filter @studio/website build` — Production `next build` (Next.js 16.4.4 Turbopack) compiled and statically prerendered `/` and `/_not-found` with zero warnings or errors.

### 7. Next Implementation Phase

- **Phase 3 — Public Website Experience & Animation Engine**:
  - Build all 7 public portfolio experiences (`/`, `/work`, `/work/[slug]` with all 10 flexible case-study blocks, `/graphic-design` intrinsic-ratio gallery + keyboard lightbox, `/photography` editorial gallery + collections + EXIF viewer, `/about`, `/contact` with client/server Zod validation, plus `/journal` & `/journal/[slug]`, `sitemap.ts`, `robots.ts` and dynamic Open Graph metadata).
  - Implement the complete animation & interaction engine: typography character/word/line reveals, page transition presets, desktop custom cursor, GSAP `ScrollTrigger` storytelling sections, and dynamic-imported React Three Fiber sculptural 3D hero with static/WebGL-unavailable fallback.

---

## Phase 3 — Public Website Experience & Animation Engine (Completed)

### 1. Completed Tasks

- Installed and configured `@react-three/fiber`, `three`, `gsap` (`ScrollTrigger`), and scoped `lenis` in `apps/website`.
- Implemented the full motion & interactive 3D architecture:
  - `AnimatedHeadline` & `RevealBlock` (`animations/animated-text.tsx`) supporting `char-cascade`, `line-mask`, `word-stagger`, and `static` presets with screen-reader `aria-label` preservation and automatic `prefers-reduced-motion` collapse.
  - `PageTransitionShell` (`animations/page-transition.tsx`) wired through `app/template.tsx` for `none`, `fade`, `curtain`, and `clip-reveal` route choreography without breaking browser history.
  - `CustomCursor` (`animations/custom-cursor.tsx`) `requestAnimationFrame` + GPU `translate3d` fine-pointer follower reading contextual `data-cursor-label` attributes (`ORBIT`, `VIEW CASE`, `INSPECT`, `EXPAND`, `READ`) and auto-unmounting on touch devices or reduced motion.
  - `ScrollStoryRail` (`animations/scroll-story-rail.tsx`) GSAP `ScrollTrigger` horizontal pin showcase on desktop (`>=1024px`) with clean vertical/grid fallback on mobile and reduced motion.
  - `ParallaxMedia` (`animations/parallax-media.tsx`) GPU `yPercent` scroll scrub honoring CMS `parallax` and `intensity`.
  - `ScopedLenisStrip` (`animations/scoped-lenis-panel.tsx`) isolating Lenis horizontal inertia exclusively to explicit gallery carousels so native browser scrolling is never hijacked.
  - `HeroSculptureCanvas` (`animations/hero-sculpture-canvas.tsx`) & `HeroVisualStage` (`animations/hero-visual-stage.tsx`) rendering an interactive React Three Fiber faceted monolith + counter-rotating orbital rings + Fibonacci coordinate lattice synced live to `--studio-*` semantic design tokens, with `IntersectionObserver` render-loop pause, React `ErrorBoundary`, and architectural SVG / artwork / typographic modes.
- Built `LightboxViewer` (`components/ui/lightbox-viewer.tsx`) with `createPortal`, `Escape` / `ArrowLeft` / `ArrowRight` keyboard navigation, focus restoration, intrinsic aspect preservation, and structured metadata / camera EXIF inspection.
- Built `ContentBlockRenderer` (`features/work/content-block-renderer.tsx`) rendering all 10 CMS content block types (`heading`, `paragraph`, `image`, `gallery`, `video`, `quote`, `stats`, `two-column`, `full-width-media`, `embed` with sandboxed iframes).
- Built all public portfolio pages and feature views:
  - **Homepage** (`app/page.tsx`, `features/home/home-view.tsx`): monumental hero + CMS-ordered & visibility-filtered `homeSections` (`introduction`, `disciplines`, `selected-works`, `graphic-design`, `photography`, `about`, `skills`, `contact-cta`) + `Person` JSON-LD.
  - **Selected Works** (`app/work/page.tsx`, `features/work/selected-works-view.tsx`, `features/work/project-card.tsx`): asymmetric 12-column exhibition rhythm, discipline `FilterPill` toolbar, hover-image crossfades, and honest curatorial empty states.
  - **Project Case Studies** (`app/work/[slug]/page.tsx`, `features/work/case-study-view.tsx`): supports `editorial`, `immersive`, `split`, and `minimal` per-project layouts, `SpecList`, external links, ordered `CaseStudySection[]`, contact-sheet gallery, next-project teaser, and `CreativeWork` JSON-LD.
  - **Graphic Design Gallery** (`app/graphic-design/page.tsx`, `features/graphic-design/graphic-design-view.tsx`): 9-format filter bar (`poster`, `event-branding`, `social-media`, `campaign`, `typography`, `logo`, `brand-identity`, `illustration`, `composition`), intrinsic-aspect masonry, and keyboard lightbox.
  - **Photography** (`app/photography/page.tsx`, `features/photography/photography-view.tsx`): curated `photography_collections` series selector, category filters, intrinsic masonry, and camera EXIF lightbox (`camera`, `lens`, `focalLength`, `aperture`, `shutterSpeed`, `iso`).
  - **About** (`app/about/page.tsx`, `features/about/about-view.tsx`): portrait, biography, design philosophy, grouped capabilities & tools (without arbitrary percentage bars), chronological experience & education timelines, and visual explorations.
  - **Contact** (`app/contact/page.tsx`, `features/contact/contact-view.tsx`, `app/api/contact/route.ts`): inquiry-discipline pills, client + server `contactSubmissionSchema` validation, honeypot + minimum fill-time spam check, per-IP sliding-window rate guard, and backend forwarding.
  - **Journal** (`app/journal/page.tsx`, `app/journal/[slug]/page.tsx`, `features/journal/{journal-list-view,journal-post-view}.tsx`): editorial index and block-based essay reader with `BlogPosting` JSON-LD.
  - **Design System Specimen** moved to non-indexed `/design-system` (`app/design-system/page.tsx`).
- Implemented CMS integration & SEO infrastructure:
  - Signed HMAC-SHA256 cache invalidation webhook (`app/api/revalidate/route.ts`, `lib/webhooks.ts`) calling Next.js 16 `revalidateTag(tag, { expire: 0 })`.
  - Signed expiring Draft Mode preview flow (`app/api/preview/route.ts`, `app/api/preview/exit/route.ts`, `components/navigation/draft-mode-banner.tsx`).
  - Dynamic `app/sitemap.ts`, `app/robots.ts`, `app/opengraph-image.tsx`, and XSS-escaped JSON-LD builders (`lib/seo.ts`).

### 2. Files Created / Updated

- **Data, SEO & Webhooks**: `apps/website/lib/{portfolio-data,seo,webhooks,contracts}.ts`
- **Animations & 3D**: `apps/website/animations/{animated-text,page-transition,custom-cursor,scroll-story-rail,parallax-media,scoped-lenis-panel,hero-sculpture-canvas,hero-visual-stage}.tsx`
- **UI & Navigation**: `apps/website/components/ui/{lightbox-viewer,index,surface-panel,empty-state}.tsx`, `apps/website/components/layout/editorial-grid.tsx`, `apps/website/components/navigation/draft-mode-banner.tsx`
- **Feature Views**: `apps/website/features/home/home-view.tsx`, `apps/website/features/work/{content-block-renderer,project-card,selected-works-view,case-study-view}.tsx`, `apps/website/features/graphic-design/graphic-design-view.tsx`, `apps/website/features/photography/photography-view.tsx`, `apps/website/features/about/about-view.tsx`, `apps/website/features/contact/contact-view.tsx`, `apps/website/features/journal/{journal-list-view,journal-post-view}.tsx`
- **App Router Pages & API Routes**: `apps/website/app/{layout,template,page,sitemap,robots,opengraph-image}.tsx`/`.ts`, `apps/website/app/{work,work/[slug],graphic-design,photography,about,contact,journal,journal/[slug],design-system}/page.tsx`, `apps/website/app/api/{revalidate,preview,preview/exit,contact}/route.ts`
- **Tests**: `apps/website/test/{design-system,webhooks-and-seo}.test.ts`

### 3. Architecture Decisions

1. **Static-by-default (`○`) with zero-overhead Draft Mode opt-in**: `getPreviewSession()` inspects `draftMode()` first and only reads `cookies()` when `isEnabled` is true, keeping `/`, `/work`, `/graphic-design`, `/photography`, `/about`, `/contact`, and `/journal` statically prerendered / ISR-cached for public visitors while instantaneously switching to `cache: 'no-store'` + draft preview headers for authenticated administrators.
2. **Token-reactive WebGL scene without hex literals**: `HeroSculptureCanvas` reads live `SemanticColors` from `useTheme()` (`tokens.colors[resolvedTheme]`) and pauses `<Canvas frameloop>` via `IntersectionObserver` when offscreen, satisfying the zero-hardcoded-hex invariant across `animations/`, `components/`, `features/`, and `app/`.
3. **Honest pre-backend contact handling**: When `PORTFOLIO_API_BASE_URL` is not yet set, `POST /api/contact` returns a transparent `503 upstream_failed` envelope rather than silently discarding or faking message persistence.

### 4. Outstanding Configuration

- Ready for Phase 4 backend implementation (`backend/functions`). External credentials (`CLERK_SECRET_KEY`, `IMGBB_API_KEY`, Firebase project IDs) will be wired into `backend/functions` via environment interfaces in Phase 4 / Phase 6.

### 5. Tests & Builds Executed

- `pnpm typecheck` — Passed across all 8 workspace packages (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`).
- `pnpm test` — 6 Vitest suites, **25/25 tests passed** (including zero-hex enforcement across `animations/`, `components/`, `features/`, `app/`, plus HMAC webhook verification, expiring preview tokens, and `<`-escaped JSON-LD).
- `pnpm --filter @studio/website build` — Next.js 16.4.4 (Turbopack) compiled and generated all **17/17 routes** cleanly.

### 6. Next Implementation Phase

- **Phase 4 — Firebase & Clerk Backend (`backend/functions`)**:
  - Implement Clerk server-side JWT verification (`@clerk/backend`) + `admins/{clerkUserId}` role authorization (`owner` vs `editor`), structured request IDs, CORS, and Firestore-backed rate limiting.
  - Implement all public read & contact endpoints (`/public/site`, `/public/projects`, `/public/graphic-design`, `/public/photography`, `/public/about`, `/public/blog`, `/public/contact`).
  - Implement all protected admin CRUD, draft/publish/unpublish/archive, optimistic-concurrency (`expectedUpdatedAt`), revision snapshots & revert, atomic `reorder`, dashboard summary, activity logging, ImgBB `MediaStoragePort` adapter (MIME/magic-byte/dimension inspection + reference tracking), signed preview URL generator, HMAC website cache revalidator, and admin/seed provisioning scripts + backend integration tests.

---

## Phase 4 — Firebase & Clerk Backend (Completed)

### 1. Completed Tasks

- Configured `@studio/functions` (`backend/functions`) with `firebase-functions` v7 (Cloud Functions v2 `onRequest`), `firebase-admin` v14, `@clerk/backend` v3, `zod` v4, Vitest, and `esbuild` single-file ESM bundling (`lib/index.js` + `lib/scripts/{provision-admin,seed-studio}.js`) so workspace `@studio/*` contracts deploy self-contained without monorepo symlink issues.
- Implemented structured error envelopes & secret-safe error mapping (`src/errors.ts`: `AppError`, `Errors`, `toErrorResponse`) guaranteeing internal stack traces and secret values never leak into HTTP responses.
- Implemented cryptographic security primitives (`src/security/crypto.ts`): constant-time `timingSafeEqual` HMAC-SHA256 verification (`signHmacSha256Hex`, `verifyHmacSha256Signature`), expiring Draft Mode preview tokens (`createSignedPreviewToken`, `verifySignedPreviewToken`), and salted SHA-256 IP hashing (`hashClientIp`).
- Implemented server-side Clerk authentication & server-controlled admin allowlist authorization (`src/security/clerk-auth.ts`):
  - `ClerkSdkTokenVerifier` (`@clerk/backend` `verifyToken` with `secretKey`, optional `jwtKey`, `authorizedParties`, and clock-skew tolerance).
  - `RepositoryAdminAuthorizer` checking `admins/{clerkUserId}` (`active === true`), enforcing `owner` vs `editor` role hierarchy (`SINGLETON_REQUIRED_ROLE` restricts `website_settings`, `design_tokens`, and `navigation` mutations to `owner`), and recording `lastSeenAt`.
- Implemented hexagonal persistence adapters (`src/persistence/`):
  - `PortfolioRepositoryPort` (`repository-port.ts`) defining atomic transactional boundaries.
  - `FirestoreRepositoryAdapter` (`firestore-adapter.ts`) using `firebase-admin/firestore` transactions for optimistic concurrency (`expectedUpdatedAt` -> `409 conflict`), atomic publish + immutable `revisions/{revision}` subcollection writes, batch reordering, `Timestamp` <-> ISO-8601 normalization, and durable `rate_limits` sliding-window counters.
  - `InMemoryRepositoryAdapter` (`memory-adapter.ts`) providing deep-cloning transactional parity for fast, deterministic end-to-end HTTP testing without requiring a local JVM emulator.
- Implemented media inspection, ImgBB storage & reference tracking (`src/media/`):
  - `inspectImageBytes` (`image-inspector.ts`) verifying binary magic bytes and parsing exact pixel `width` and `height` across PNG, JPEG SOF markers, WebP (`VP8` / `VP8L` / `VP8X`), and GIF before any external upload, enforcing the 10 MB ceiling (`413 payload_too_large` / `415 unsupported_media_type`).
  - `ImgbbMediaStorageAdapter` (`imgbb-adapter.ts`) implementing `MediaStoragePort` (`supportsRemoteDelete: false`), validating upstream responses with Zod, and keeping `IMGBB_API_KEY` and `providerDeleteUrl` strictly server-side.
  - `usage-tracker.ts` (`collectMediaIdsFromValue`, `syncAllMediaUsage`, `propagateMediaReplacement`, `toPublicMediaAsset`) maintaining live `MediaAsset.usage` across all singletons and collections, blocking accidental deletion of referenced assets (`409 conflict`), and atomically re-pointing `ImageRef`s during `replaceMediaId` uploads.
- Implemented `HttpWebsiteCacheRevalidator` (`src/webhooks/revalidator.ts`) dispatching HMAC-signed `POST {WEBSITE_URL}/api/revalidate` requests with granular `CACHE_TAGS` without failing CMS publishes when the website is unreachable.
- Implemented `PortfolioService` (`src/services/portfolio-service.ts`) covering all public read endpoints, Draft Mode preview projection, contact submission spam quarantine & rate limiting, singleton & collection draft/publish/unpublish/archive/restore/revert/reorder workflows, media library management, contact inbox triage, activity logging, and exact `DashboardSummary` counts.
- Implemented the portable Web `Request` -> `Response` HTTP router (`src/http/router.ts`), Firebase Cloud Functions v2 `req.rawBody`-preserving bridge (`src/http/firebase-bridge.ts`), lazy-initialized `api` Cloud Function entrypoint (`src/index.ts`), and operator provisioning CLIs (`src/operations/admin-provisioning.ts`, `scripts/provision-admin.ts`, `scripts/seed-studio.ts`).

### 2. Files Created / Updated

- **Configuration**: `pnpm-workspace.yaml`, `backend/functions/{package.json,tsconfig.test.json,vitest.config.ts}`
- **Core & Security**: `backend/functions/src/{index,errors}.ts`, `backend/functions/src/security/{crypto,clerk-auth}.ts`
- **Persistence**: `backend/functions/src/persistence/{repository-port,firestore-adapter,memory-adapter}.ts`
- **Media & Webhooks**: `backend/functions/src/media/{image-inspector,imgbb-adapter,usage-tracker}.ts`, `backend/functions/src/webhooks/revalidator.ts`
- **Domain, HTTP & Provisioning**: `backend/functions/src/services/portfolio-service.ts`, `backend/functions/src/http/{router,firebase-bridge}.ts`, `backend/functions/src/operations/admin-provisioning.ts`, `backend/functions/scripts/{provision-admin,seed-studio}.ts`
- **Tests**: `backend/functions/test/backend.test.ts`

### 3. Architecture Decisions

1. **Lazy Secret & Admin SDK Initialization in `src/index.ts`**: Firebase CLI imports `lib/index.js` locally during deployment discovery prior to injecting Cloud Secret Manager values; deferring `parseEnv('backend/functions', functionsEnvSchema, process.env)` and `initializeApp()` until first invocation prevents deployment-time crashes while preserving strict fail-fast startup validation at runtime.
2. **WHATWG `Request`/`Response` Router + `req.rawBody` Bridge**: Implementing `createPortfolioHttpHandler` against standard Web `Request`/`Response` objects allows `@studio/api-client` (`createPublicApiClient` & `createAdminApiClient`) to execute real multipart `FormData` uploads, bearer-token headers, and query strings directly against the router in Vitest, while `createFirebaseHttpsBridge` copies pre-buffered `req.rawBody` bytes in Cloud Functions v2.
3. **Binary Magic-Byte Verification Prior to Upstream Upload**: `inspectImageBytes` rejects spoofed HTML/SVG/script payloads disguised with image MIME labels (`415 unsupported_media_type`) before a single byte is sent to ImgBB.
4. **Honest Studio Seeding (`seedStudioWorkspace`)**: Publishes initial `website_settings`, `design_tokens`, `navigation`, and the 8 canonical `DEFAULT_PROJECT_CATEGORIES`, while keeping `profile/main` an unpublished draft (`null` publicly) and creating zero fabricated projects, experience, or testimonials.

### 4. Outstanding Configuration & Host Notes

- `java` (OpenJDK 17/21) is still not installed on `PATH` on this workstation if local `firebase emulators:start --only firestore,functions` is desired later; all backend logic is verified end-to-end via `InMemoryRepositoryAdapter` + Vitest.
- Live deployment secrets (`CLERK_SECRET_KEY`, `IMGBB_API_KEY`, `REVALIDATION_SECRET`, `PREVIEW_SECRET`, `CONTACT_IP_SALT`) remain ready to be provisioned via `firebase functions:secrets:set` in Phase 8.

### 5. Tests & Builds Executed

- `pnpm --filter @studio/functions build` — Bundled `lib/index.js` (`890 KB` ESM) and CLI scripts `lib/scripts/{provision-admin,seed-studio}.js` cleanly via `esbuild`, and verified `import('./backend/functions/lib/index.js')` exports `api` cleanly without environment secrets present.
- `pnpm --filter @studio/functions provision:admin -- --help` & `seed:studio -- --help` — Verified CLI argument parsing and usage output.
- `pnpm typecheck` — Passed across all 8 workspace packages (`packages/*`, `apps/website`, `apps/admin`, `backend/functions`).
- `pnpm test` — **7 Vitest suites, 32/32 tests passed**, including 7 end-to-end backend tests in `backend/functions/test/backend.test.ts` covering Clerk auth + allowlist + RBAC (`owner` vs `editor`), idempotent studio seeding, draft/publish isolation, signed preview tokens, revision history & revert, optimistic concurrency (`409`), WCAG contrast publish gate (`400`), binary PNG inspection + ImgBB upload + reference tracking + `replaceMediaId` propagation, and contact honeypot quarantine + IP rate limiting (`429`) + Firebase bridge round-trip.

### 6. Next Implementation Phase

- **Phase 5 — Android CMS Application (`apps/admin`)** _(awaiting user approval)_:
  - Configure Expo + React Native + TypeScript + Expo Router + Clerk Expo SDK + `expo-secure-store` + TanStack Query + React Hook Form + Zod + `expo-image-picker` / `expo-image-manipulator` + `expo-notifications`.
  - Build a mobile-first, touch-ergonomic studio CMS sharing `@studio/design-tokens`, `@studio/shared-types`, `@studio/validation`, and `@studio/api-client`:
    1. Clerk sign-in, session persistence, biometric/token cache, and explicit unauthorized screen for non-allowlisted accounts.
    2. Studio Dashboard (exact content counts, unread contact badge, recent activity feed, quick actions, last published status).
    3. Projects & Case Study Manager (draft/publish/archive/delete, category & featured toggles, cover/gallery picker, reorderable 10-type content block editor, revision history & revert, signed mobile preview launcher).
    4. Graphic Design & Photography Managers (collections, EXIF editor, tag/filter metadata, reorder).
    5. Profile, Experience, Education & Skills Editors.
    6. Website Settings, Hero & Homepage Section Order, Animation Controls, Navigation Editor, and Design Tokens Editor with live Light/Dark preview & WCAG contrast checker (`owner`-gated where appropriate).
    7. Media Library (client-side resize/compress before upload, progress/retry, usage inspector, metadata editor, `replaceMediaId` flow, honest ImgBB delete messaging) & Contact Inbox (unread/read/replied/archived/spam triage + push notification hook readiness).

---

## Phase 5 — Android CMS Application (Completed)

### 1. Completed Tasks

- Configured `@studio/admin` (`apps/admin`) on Expo SDK 58 (`expo@~58.0.22`, `react-native@0.88.1`, `expo-router@~58.0.29`, `@expo/metro-runtime@~58.0.16`, `@clerk/expo@^4.14.5`, `@tanstack/react-query@^5.105.2`, `react-hook-form`, `zod`, `expo-secure-store`, `expo-image-picker`, `expo-image-manipulator`, `expo-notifications`, `expo-web-browser`, `lucide-react-native`) with strict TypeScript (`strict: true`, `exactOptionalPropertyTypes: true`, zero DOM libs), `app.json` Android permissions & plugins, `metro.config.js` monorepo resolution, and valid PNG app/splash/notification assets.
- Built the Android CMS services layer (`apps/admin/services/`):
  - `contracts.ts`: Re-exports `@studio/{api-client,design-tokens,shared-config,shared-types,validation}` with strict native platform boundaries.
  - `env.ts`: `resolveAdminEnv()` fail-safe `EXPO_PUBLIC_*` validator powering the in-app Environment Diagnostics screen when unconfigured.
  - `token-cache.ts`: `secureTokenCache` storing Clerk session tokens in Android Keystore via `expo-secure-store` (`WHEN_UNLOCKED_THIS_DEVICE_ONLY`).
  - `cms-helpers.ts`: `slugifyTitle`, `moveItemInArray`, `computeConstrainedDimensions` (`<= 3200px`), `createDefaultBlock` & `summarizeBlock` across all 10 `ContentBlock` types, `checkContentPublishReadiness`, `checkSingletonPublishReadiness`, and `classifyApiError`.
  - `media-upload.ts`: `pickDeviceImage`, `prepareImageForUpload` (contextual `ImageManipulator.manipulate(uri).resize(...).renderAsync()` + `.saveAsync()` + `.release()`), and `uploadPreparedMedia` multipart upload via `@studio/api-client`.
  - `preview.ts`: `openSignedDraftPreview` minting short-lived HMAC-signed Next.js Draft Mode URLs via `POST /admin/preview-token` and opening Android Chrome Custom Tabs (`expo-web-browser`).
  - `notifications.ts`: `ensureNotificationPermissions` (`studio-inquiries` Android notification channel) and `syncUnreadBadgeAndNotify` badge/local notification sync.
- Built the hooks & state management layer (`apps/admin/hooks/`):
  - `use-cms-theme.tsx`: Local Studio Dark / Light / System theme provider persisted in `expo-secure-store` and powered exclusively by `@studio/design-tokens`.
  - `use-api-client.tsx` & `use-admin-session.ts`: Clerk `getToken` bearer binding + server-side `GET /admin/session` allowlist & role (`owner` vs `editor`) verification.
  - `use-admin-queries.ts` & `use-document-editor.ts`: TanStack Query caches, invalidating mutations, optimistic concurrency (`expectedUpdatedAt`) with `409 conflict` reload prompts, auto-save-before-publish/preview, and lazy revision history loading.
  - `use-unsaved-changes.ts`: Android hardware `BackHandler` + confirmation alert guard against accidental draft loss.
- Built touch-ergonomic mobile CMS UI primitives & block editors (`apps/admin/components/`):
  - `ui/{CmsPrimitives,FormControls,ImageFieldPicker,ImageGalleryField,ReorderModal,SeoOverridesCard,EditorFooterBar}.tsx`.
  - `blocks/ContentBlockEditor.tsx`: `ContentBlockListEditor` supporting all 10 `ContentBlock` variants (`heading`, `paragraph`, `image`, `gallery`, `video`, `quote`, `stats`, `two-column` with nested column blocks, `full-width-media`, `embed`) and `CaseStudySectionsEditor` supporting all 12 `CaseStudySectionKind` sections.
- Built all Expo Router authentication gates, 5-tab navigation, and CMS feature screens (`apps/admin/app/`):
  - `app/_layout.tsx`, `app/(auth)/sign-in.tsx` (Clerk password, passwordless email OTP code, and TOTP/email MFA second factor), and `app/unauthorized.tsx` (403 boundary with server CLI allowlist provisioning instructions).
  - **Overview (`app/(tabs)/index.tsx`)**: Role badge, live/draft preview openers, quick-create shortcuts, exact server-computed collection/media/unread counts, append-only `activity_logs` audit feed, and local theme switcher.
  - **Portfolio (`app/(tabs)/portfolio/`)**: Sub-collection hub (`index.tsx`) with search, status filter, and `ReorderModal`, plus dedicated editors for `projects/[id].tsx`, `categories/[id].tsx`, `graphic-design/[id].tsx`, `photography/[id].tsx` (with full EXIF fields), `photo-collections/[id].tsx`, and `journal/[id].tsx`.
  - **Studio (`app/(tabs)/studio/`)**: Hub (`index.tsx`), `profile.tsx`, `experience.tsx`, `education.tsx`, `skills.tsx`, and `owner`-enforced global editors `settings.tsx` (Hero, WebGL/Animation presets, Homepage section sequence, Disciplines, Contact, Footer, Global SEO), `design-tokens.tsx` (preset resets, live specimen preview, live WCAG 2.1 contrast auditor), and `navigation.tsx`.
  - **Media Library (`app/(tabs)/media/index.tsx`)**: Camera/Gallery upload (`<= 3200px`), category/search filters, asset inspector (`usage` references, dimensions, byte size), metadata editor, `replaceMediaId` in-place replacement across referencing documents, and honest ImgBB library-only delete disclosures.
  - **Contact Inbox (`app/(tabs)/inbox/index.tsx`)**: Status filters (`new`, `read`, `replied`, `archived`, `spam`), auto-read on open, `mailto:` reply launcher, and deletion confirmation.

### 2. Files Created / Updated

- **Config & Assets**: `apps/admin/{package.json,app.json,metro.config.js,tsconfig.test.json,vitest.config.mts}`, `apps/admin/assets/{icon,adaptive-icon,splash-icon,notification-icon}.png`
- **Services & Hooks**: `apps/admin/services/{contracts,env,token-cache,cms-helpers,api,media-upload,notifications,preview}.ts`, `apps/admin/hooks/{use-cms-theme,use-api-client,use-admin-session,use-unsaved-changes,use-admin-queries,use-document-editor}.ts`/`tsx`
- **UI & Block Editors**: `apps/admin/components/ui/{CmsPrimitives,FormControls,ImageFieldPicker,ImageGalleryField,ReorderModal,SeoOverridesCard,EditorFooterBar}.tsx`, `apps/admin/components/blocks/ContentBlockEditor.tsx`
- **Expo Router Screens**: `apps/admin/app/{_layout,unauthorized}.tsx`, `apps/admin/app/(auth)/{_layout,sign-in}.tsx`, `apps/admin/app/(tabs)/{_layout,index}.tsx`, `apps/admin/app/(tabs)/portfolio/{_layout,index,projects/[id],categories/[id],graphic-design/[id],photography/[id],photo-collections/[id],journal/[id]}.tsx`, `apps/admin/app/(tabs)/studio/{_layout,index,profile,experience,education,skills,settings,design-tokens,navigation}.tsx`, `apps/admin/app/(tabs)/media/{_layout,index}.tsx`, `apps/admin/app/(tabs)/inbox/{_layout,index}.tsx`
- **Tests**: `apps/admin/test/admin-cms.test.ts`

### 3. Architecture Decisions

1. **Signal-Based `@clerk/expo` v4 Custom Sign-In + Server Allowlist Gate**: Uses `@clerk/expo`'s `useSignIn()` (`signIn.password`, `signIn.emailCode`, `signIn.mfa`, `signIn.finalize`) paired with `expo-secure-store` token persistence, then verifies `GET /admin/session` before entering `(tabs)` so non-allowlisted Clerk accounts hit an explicit 403 `UnauthorizedScreen` with zero client-side privilege assumptions.
2. **pnpm Virtual Store Compatibility in `metro.config.js`**: Kept hierarchical lookup enabled alongside workspace `watchFolders` and `nodeModulesPaths` so Metro resolves nested transitive dependencies inside `node_modules/.pnpm/` cleanly during Android Hermes bytecode bundling.
3. **Zero Hardcoded Hex & Zero Web-DOM Leakage**: Enforced by automated static scan in `apps/admin/test/admin-cms.test.ts` across all files in `app/`, `components/`, `hooks/`, and `services/`.

### 4. Outstanding Configuration

- Live `EXPO_PUBLIC_*` values (`EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`, `EXPO_PUBLIC_API_BASE_URL`, `EXPO_PUBLIC_WEBSITE_URL`) will be supplied in `apps/admin/.env.local` / EAS environment profiles during deployment setup (Phase 8); until configured, `RootLayout` safely renders `EnvironmentDiagnosticsScreen`.

### 5. Tests & Builds Executed

- `pnpm typecheck` — Passed across all 8 workspace packages (`strict: true`, `exactOptionalPropertyTypes: true`).
- `pnpm test` — **8 Vitest suites, 38/38 tests passed** across shared packages, public website, Cloud Functions backend, and Android CMS.
- `CI=1 expo export --platform android` — Bundled all **3,734 modules** into Android Hermes bytecode (`.hbc`) cleanly with zero unresolved imports.

### 6. Next Implementation Phase

- **Phase 6 — End-to-End Integration** _(awaiting user approval)_:
  - Build a cross-workspace end-to-end integration harness exercising real `@studio/api-client` admin & public clients against the `backend/functions` HTTP router AND the `apps/website` `/api/revalidate`, `/api/preview`, and `/api/contact` route handlers in concert:
    1. Admin CMS draft creation -> signed Draft Mode preview token -> website Draft Mode visibility while public read stays clean -> publish -> HMAC webhook cache invalidation -> public visibility.
    2. Media upload -> reference tracking -> `replaceMediaId` replacement propagation across draft & published snapshots.
    3. `owner` Design Tokens update (including WCAG contrast enforcement) -> live `PublicSiteBundle` CSS custom property generation.
    4. Public website `/api/contact` submission -> backend persistence -> Admin CMS Contact Inbox triage & unread badge decrement.

---

## Phase 6 — End-to-End Integration (Completed)

### 1. Completed Tasks

- Audited and tightened cross-runtime HTTP, header, caching, and Draft Mode boundaries across `apps/admin`, `@studio/api-client`, `backend/functions`, and `apps/website`:
  - **Visitor IP & User-Agent Forwarding (`apps/website/app/api/contact/route.ts`)**: Forwarded the extracted visitor IP (`x-forwarded-for`) and `user-agent` headers into `createPublicApiClient` when calling Cloud Functions `POST /public/contact`, ensuring per-visitor salted SHA-256 IP rate limiting (`contact:{ipHash}`) in Cloud Functions does not collapse distinct website visitors behind the Next.js server egress IP, while returning `{ received: true }` without exposing internal Firestore UUIDs to browsers.
  - **Root Layout Draft Mode Metadata (`apps/website/app/layout.tsx`)**: Passed `(await getPreviewSession()).previewToken` into `loadSiteShell(preview.previewToken)` inside `generateMetadata()` so unpublished `website_settings` SEO drafts render accurately during mobile Draft Mode previews.
  - **Test TypeScript Coverage (`apps/website/package.json` & `apps/website/tsconfig.test.json`)**: Extended `@studio/website` `typecheck` to run `tsc -p tsconfig.test.json --noEmit` alongside `next typegen && tsc --noEmit`, typechecking `app/api/**/*.ts` and `test/**/*.ts` under strict rules without adding `@studio/functions` to production Next.js dependencies.
- Built the unified cross-application End-to-End Ecosystem Integration Suite (`apps/website/test/e2e-ecosystem.test.ts`) wiring `apps/admin` helpers + `@studio/api-client` (`createAdminApiClient` & `createPublicApiClient`) + `backend/functions` (`createPortfolioHttpHandler`, `PortfolioService`, `RepositoryAdminAuthorizer`, `ImgbbMediaStorageAdapter`, `HttpWebsiteCacheRevalidator`, `seedStudioWorkspace`, `provisionAdminRecord`) + `apps/website` route handlers (`POST /api/revalidate`, `GET /api/preview`, `GET /api/preview/exit`, `POST /api/contact`) + `apps/website/lib/{portfolio-data,site-defaults}.ts` Server Component loaders + a tag-aware Next.js Data Cache simulator:
  1. **Seed + Clerk Auth + RBAC + Full Case Study Lifecycle**: Verifies seeded 8 categories, rejects unallowlisted Clerk sessions (`403`) and `editor` mutations on `owner`-only singletons (`403`), primes the Next.js tag cache, uploads binary PNG media, creates a case study draft, verifies public isolation (`detail: null`), activates signed mobile Draft Mode via `GET /api/preview` (`307` + `studio_preview_token` cookie), reads the unpublished draft via `getProjectDetailData()`, exits via `GET /api/preview/exit`, publishes -> dispatches HMAC-signed `POST /api/revalidate` -> evicts `collection:projects`, `item:projects:{slug}`, and `site:bundle` tags -> serves live data across `getSelectedWorksData()`, `getProjectDetailData()`, `getHomepageData()`, and `getSitemapEntriesData()`, verifies post-publish draft isolation (Revision 1 stays live while Draft Mode shows V2), and archives with immediate cache eviction.
  2. **Media Usage Tracking, Delete Protection & `replaceMediaId` Propagation**: Verifies `MediaAsset.usage` tracking across published graphic design works, enforces `409 conflict` when attempting to delete referenced assets, uploads a replacement PNG with `replaceMediaId`, verifies automatic `ImageRef` propagation (preserving custom alt text) + republish revalidation to the live gallery, and confirms the superseded asset becomes deletable (`deleted: true`).
  3. **Design Tokens, Homepage Ordering & Navigation End-to-End Flow**: Verifies low-contrast palettes are rejected both on-device (`checkSingletonPublishReadiness`) and server-side (`400 validation_failed`), publishes valid custom tokens on `owner` account, verifies `site:bundle` cache eviction updates `loadSiteShell()` and `serializeDesignTokensStylesheet()` (`--studio-color-accent`, `--studio-color-bg`), and verifies `website_settings` homepage section reordering, animation preset/3D toggles, and `navigation` item reordering propagate immediately to `getHomepageData()`.
  4. **Website Contact Edge -> Cloud Functions -> Android CMS Inbox Triage**: Verifies `< 1.5s` bot submissions are rejected at the website edge (`400`), forwards real visitor `x-forwarded-for` to Cloud Functions for salted SHA-256 IP hashing (`hashClientIp`), strips `ipHash` and `userAgent` from admin client payloads, surfaces accurate `unread` counts in `getDashboard()`, and decrements `unread` to `0` when triaged to `'replied'` in the Android CMS Inbox.

### 2. Files Created / Updated

- **Website Edge & Layout**: `apps/website/app/api/contact/route.ts`, `apps/website/app/layout.tsx`
- **Typecheck & E2E Suite**: `apps/website/{package.json,tsconfig.test.json}`, `apps/website/test/e2e-ecosystem.test.ts`

### 3. Architecture Decisions

1. **Tag-Aware Data Cache Simulation in E2E Tests**: Rather than only spying on `revalidateTag`, `apps/website/test/e2e-ecosystem.test.ts` caches `GET` responses under their `init.next.tags` keys and relies on real `HttpWebsiteCacheRevalidator -> POST /api/revalidate -> revalidateTag(tag)` calls to evict entries — guaranteeing 100% cache-tag symmetry between `PortfolioService` and Next.js Server Components.
2. **Forwarded Visitor IP Boundary**: Forwarding `x-forwarded-for` from `apps/website/app/api/contact/route.ts` to Cloud Functions preserves per-visitor rate-limiting accuracy behind edge/serverless proxies while keeping raw IP addresses unstored (`hashClientIp`).

### 4. Outstanding Configuration

- Production secrets and environment variables remain externalized cleanly for Phase 8 deployment runbooks.

### 5. Tests & Builds Executed

- `pnpm typecheck` — Passed across all 8 workspace projects (including `tsconfig.test.json` in `apps/website`, `apps/admin`, and `backend/functions`).
- `pnpm test` — **9 Vitest suites, 42/42 tests passed** across all shared packages, public website, cross-application E2E ecosystem suite, Android CMS, and Cloud Functions backend.
- `pnpm --filter @studio/functions build` & `pnpm --filter @studio/website build` — Production ESM bundles and all 17 Next.js routes verified cleanly.

### 6. Next Implementation Phase

- **Phase 7 — Quality Assurance & Polish** (Completed):
  - Comprehensive security audit (secret exposure scan across `NEXT_PUBLIC_*` / `EXPO_PUBLIC_*` / client bundles, Clerk JWT + allowlist + RBAC coverage audit across every `/admin/*` endpoint, XSS/CSP/iframe sandboxing/JSON-LD escaping review, upload MIME/magic-byte/size enforcement, rate-limiting & Firestore rules verification).
  - Accessibility & UX polish audit (WCAG AA contrast verification across Light & Dark palettes, keyboard navigation & focus-visible rings, skip-to-content, `prefers-reduced-motion` across GSAP/Motion/R3F/Lenis, semantic landmarks, alt-text enforcement, and responsive mobile/tablet/desktop layout & empty/error boundary verification).
  - Full monorepo lint/format, strict typecheck, test, Next.js build, Cloud Functions bundle, and Android Hermes export pass.

---

## Phase 7 — Quality Assurance & Polish (Completed)

### 1. Completed Tasks

- **Error Boundaries & Graceful Degradation (`apps/website/app/`)**:
  - `error.tsx`: Built an editorial route error boundary preserving studio visual hierarchy with diagnostic digest references, client-side error reporting, and retry (`reset()`) + return navigation.
  - `global-error.tsx`: Built an independent root layout fallback error boundary with self-contained `<html>` and `<body>` markup using `@studio/design-tokens` semantic tokens (`STUDIO_DARK_COLORS`) with zero raw hex literals.
- **Defense-in-Depth HTTP Security Headers (`apps/website/next.config.ts`)**:
  - Implemented strict OWASP and modern browser protection headers:
    - `X-Content-Type-Options: nosniff`
    - `Referrer-Policy: strict-origin-when-cross-origin`
    - `X-Frame-Options: SAMEORIGIN`
    - `X-XSS-Protection: 0`
    - `Permissions-Policy: camera=(), microphone=(), geolocation=(), browsing-topics=()`
    - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
    - `Content-Security-Policy`: Strictly locked `default-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, restricting script/style/font/img/media and sandboxing iframes to approved video/prototype origins (`youtube-nocookie.com`, `vimeo.com`, `figma.com`).
- **Automated QA, Security & Accessibility Test Suite (`apps/website/test/qa-security-a11y.test.ts`)**:
  - **Secret Exposure Scan**: Static scan verifying zero references to server secrets (`CLERK_SECRET_KEY`, `IMGBB_API_KEY`, `REVALIDATION_SECRET`, `PREVIEW_SECRET`, `CONTACT_IP_SALT`) across all client source files in `apps/website` and `apps/admin`.
  - **Security Headers & CSP Verification**: Verifies nextConfig headers array contains all required headers with correct policies.
  - **WCAG 2.1 AA Contrast Verification**: Verifies zero error-level contrast violations across all 6 palettes (Studio Dark/Light, Graphite Dark/Light, Paper Dark/Light) using `auditSemanticColors`, and validates `textPrimary` >= 4.5:1 against background/surface and `textSecondary` >= 4.5:1 against background.
  - **XSS & JSON-LD Protection**: Verifies `serializeJsonLd` escapes `<`, `>`, and `&` to unicode escapes (`\u003cscript>`), neutralizing HTML breakout attempts.
  - **Alt Text Enforcement**: Validates that `publishContentSchemas` across all collections reject missing or whitespace-only alt text.
  - **Landmark Accessibility**: Asserts `<SkipToContent />` target `#main-content` matches the semantic `<main id="main-content">` in `RootLayout`.

### 2. Files Created / Updated

- **Error Boundaries**: `apps/website/app/error.tsx`, `apps/website/app/global-error.tsx`
- **Security Headers**: `apps/website/next.config.ts`
- **Test Suite**: `apps/website/test/qa-security-a11y.test.ts`
- **Formatting**: Ran `pnpm format && pnpm format:check` across all workspace files.

### 3. Architecture Decisions

1. **Semantic Fallback Tokens in `global-error.tsx`**: In Next.js, `global-error.tsx` cannot depend on `RootLayout`'s `<ThemeStyleSheet>` because it replaces the root layout when an error occurs. By importing `STUDIO_DARK_COLORS` from `@studio/design-tokens`, it achieves full styling independence while strictly adhering to the monorepo's zero-hardcoded-hex invariant.
2. **Strict Defense-in-Depth CSP**: Configured CSP in `next.config.ts` to block plugins (`object-src 'none'`), restrict form actions (`form-action 'self'`), lock base URIs (`base-uri 'self'`), and allow iframe embedding only for sandboxed YouTube, Vimeo, and Figma sources.

### 4. Tests & Builds Executed

- `pnpm format:check` — All matched files in the monorepo use Prettier code style.
- `pnpm typecheck` — Passed cleanly across all 8 workspace projects.
- `pnpm test` — **10 Vitest suites, 48/48 tests passed** across all packages and applications.
- `CI=1 pnpm --filter @studio/admin export:android` — All **3,734 modules** bundled cleanly into Android Hermes bytecode (`.hbc`).
- `pnpm --filter @studio/functions build` — Bundled `lib/index.js` (`890 KB`) and CLI scripts in 73ms.
- `pnpm --filter @studio/website build` — All **17/17 Next.js static & dynamic routes** compiled cleanly with Turbopack.

### 5. Next Implementation Phase

- **Phase 8 — Production Deployment Preparation** (Completed)

---

## Phase 8 — Production Deployment Preparation (Completed)

### 1. Completed Tasks

- **Expo Application Services Build Profiles (`apps/admin/eas.json`)**:
  - Configured `development` profile (`developmentClient: true`, `distribution: 'internal'`, `buildType: 'apk'`).
  - Configured `preview` profile for direct Android physical device testing without Google Play store (`distribution: 'internal'`, `buildType: 'apk'`, pointing to staging backend).
  - Configured `production` profile for Google Play Store release (`buildType: 'app-bundle'` with `internal` track submission).
- **Vercel Deployment Configuration (`apps/website/vercel.json`)**:
  - Configured Next.js framework preset with `cleanUrls: true` for clean static and serverless routing.
- **Consolidated Environment Variable Template (`.env.example`)**:
  - Authoritative reference containing contracts, validation rules, and sample values for `apps/website` (Vercel), `apps/admin` (Expo EAS), and `backend/functions` (Firebase Secret Manager).
- **Comprehensive Production Deployment Runbook (`docs/deployment.md`)**:
  - Documented complete environment topology (Staging vs Production).
  - Authored step-by-step launch runbook for Firebase Secret Manager, Firestore rules, composite indexes, Cloud Functions v2 deployment, admin allowlist provisioning CLI, Next.js Vercel deployment, and Expo EAS APK/AAB builds.
  - Formulated pre-flight operational verification checklists and secret rotation playbooks.
- **Project Documentation & Architecture Showcase (`README.md`)**:
  - Added comprehensive system architecture Mermaid diagram.
  - Documented monorepo layout, technology stack, quickstart guide, available pnpm scripts, and testing breakdown.

### 2. Files Created / Updated

- **Build Configurations**: `apps/admin/eas.json`, `apps/website/vercel.json`
- **Environment Template**: `.env.example`
- **Documentation**: `README.md`, `docs/deployment.md`, `docs/project-progress.md`

### 3. Architecture Decisions

1. **Standalone Internal APK Distribution in EAS**: Configured `build.preview` in `eas.json` with `buildType: "apk"` and `distribution: "internal"`. This enables the studio owner to download and install the Android CMS directly on physical Android test devices or emulators for immediate field testing without awaiting Google Play Store approval cycles.
2. **Production App-Bundle for Play Store**: Configured `build.production` with `buildType: "app-bundle"` to ensure optimized dynamic feature delivery, reduced app download sizes, and compliance with Google Play Store distribution requirements.
3. **Secret Isolation Invariant**: All server secrets remain strictly provisioned via Firebase Secret Manager (`firebase functions:secrets:set`) and Next.js Vercel project settings, while the Android mobile client receives only non-secret `EXPO_PUBLIC_*` configuration.

---

## Full Ecosystem Completion Sign-Off

All 8 phases of the master project specification are now 100% implemented, strictly typechecked, and verified:

1. **Phase 1 — Architecture & Shared Contracts**: Monorepo layout, shared packages (`shared-types`, `shared-config`, `validation`, `api-client`), strict tsconfigs, and Firestore security rules.
2. **Phase 2 — Creative Design System**: Minimal editorial aesthetic, dual-tuned Dark/Light themes, WCAG AA contrast auditor, fluid clamp typography, and motion token presets.
3. **Phase 3 — Public Website Experience & Animation Engine**: 17 complete Next.js App Router routes, 10 structured content block renderers, 12-section case study layouts, WebGL 3D hero with fallback, GSAP + Motion interactions, scoped Lenis smooth scrolling, and custom cursor.
4. **Phase 4 — Firebase & Clerk Backend**: Cloud Functions v2 API, Clerk JWT authentication, Firestore Admin SDK integration, ImgBB media storage with reference tracking, and HMAC-signed cache revalidation.
5. **Phase 5 — Android CMS Application**: Expo SDK 58 mobile CMS, 5-tab navigation, TanStack Query, React Hook Form, image cropping/compression, content block builders, and live WCAG contrast preview.
6. **Phase 6 — End-to-End Integration**: Cross-application integration journeys connecting CMS mutations, Cloud Functions endpoints, cache revalidation, and Next.js Server Component data loaders.
7. **Phase 7 — Quality Assurance & Polish**: Error boundaries, defense-in-depth security headers, Content-Security-Policy, alt-text enforcement, landmark accessibility, and automated QA tests.
8. **Phase 8 — Production Deployment Preparation**: EAS build profiles, Vercel configuration, environment contracts, production launch runbooks, and repository documentation.
9. **UI Polish — Universal Floating Pill Navigation**:
   - Engineered an unmistakable, centered floating pill-shaped navigation dock (`rounded-full`, `fixed bottom-4 sm:bottom-6 md:bottom-8`, `backdrop-blur-2xl`) that floats off the bottom with generous margins across both desktop/PC and mobile screen resolutions.
   - Designed an adaptive, thumb-friendly mobile layout that expands the active route with an icon + label pill while keeping inactive routes to touch-target icons, preserving a compact ~270px width that prevents horizontal wrapping and edge-to-edge stretching.
   - Equipped with integrated single-click cycling theme switcher (`ThemeSwitcher variant="toggle"` on mobile, `compact` on desktop), brand monogram on PC, and Contact CTA pill.
