# System Architecture

## 1. Architectural Principles

1. **Strict Secret Isolation** — `CLERK_SECRET_KEY`, Firebase Admin credentials, `IMGBB_API_KEY`, `REVALIDATION_SECRET`, `PREVIEW_SECRET` and `CONTACT_IP_SALT` live exclusively in server runtimes. Neither `apps/website` browser bundles nor `apps/admin` Android bundles ever receive server secrets.
2. **Backend-Enforced Authorization** — Frontend route guards exist purely for UX. Every privileged mutation and draft read is authenticated and authorized inside Firebase Cloud Functions before touching Firestore.
3. **Website Operational Independence** — `apps/website` depends only on the public HTTP read contract (`@studio/api-client`) and ships with built-in token and copy fallbacks (`@studio/design-tokens`, `@studio/validation`), continuing to render cleanly even when the Android CMS is offline or before initial CMS publication.
4. **Provider-Abstracted Media Storage** — Image uploads sit behind `MediaStoragePort` (`backend/functions/src/ports.ts`) and normalised `StoredMediaObject` / `ImageRef` contracts (`@studio/shared-types`). ImgBB is the initial adapter; migrating to Firebase Storage or Cloudflare R2 later requires swapping one backend adapter with zero CMS or schema rewrites.
5. **Platform Boundary Discipline** — Shared packages (`@studio/*`) are pure TypeScript + Zod. Web DOM components never cross into `apps/admin`, and React Native primitives never cross into `apps/website`.

---

## 2. Monorepo Dependency Graph

```mermaid
flowchart TD
    Web["apps/website (Next.js App Router)"]
    Admin["apps/admin (Expo React Native CMS)"]
    Fn["backend/functions (Firebase Cloud Functions)"]

    ApiClient["@studio/api-client"]
    Validation["@studio/validation"]
    Tokens["@studio/design-tokens"]
    Types["@studio/shared-types"]
    Config["@studio/shared-config"]

    Web --> ApiClient
    Web --> Validation
    Web --> Tokens
    Web --> Types
    Web --> Config

    Admin --> ApiClient
    Admin --> Validation
    Admin --> Tokens
    Admin --> Types
    Admin --> Config

    Fn --> ApiClient
    Fn --> Validation
    Fn --> Tokens
    Fn --> Types
    Fn --> Config

    ApiClient --> Types
    Validation --> Tokens
    Validation --> Types
    Tokens --> Types
```

---

## 3. Authentication & Authorization Boundary (Clerk + Firebase)

Clerk is the sole identity provider; Firebase Cloud Firestore is the persistence engine. Because Firestore Security Rules do not natively verify Clerk session JWTs — and because content documents co-locate unpublished `draft` payloads alongside `published` snapshots — **direct client SDK access to Firestore is denied across every collection (`firebase/firestore.rules`)**.

```mermaid
sequenceDiagram
    participant App as Android CMS (Expo + Clerk)
    participant Clerk as Clerk Auth
    participant CF as Firebase Cloud Functions
    participant DB as Cloud Firestore (Admin SDK)

    App->>Clerk: Sign in & maintain secure session (expo-secure-store)
    Clerk-->>App: Short-lived session JWT
    App->>CF: HTTPS request + Authorization: Bearer <JWT>
    CF->>CF: Verify JWT signature, exp, nbf & azp (ClerkTokenVerifierPort)
    CF->>DB: Read admins/{clerkUserId}
    alt Missing record, active == false, or insufficient role
        CF-->>App: 403 Forbidden (ApiFailure)
    else Active allowlisted administrator
        CF->>CF: Validate payload with @studio/validation (Zod)
        CF->>DB: Execute mutation + append activity_logs entry
        CF-->>App: 200 OK (ApiSuccess)
    end
```

### Why Arbitrary Clerk Sign-Ups Cannot Become Administrators

- Even if Clerk sign-up is accidentally left open, authenticating with Clerk only proves _who_ the caller is (`clerkUserId`), **not** that they are an administrator.
- Every `/admin/*` endpoint resolves `admins/{clerkUserId}` via `AdminAuthorizerPort`.
- No HTTP endpoint can create or elevate documents in `admins/{clerkUserId}`; administrator records are provisioned exclusively via a server-side CLI/Admin SDK bootstrap script.
- Two roles are enforced server-side:
  - `editor` — CRUD, draft/publish and media management for portfolio collections and `profile/main`, plus contact inbox triage.
  - `owner` — Everything `editor` can do, plus global `website_settings/global`, `design_tokens/global` and `navigation/global`.

---

## 4. Draft → Preview → Publish → Cache Revalidation Lifecycle

1. **Save Draft (`PATCH /admin/{resource}`)**
   - Validates input against `draftContentSchemas` / `draftSingletonSchemas` (structural safety, sanitization, URL host allowlists, optimistic concurrency via `expectedUpdatedAt`).
   - Writes to `doc.draft`, sets `hasUnpublishedChanges = true` and leaves `doc.published` untouched.
2. **Preview (`POST /admin/preview`)**
   - Mints a short-lived (15-minute) HMAC-SHA256 token signed with `PREVIEW_SECRET` scoped to draft reads.
   - Opens `{WEBSITE_URL}/api/preview?token=...&path=/work/slug`, which verifies the HMAC signature, enables Next.js `draftMode()` via an `httpOnly` cookie and redirects to the target route.
   - During Draft Mode, Next.js Server Components pass `x-studio-preview-token` to `/public/*` with `cache: 'no-store'`; Cloud Functions verify the token and project `doc.draft` instead of `doc.published`.
3. **Publish (`POST /admin/{resource}/publish`)**
   - Re-validates `doc.draft` against the stricter `publishContentSchemas` / `publishSingletonSchemas` (required cover images, non-empty accessible `alt` text, unique slugs, complete homepage section set, WCAG 2.1 AA colour contrast on `design_tokens`).
   - Atomically copies `draft` → `published`, increments `publishedRevision`, writes an immutable snapshot to `{collection}/{id}/revisions/{revision}` and appends an `activity_logs` entry.
   - Dispatches an HMAC-signed `POST {WEBSITE_URL}/api/revalidate` carrying the affected `CACHE_TAGS` (`@studio/api-client`) so Next.js immediately purges stale ISR/Data Cache entries.

---

## 5. Protected Media Upload Service (ImgBB Adapter)

```text
Android CMS / Admin  ──(multipart/form-data + Clerk Bearer JWT)──▶  Cloud Function
  (resized <=3200px,                                                  │ 1. Verify Clerk + Admin allowlist
   compressed)                                                        │ 2. Inspect MIME magic bytes & <=10 MB limit
                                                                      │ 3. Upload via MediaStoragePort (ImgBB secret)
                                                                      │ 4. Persist MediaAssetRecord in Firestore
                                                                      ▼
                                                              Sanitised MediaAsset
                                                       (providerDeleteUrl stripped)
```

- **Honest Deletion Semantics**: ImgBB's public API returns a browser `delete_url` page rather than an authenticated programmatic DELETE API (`capabilities.supportsRemoteDelete === false`). Deleting an asset in the CMS detaches/removes its Firestore catalog record and warns the administrator that externally cached ImgBB URLs may remain reachable unless purged through the ImgBB dashboard.
- **Asset Replacement**: Uploading with `replaceMediaId` creates a new `MediaAsset`, marks the old asset's `replacedBy` pointer and updates referencing `draft` documents inside a batch/transaction.
