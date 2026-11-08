# The Digital Creative Studio

> **Unified Personal Creative Identity & Mobile-First Content Management Ecosystem**  
> An award-level portfolio website paired with a dedicated Android administration application, powered by a hardened Firebase Cloud Functions backend and Clerk authentication.

[![Typecheck](https://img.shields.io/badge/typescript-strict-blue.svg)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-16.4.4-black.svg)](https://nextjs.org/)
[![Expo](https://img.shields.io/badge/Expo-SDK_58-000020.svg)](https://expo.dev/)
[![React Native](https://img.shields.io/badge/React_Native-0.88.1-61DAFB.svg)](https://reactnative.dev/)
[![Firebase](https://img.shields.io/badge/Firebase-v2_Functions-FFCA28.svg)](https://firebase.google.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38B2AC.svg)](https://tailwindcss.com/)

---

## 1. System Architecture

```mermaid
flowchart TD
    subgraph Client Applications
        WEB["Public Portfolio Website\n(Next.js 16.4.4 App Router / Vercel)"]
        CMS["Android CMS Mobile App\n(Expo SDK 58 / React Native 0.88.1)"]
    end

    subgraph Identity & Media Providers
        CLERK["Clerk Identity Provider\n(JWT Verification & Passkeys)"]
        IMGBB["ImgBB Storage API\n(Artwork & Photo Hosting)"]
    end

    subgraph Backend Services
        CF["Firebase Cloud Functions v2\n(Node.js 22 / Express Router)"]
        FS[("Cloud Firestore\n(Deny-All Client Rules / Admin SDK)")]
        HMAC["HMAC Revalidator & Draft Mode\n(Sha-256 Webhooks)"]
    end

    %% Web interactions
    WEB -- "1. Read published content (SSG/ISR)" --> CF
    WEB -- "2. Submit inquiries & telemetry" --> CF

    %% CMS interactions
    CMS -- "3. Authenticate user" --> CLERK
    CMS -- "4. Manage drafts & settings (Bearer Token)" --> CF
    CMS -- "5. Upload compressed imagery" --> CF

    %% Backend processing
    CF -- "Verify JWT & RBAC allowlist" --> CLERK
    CF -- "Upload & track media references" --> IMGBB
    CF -- "Transactional CRUD & revisions" --> FS
    CF -- "On-demand cache revalidation" --> HMAC
    HMAC -- "POST /api/revalidate" --> WEB
```

---

## 2. Monorepo Organization

Managed as a **pnpm workspace** with strict encapsulation and independently buildable applications:

```text
creative-portfolio/
├── apps/
│   ├── website/             # Public portfolio website (Next.js 16 App Router, Tailwind v4, Three.js, GSAP, Motion)
│   └── admin/               # Mobile CMS (Expo SDK 58, React Native, TanStack Query, React Hook Form, Image Manipulator)
├── packages/
│   ├── shared-types/        # Canonical TypeScript data models, API contracts, and revision records
│   ├── shared-config/       # Strict tsconfig presets and runtime Zod environment validators
│   ├── design-tokens/       # Studio color palettes, typography clamp rules, WCAG contrast auditor, motion presets
│   ├── validation/          # Two-stage Zod schemas (draft vs publish), contact form sanitization, spam heuristics
│   └── api-client/          # Universal HTTP client for browser, node, and React Native runtimes
├── backend/
│   └── functions/           # Cloud Functions v2 API (hexagonal architecture, rate limiting, media lifecycle)
├── firebase/
│   ├── firestore.rules      # Production security rules (strict deny-all for untrusted client SDKs)
│   ├── firestore.indexes.json # Composite indexes for sorting, filtering, and content retrieval
│   └── firebase.json        # Deployment configuration for Firestore and Cloud Functions
└── docs/
    ├── architecture.md      # Detailed system boundaries, security model, and media lifecycles
    ├── database-schema.md   # Complete Firestore collection schemas, fields, and indexing rules
    ├── api-reference.md     # Public and Admin REST API endpoints, error envelopes, and RBAC matrix
    ├── deployment.md        # Staging and Production deployment runbooks for Vercel, EAS, and Firebase
    └── project-progress.md  # Comprehensive engineering log and phase sign-off records
```

---

## 3. Technology Stack

### Public Portfolio Website (`apps/website`)

- **Framework**: Next.js 16.4.4 (App Router) + React 19 + TypeScript strict.
- **Styling**: Tailwind CSS v4 with custom CSS custom property engine (`--studio-*` design tokens).
- **Motion & Experience**: Motion for React, GSAP + ScrollTrigger, scoped horizontal Lenis smooth scrolling.
- **3D & WebGL**: Three.js & React Three Fiber hero canvas with accessible fallback.
- **Components & Layout**: Swiss modular grids, fluid clamp typography, interactive custom cursor, and dual-tuned Dark & Light themes.

### Android CMS Application (`apps/admin`)

- **Framework**: React Native 0.88.1 + Expo SDK 58 + Expo Router.
- **Authentication**: `@clerk/expo` with secure token caching via `expo-secure-store`.
- **State & Forms**: TanStack Query v5 + React Hook Form + Zod resolvers.
- **Media Processing**: `expo-image-picker` with client-side resize and compression via `expo-image-manipulator`.
- **CMS Tooling**: 10-type content block builder, 12-section case study editor, live WCAG AA contrast checker.

### Backend & Cloud Architecture (`backend/functions` & `firebase/`)

- **Runtime**: Firebase Cloud Functions v2 (Node.js 22) + Cloud Firestore.
- **Security**: Strict deny-all client Firestore rules; all mutation and read operations mediated by the Firebase Admin SDK.
- **Auth & RBAC**: Clerk server-side JWT verification (`@clerk/backend`) + `admins/{clerkUserId}` allowlist with `owner` vs `editor` roles.
- **Media Abstraction**: ImgBB upload adapter with bi-directional reference tracking, orphan garbage collection, and image replacement.
- **Cache Synchronization**: HMAC-signed on-demand Next.js Data Cache revalidation webhooks and expiring Draft Mode preview tokens.

---

## 4. Quickstart & Local Development

### Prerequisites

- **Node.js**: `v20+` or `v22+` (v24 supported).
- **pnpm**: `v9+` or `v10+`.
- **Firebase CLI**: `npm install -g firebase-tools`
- **Android SDK** (optional, for local Android emulator builds).

### 1. Installation

```bash
git clone <repository-url> creative-portfolio
cd creative-portfolio
pnpm install
pnpm build:packages
```

### 2. Configure Environment Variables

Copy `.env.example` into local environment files for each app:

```bash
cp .env.example apps/website/.env.local
cp .env.example apps/admin/.env.local
cp .env.example backend/functions/.secret.local
```

Fill in your Clerk publishable/secret keys and ImgBB API key as instructed in `.env.example`.

### 3. Start Development Servers

You can run services individually or concurrently:

```bash
# Start website development server (http://localhost:3000)
pnpm --filter @studio/website dev

# Start Android CMS Expo Metro bundler
pnpm --filter @studio/admin dev

# Build shared packages and watch
pnpm build:packages --watch
```

---

## 5. Monorepo Scripts

| Command                                           | Description                                                                                                            |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `pnpm build:packages`                             | Build all composite TypeScript packages (`shared-types`, `shared-config`, `design-tokens`, `validation`, `api-client`) |
| `pnpm typecheck`                                  | Execute strict TypeScript validation across the entire monorepo                                                        |
| `pnpm test`                                       | Run Vitest unit, contract, and integration tests across all packages and apps                                          |
| `pnpm format`                                     | Auto-format all code files using Prettier                                                                              |
| `pnpm format:check`                               | Verify formatting across all files in CI/CD                                                                            |
| `pnpm --filter @studio/functions build`           | Bundle backend Cloud Functions and CLI scripts                                                                         |
| `pnpm --filter @studio/website build`             | Compile Next.js production build with Turbopack                                                                        |
| `CI=1 pnpm --filter @studio/admin export:android` | Generate Android production Hermes bundle and assets                                                                   |
| `pnpm --filter @studio/functions provision:admin` | Authorize a Clerk user as `owner` or `editor` in Firestore                                                             |
| `pnpm --filter @studio/functions seed:studio`     | Seed initial design tokens, profiles, projects, and artwork                                                            |

---

## 6. Testing & Quality Assurance

The codebase includes comprehensive automated test coverage across:

- **Design System Auditing**: Verifying zero hardcoded `#RRGGBB` colors, semantic CSS variable consistency, and WCAG AA contrast compliance across all 6 themes.
- **Data Validation & Sanitization**: Comprehensive testing of draft vs. publish validation rules, two-stage schemas, honeypot spam detection, and IP rate limiting.
- **End-to-End Ecosystem Integration**: Multi-stage journeys verifying content drafting in the CMS, publishing, Cloud Functions routing, HMAC-signed cache revalidation, and Next.js Server Component rendering.
- **Security & A11y Controls**: Verifying secret isolation from client bundles, Content-Security-Policy headers, HTML script tag sanitization, and screen-reader landmark navigation.

To run the full test suite:

```bash
pnpm test
```

---

## 7. Production Deployment

Refer to [`docs/deployment.md`](./docs/deployment.md) for detailed deployment runbooks covering:

- **Firebase**: Firestore database creation, Blaze plan setup, Secret Manager provisioning, and Cloud Functions deployment.
- **Vercel**: Next.js App Router deployment, custom domains, and cache revalidation secret wiring.
- **Expo EAS**: Building APKs for device testing (`--profile preview`) and AABs for Google Play Store release (`--profile production`).

---

## 8. License

Private personal portfolio repository. All rights reserved.
