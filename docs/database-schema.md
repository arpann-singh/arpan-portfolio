# Firestore Database Schema

All collections reside in Cloud Firestore and are accessed **exclusively** through the Firebase Admin SDK inside Cloud Functions (`firebase/firestore.rules` denies all direct client reads and writes).

## 1. Cross-Cutting Conventions

- **No `undefined` values**: Optional absent fields are stored as `null`.
- **Timestamps**: Stored as native Firestore `Timestamp` values in the database; serialised to UTC ISO-8601 strings (`IsoDateTime`) across the HTTP boundary.
- **Publishable Collection Envelope (`PublishableDocument<T>`)**:
  ```ts
  {
    id: string;
    sortOrder: number;
    status: 'draft' | 'published' | 'archived';
    publishedAt: Timestamp | null;
    publishedRevision: number;
    hasUnpublishedChanges: boolean;
    draft: T;
    published: T | null;
    createdAt: Timestamp;
    updatedAt: Timestamp;
    createdBy: string; // Clerk user id
    updatedBy: string; // Clerk user id
  }
  ```
- **Publishable Singleton Envelope (`PublishableSingleton<T>`)**: Same fields without `sortOrder`, stored at fixed document IDs (`profile/main`, `website_settings/global`, `design_tokens/global`, `navigation/global`).
- **Revision History Subcollection (`{collection}/{docId}/revisions/{revision}`)**:
  Immutable `RevisionDocument<T>` written on every publish (`revision`, `snapshot`, `publishedAt`, `publishedBy`, `note`), enabling safe rollback to any prior published version.

---

## 2. Collections Reference

| Path                                     | Envelope / Model                               | Purpose                                                                                                                                                                            |
| :--------------------------------------- | :--------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `admins/{clerkUserId}`                   | `AdminRecord`                                  | Server-controlled administrator allowlist (`role: 'owner' \| 'editor'`, `active`, `email`, `lastSeenAt`). Never writable via HTTP API.                                             |
| `profile/main`                           | `PublishableSingleton<ProfileContent>`         | Owner identity, bio, philosophy, availability status, portrait `ImageRef`, public email and social links.                                                                          |
| `website_settings/global`                | `PublishableSingleton<WebsiteSettingsContent>` | Hero copy/visual mode, disciplines, ordered `homeSections` visibility/titles, featured projects, footer, contact copy, SEO defaults and preset `AnimationSettings`.                |
| `design_tokens/global`                   | `PublishableSingleton<DesignTokensContent>`    | Dual-mode (`dark` / `light`) `SemanticColors`, typography preset, heading fluid scale, spacing, radius, button variant and section layout.                                         |
| `navigation/global`                      | `PublishableSingleton<NavigationContent>`      | Ordered header/drawer navigation items and optional primary CTA.                                                                                                                   |
| `projects/{projectId}`                   | `PublishableDocument<ProjectContent>`          | Portfolio projects and modular case studies (`slug`, `coverImage`, `hoverImage`, `gallery`, metadata, layout/accent variant and ordered `CaseStudySection[]` of `ContentBlock[]`). |
| `project_categories/{categoryId}`        | `PublishableDocument<ProjectCategoryContent>`  | Filterable work categories (`slug`, `name`, `description`, `visible`).                                                                                                             |
| `graphic_design/{artworkId}`             | `PublishableDocument<ArtworkContent>`          | Posters, brand identities, typography experiments and illustrations preserving intrinsic aspect ratios (`image.width` / `image.height`).                                           |
| `photography/{imageId}`                  | `PublishableDocument<PhotoContent>`            | Editorial photography items with `category`, `collectionId`, `location`, `takenOn` and `exif` metadata.                                                                            |
| `photography_collections/{collectionId}` | `PublishableDocument<PhotoCollectionContent>`  | Curated photography series (`slug`, `title`, `description`, `coverImage`, `featured`).                                                                                             |
| `blog_posts/{postId}`                    | `PublishableDocument<BlogPostContent>`         | Journal essays composed with `ContentBlock[]` (`slug`, `title`, `excerpt`, `coverImage`, `body`, `tags`, `seo`).                                                                   |
| `skills/{skillId}`                       | `PublishableDocument<SkillContent>`            | Disciplines and tools grouped by `SkillGroup` (intentionally without arbitrary percentage bars).                                                                                   |
| `experience/{experienceId}`              | `PublishableDocument<ExperienceContent>`       | Chronological roles (`startDate`, `endDate`, `organization`, `employmentType`, `highlights`).                                                                                      |
| `education/{educationId}`                | `PublishableDocument<EducationContent>`        | Academic credentials (`institution`, `qualification`, `field`, `startDate`, `endDate`).                                                                                            |
| `media/{mediaId}`                        | `MediaAssetRecord`                             | Uploaded asset metadata, dimensions, `alt`, `caption`, `category`, `usage` back-references and server-only `providerDeleteUrl`.                                                    |
| `contact_messages/{messageId}`           | `ContactMessageRecord`                         | Validated contact inquiries (`status`, `inquiryType`, plus server-only salted `ipHash` and `userAgent`).                                                                           |
| `activity_logs/{logId}`                  | `ActivityLog`                                  | Append-only audit log of administrative creates, edits, publishes, rollbacks, reorders and media operations.                                                                       |
| `rate_limits/{bucketKey}`                | `{ count, windowStart, expiresAt }`            | Ephemeral server-side sliding/fixed-window counters for `POST /public/contact` and write endpoints.                                                                                |

---

## 3. Denormalised `ImageRef` Strategy

Content documents embed `ImageRef` objects (`{ mediaId, url, thumbUrl, width, height, alt, blurDataUrl }`) rather than bare foreign keys:

- Public website reads require **zero joins** against `media/{mediaId}` and always know exact intrinsic `width` and `height` to prevent Cumulative Layout Shift (CLS).
- `media/{mediaId}.usage` tracks referencing `{ collection, documentId }` pairs so metadata updates (`alt` changes or image replacements) can propagate deterministically.

---

## 4. Composite Indexes

Defined in [`firebase/firestore.indexes.json`](../firebase/firestore.indexes.json) covering:

- `(status ASC, sortOrder ASC)` across all ordered portfolio collections.
- `(status ASC, published.featured ASC, sortOrder ASC)` for homepage featured works and graphic design highlights.
- `(status ASC, published.categoryId ASC, sortOrder ASC)` for category-filtered works.
- `(status ASC, published.category ASC, sortOrder ASC)` and `(status ASC, published.collectionId ASC, sortOrder ASC)` for photography filtering.
- `(status ASC, publishedAt DESC)` for journal listings.
- `(category ASC, createdAt DESC)` on `media`, `(status ASC, createdAt DESC)` on `contact_messages` and `(target.collection ASC, createdAt DESC)` on `activity_logs`.
