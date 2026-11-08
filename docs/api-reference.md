# HTTP API Reference

All endpoints are served by the `api` HTTPS Firebase Cloud Function (`/public/*` and `/admin/*`), except two HMAC-authenticated Next.js Route Handlers (`/api/revalidate` and `/api/preview`) hosted on the website.

Typed request/response contracts live in `@studio/shared-types` and `@studio/api-client`.

---

## 1. Response Envelope & Error Codes

Every JSON response conforms to `ApiResponse<T>`:

```json
{ "ok": true, "data": { ... } }
```

```json
{
  "ok": false,
  "error": {
    "code": "validation_failed",
    "message": "Project cover image requires accessible alt text before publishing.",
    "requestId": "req_01J...",
    "details": [
      {
        "path": ["coverImage", "alt"],
        "message": "Accessible alt text is required on every published image"
      }
    ]
  }
}
```

| `ApiErrorCode`           | HTTP Status | Meaning                                                                          |
| :----------------------- | :---------: | :------------------------------------------------------------------------------- |
| `bad_request`            |     400     | Malformed JSON, query parameters or multipart payload                            |
| `validation_failed`      |     422     | Zod draft/publish schema or WCAG contrast check failed (`details` populated)     |
| `unauthenticated`        |     401     | Missing, expired or invalid Clerk session token / HMAC signature                 |
| `forbidden`              |     403     | Clerk user is not an active administrator or lacks `owner` role                  |
| `not_found`              |     404     | Requested document or published slug does not exist                              |
| `conflict`               |     409     | Duplicate slug or stale `expectedUpdatedAt` (optimistic concurrency conflict)    |
| `payload_too_large`      |     413     | Uploaded file exceeds `MAX_UPLOAD_BYTES` (10 MB)                                 |
| `unsupported_media_type` |     415     | File magic bytes are not JPEG, PNG, WebP or GIF                                  |
| `rate_limited`           |     429     | Rate limit exceeded (e.g. contact form IP bucket)                                |
| `upstream_failed`        |     502     | Upstream ImgBB API failed                                                        |
| `internal`               |     500     | Unexpected server error (logged with `requestId`; internal details never leaked) |

---

## 2. Public Endpoints (Unauthenticated; Published Snapshot Only)

When a valid HMAC `x-studio-preview-token` header is attached (from Next.js Draft Mode), read endpoints project `doc.draft` instead of `doc.published` and set `Cache-Control: private, no-store`.

| Method | Path                              | Query / Body                                                                  | Response `data`                                                                                  |
| :----- | :-------------------------------- | :---------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------- |
| `GET`  | `/public/site`                    | —                                                                             | `PublicSiteBundle` (`profile`, `settings`, `navigation`, `designTokens`)                         |
| `GET`  | `/public/profile`                 | —                                                                             | `ProfileContent \| null`                                                                         |
| `GET`  | `/public/settings`                | —                                                                             | `WebsiteSettingsContent \| null`                                                                 |
| `GET`  | `/public/design-tokens`           | —                                                                             | `DesignTokensContent \| null`                                                                    |
| `GET`  | `/public/navigation`              | —                                                                             | `NavigationContent \| null`                                                                      |
| `GET`  | `/public/projects`                | `PublicListQuery` (`cursor`, `limit`, `featured`, `category`)                 | `Page<PublishedItem<ProjectContent>>`                                                            |
| `GET`  | `/public/projects/:slug`          | —                                                                             | `PublicProjectDetail` (`project`, `category`, `next`)                                            |
| `GET`  | `/public/project-categories`      | —                                                                             | `PublishedItem<ProjectCategoryContent>[]` (visible & published)                                  |
| `GET`  | `/public/graphic-design`          | `PublicListQuery` (`cursor`, `limit`, `featured`)                             | `Page<PublishedItem<ArtworkContent>>`                                                            |
| `GET`  | `/public/graphic-design/:slug`    | —                                                                             | `PublishedItem<ArtworkContent>`                                                                  |
| `GET`  | `/public/photography`             | `PublicListQuery` (`cursor`, `limit`, `featured`, `category`, `collectionId`) | `Page<PublishedItem<PhotoContent>>`                                                              |
| `GET`  | `/public/photography-collections` | —                                                                             | `PublishedItem<PhotoCollectionContent>[]`                                                        |
| `GET`  | `/public/blog-posts`              | `PublicListQuery` (`cursor`, `limit`)                                         | `Page<PublishedItem<BlogPostContent>>`                                                           |
| `GET`  | `/public/blog-posts/:slug`        | —                                                                             | `PublishedItem<BlogPostContent>`                                                                 |
| `GET`  | `/public/skills`                  | —                                                                             | `PublishedItem<SkillContent>[]`                                                                  |
| `GET`  | `/public/experience`              | —                                                                             | `PublishedItem<ExperienceContent>[]`                                                             |
| `GET`  | `/public/education`               | —                                                                             | `PublishedItem<EducationContent>[]`                                                              |
| `POST` | `/public/contact`                 | `ContactSubmissionInput`                                                      | `{ received: true, id: string }` (rate-limited per salted IP hash; honeypot & fill-time checked) |

---

## 3. Protected Admin Endpoints (`Authorization: Bearer <Clerk JWT>`)

### 3.1 Session, Dashboard & Preview

| Method | Path               | Min Role | Purpose                                                                                                      |
| :----- | :----------------- | :------: | :----------------------------------------------------------------------------------------------------------- |
| `GET`  | `/admin/session`   | `editor` | Returns verified `AdminRecord` (`role`, `email`, `displayName`)                                              |
| `GET`  | `/admin/dashboard` | `editor` | Real Firestore status counts per collection, media count, unread contact messages and recent `activity_logs` |
| `POST` | `/admin/preview`   | `editor` | Body `{ path }`; returns short-lived signed `PreviewLink` (`url`, `expiresAt`)                               |

### 3.2 Generic Collection Resources

Available for `{segment}` in: `projects`, `project-categories`, `skills`, `experience`, `education`, `graphic-design`, `photography`, `photography-collections`, `blog-posts` (minimum role: `editor`).

| Method   | Path                             | Body / Query              | Description                                                                                  |
| :------- | :------------------------------- | :------------------------ | :------------------------------------------------------------------------------------------- |
| `GET`    | `/admin/{segment}`               | `AdminListQuery`          | Paginated list of `PublishableDocument<T>`                                                   |
| `POST`   | `/admin/{segment}`               | `CreateContentRequest<T>` | Create new draft document                                                                    |
| `POST`   | `/admin/{segment}/reorder`       | `ReorderRequest`          | Batch update `sortOrder`                                                                     |
| `GET`    | `/admin/{segment}/:id`           | —                         | Fetch full document (`draft` + `published` + metadata)                                       |
| `PATCH`  | `/admin/{segment}/:id`           | `UpdateDraftRequest<T>`   | Validate & save `draft` with `expectedUpdatedAt` concurrency check                           |
| `POST`   | `/admin/{segment}/:id/publish`   | `PublishRequest`          | Run publish validation, snapshot revision, update `published` & trigger website revalidation |
| `POST`   | `/admin/{segment}/:id/unpublish` | —                         | Revert `status` to `'draft'`, clear live projection & revalidate website                     |
| `POST`   | `/admin/{segment}/:id/archive`   | —                         | Move item to `'archived'` & revalidate if previously live                                    |
| `POST`   | `/admin/{segment}/:id/restore`   | —                         | Restore archived item to `'draft'`                                                           |
| `DELETE` | `/admin/{segment}/:id`           | —                         | Permanently delete non-published (`draft`/`archived`) document                               |
| `GET`    | `/admin/{segment}/:id/revisions` | —                         | List immutable publish snapshots                                                             |
| `POST`   | `/admin/{segment}/:id/revert`    | `RevertRequest`           | Copy selected revision snapshot back into `draft`                                            |

### 3.3 Singleton Resources

Available for `{singleton}` in: `profile` (`editor`), `website-settings` (`owner`), `design-tokens` (`owner`), `navigation` (`owner`).

- `GET /admin/{singleton}`
- `PATCH /admin/{singleton}` (`UpdateDraftRequest<T>`)
- `POST /admin/{singleton}/publish` (`PublishRequest`)
- `GET /admin/{singleton}/revisions`
- `POST /admin/{singleton}/revert` (`RevertRequest`)

### 3.4 Media Library & Contact Inbox (`editor`)

| Method   | Path                          | Purpose                                                                                           |
| :------- | :---------------------------- | :------------------------------------------------------------------------------------------------ |
| `GET`    | `/admin/media/capabilities`   | Active `MediaProviderCapabilities` (`provider`, `maxUploadBytes`, `supportsRemoteDelete`)         |
| `GET`    | `/admin/media`                | Paginated `MediaAsset` list (`category`, `search`, `cursor`, `limit`)                             |
| `POST`   | `/admin/media/upload`         | `multipart/form-data` (`file` + JSON `meta`: `MediaUploadMeta`) → ImgBB upload + Firestore record |
| `PATCH`  | `/admin/media/:id`            | Update `alt`, `caption`, `category`, `tags` and propagate `alt` to referencing drafts             |
| `DELETE` | `/admin/media/:id`            | Remove unused media record (`409 conflict` if still referenced by published content)              |
| `GET`    | `/admin/contact-messages`     | Paginated contact inbox (`status`, `cursor`, `limit`)                                             |
| `PATCH`  | `/admin/contact-messages/:id` | Update message status (`new`, `read`, `replied`, `archived`, `spam`)                              |
| `DELETE` | `/admin/contact-messages/:id` | Delete spam/archived contact submission                                                           |

---

## 4. Website Internal Webhooks (`apps/website`)

| Method | Path              | Authentication                                                            | Purpose                                                                         |
| :----- | :---------------- | :------------------------------------------------------------------------ | :------------------------------------------------------------------------------ |
| `POST` | `/api/revalidate` | `x-studio-signature`: HMAC-SHA256 of raw body using `REVALIDATION_SECRET` | Calls `revalidateTag(tag)` for each tag published by Cloud Functions            |
| `GET`  | `/api/preview`    | Query `token` signed with `PREVIEW_SECRET` (`exp` <= 15 min)              | Enables Next.js `draftMode()` cookie and redirects to validated internal `path` |
