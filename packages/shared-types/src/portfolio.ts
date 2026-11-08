import type { ContentBlock } from './blocks.js';
import type { DocumentId, ExternalLink, IsoDate, SeoOverrides, Slug } from './common.js';
import type { ImageRef } from './media.js';

/* -------------------------------------------------------------------------- */
/*                               Project categories                           */
/* -------------------------------------------------------------------------- */

/** `project_categories/{categoryId}` — the admin controls visibility and order. */
export interface ProjectCategoryContent {
  slug: Slug;
  name: string;
  description: string | null;
  visible: boolean;
}

/**
 * Seed categories from the brief. Seeded once by the backend setup script; afterwards
 * they are ordinary documents the administrator can rename, hide, reorder or extend.
 */
export const DEFAULT_PROJECT_CATEGORIES: readonly Pick<ProjectCategoryContent, 'slug' | 'name'>[] =
  [
    { slug: 'ui-ux-design', name: 'UI/UX Design' },
    { slug: 'web-design', name: 'Web Design' },
    { slug: 'app-design', name: 'App Design' },
    { slug: 'graphic-design', name: 'Graphic Design' },
    { slug: 'branding', name: 'Branding' },
    { slug: 'creative-development', name: 'Creative Development' },
    { slug: 'photography', name: 'Photography' },
    { slug: 'experiments', name: 'Experiments' },
  ];

/* -------------------------------------------------------------------------- */
/*                                   Projects                                 */
/* -------------------------------------------------------------------------- */

export const CASE_STUDY_SECTION_KINDS = [
  'overview',
  'problem',
  'research',
  'objectives',
  'personas',
  'user-flows',
  'wireframes',
  'visual-design',
  'design-system',
  'prototype',
  'outcome',
  'custom',
] as const;
export type CaseStudySectionKind = (typeof CASE_STUDY_SECTION_KINDS)[number];

/**
 * A case study is an ordered list of optional sections, each made of ordered blocks.
 * No section is mandatory, so a poster series and a full UX case study share one model.
 */
export interface CaseStudySection {
  id: string;
  kind: CaseStudySectionKind;
  /** Display title; defaults to a label derived from `kind` when null. */
  title: string | null;
  blocks: ContentBlock[];
}

export const PROJECT_LAYOUTS = ['editorial', 'immersive', 'split', 'minimal'] as const;
/** Per-project presentation variant — distinct pages within one design system. */
export type ProjectLayout = (typeof PROJECT_LAYOUTS)[number];

export const PROJECT_ACCENTS = ['purple', 'coral', 'neutral'] as const;
export type ProjectAccent = (typeof PROJECT_ACCENTS)[number];

/** `projects/{projectId}` content (stored as `draft` and `published`). */
export interface ProjectContent {
  slug: Slug;
  title: string;
  subtitle: string | null;
  /** Short description used on cards, metadata and the case-study intro. */
  summary: string;
  categoryId: DocumentId | null;
  tags: string[];
  coverImage: ImageRef | null;
  /** Optional alternate image revealed on hover in the works grid. */
  hoverImage: ImageRef | null;
  gallery: ImageRef[];
  year: number | null;
  duration: string | null;
  role: string | null;
  tools: string[];
  client: string | null;
  links: ExternalLink[];
  featured: boolean;
  layout: ProjectLayout;
  accent: ProjectAccent;
  sections: CaseStudySection[];
  /** Explicit "next project"; when null the website follows `sortOrder`. */
  nextProjectId: DocumentId | null;
  seo: SeoOverrides;
}

/* -------------------------------------------------------------------------- */
/*                              Graphic design gallery                        */
/* -------------------------------------------------------------------------- */

export const ARTWORK_KINDS = [
  'poster',
  'event-branding',
  'social-media',
  'campaign',
  'typography',
  'logo',
  'brand-identity',
  'illustration',
  'composition',
] as const;
export type ArtworkKind = (typeof ARTWORK_KINDS)[number];

/** `graphic_design/{artworkId}` — rendered at its original aspect ratio. */
export interface ArtworkContent {
  slug: Slug;
  title: string;
  kind: ArtworkKind;
  image: ImageRef | null;
  additionalImages: ImageRef[];
  year: number | null;
  client: string | null;
  description: string | null;
  tools: string[];
  featured: boolean;
  /** Optional link to a related case study. */
  projectId: DocumentId | null;
}

/* -------------------------------------------------------------------------- */
/*                                  Photography                               */
/* -------------------------------------------------------------------------- */

export interface PhotoExif {
  camera: string | null;
  lens: string | null;
  focalLength: string | null;
  aperture: string | null;
  shutterSpeed: string | null;
  iso: number | null;
}

/** `photography/{imageId}` */
export interface PhotoContent {
  title: string | null;
  caption: string | null;
  image: ImageRef | null;
  /** Free-form category label managed in the admin app, e.g. "Street". */
  category: string | null;
  collectionId: DocumentId | null;
  location: string | null;
  takenOn: IsoDate | null;
  exif: PhotoExif;
  featured: boolean;
}

/** `photography_collections/{collectionId}` — curated, featured series of photographs. */
export interface PhotoCollectionContent {
  slug: Slug;
  title: string;
  description: string | null;
  coverImage: ImageRef | null;
  featured: boolean;
}

/* -------------------------------------------------------------------------- */
/*                                    Journal                                 */
/* -------------------------------------------------------------------------- */

/** `blog_posts/{postId}` — surfaced on the website as "Journal". */
export interface BlogPostContent {
  slug: Slug;
  title: string;
  excerpt: string;
  coverImage: ImageRef | null;
  body: ContentBlock[];
  tags: string[];
  seo: SeoOverrides;
}
