import { z } from 'zod';
import { auditDesignTokensContrast } from '@studio/design-tokens';
import {
  ANIMATION_INTENSITIES,
  ARTWORK_KINDS,
  AVAILABILITY_STATUSES,
  BUTTON_VARIANT_IDS,
  CASE_STUDY_SECTION_KINDS,
  EMPLOYMENT_TYPES,
  HEADING_SCALE_IDS,
  HERO_ANIMATION_PRESETS,
  HERO_VISUALS,
  HOME_SECTION_IDS,
  PAGE_TRANSITION_PRESETS,
  PROJECT_ACCENTS,
  PROJECT_LAYOUTS,
  RADIUS_SCALE_IDS,
  REDUCED_MOTION_FALLBACKS,
  SECTION_LAYOUT_IDS,
  SITE_ROUTES,
  SKILL_GROUPS,
  SOCIAL_PLATFORMS,
  SPACING_SCALE_IDS,
  THEME_PRESET_IDS,
  TYPOGRAPHY_PRESET_IDS,
  type ArtworkContent,
  type BlogPostContent,
  type ContentCollection,
  type ContentCollectionMap,
  type DesignTokensContent,
  type EducationContent,
  type ExperienceContent,
  type NavigationContent,
  type PhotoCollectionContent,
  type PhotoContent,
  type ProfileContent,
  type ProjectCategoryContent,
  type ProjectContent,
  type SemanticColors,
  type SingletonKey,
  type SingletonMap,
  type SkillContent,
  type WebsiteSettingsContent,
} from '@studio/shared-types';
import { draftContentBlockSchema, publishContentBlockSchema } from './blocks.js';
import {
  cleanMultiLine,
  cleanSingleLine,
  documentIdSchema,
  draftImageRefSchema,
  draftSeoOverridesSchema,
  draftSlugSchema,
  externalLinkSchema,
  hexColorSchema,
  httpsUrlSchema,
  isoDateSchema,
  publishImageRefSchema,
  publishSeoOverridesSchema,
  publishSlugSchema,
  requiredMultiLine,
  requiredSingleLine,
  yearMonthSchema,
} from './primitives.js';

const tagListSchema = z.array(requiredSingleLine(48, 'Tag')).max(24);
const yearSchema = z.number().int().min(1970).max(2100);

/* -------------------------------------------------------------------------- */
/*                                 Collections                                */
/* -------------------------------------------------------------------------- */

function buildCategorySchema(mode: 'draft' | 'publish'): z.ZodType<ProjectCategoryContent> {
  return z.object({
    slug: mode === 'publish' ? publishSlugSchema : draftSlugSchema,
    name: mode === 'publish' ? requiredSingleLine(80, 'Category name') : cleanSingleLine(80),
    description: cleanMultiLine(400).nullable(),
    visible: z.boolean(),
  });
}

function buildProjectSchema(mode: 'draft' | 'publish'): z.ZodType<ProjectContent> {
  const imageSchema = mode === 'publish' ? publishImageRefSchema : draftImageRefSchema;
  const blockSchema = mode === 'publish' ? publishContentBlockSchema : draftContentBlockSchema;

  return z.object({
    slug: mode === 'publish' ? publishSlugSchema : draftSlugSchema,
    title: mode === 'publish' ? requiredSingleLine(140, 'Project title') : cleanSingleLine(140),
    subtitle: cleanSingleLine(200).nullable(),
    summary: mode === 'publish' ? requiredMultiLine(600, 'Project summary') : cleanMultiLine(600),
    categoryId: documentIdSchema.nullable(),
    tags: tagListSchema,
    coverImage: mode === 'publish' ? publishImageRefSchema : draftImageRefSchema.nullable(),
    hoverImage: imageSchema.nullable(),
    gallery: z.array(imageSchema).max(40),
    year: yearSchema.nullable(),
    duration: cleanSingleLine(80).nullable(),
    role: cleanSingleLine(120).nullable(),
    tools: z.array(requiredSingleLine(60, 'Tool')).max(32),
    client: cleanSingleLine(120).nullable(),
    links: z.array(externalLinkSchema).max(10),
    featured: z.boolean(),
    layout: z.enum(PROJECT_LAYOUTS),
    accent: z.enum(PROJECT_ACCENTS),
    sections: z
      .array(
        z.object({
          id: documentIdSchema,
          kind: z.enum(CASE_STUDY_SECTION_KINDS),
          title: cleanSingleLine(120).nullable(),
          blocks: z.array(blockSchema).max(60),
        }),
      )
      .max(24),
    nextProjectId: documentIdSchema.nullable(),
    seo: mode === 'publish' ? publishSeoOverridesSchema : draftSeoOverridesSchema,
  });
}

function buildArtworkSchema(mode: 'draft' | 'publish'): z.ZodType<ArtworkContent> {
  const imageSchema = mode === 'publish' ? publishImageRefSchema : draftImageRefSchema;
  return z.object({
    slug: mode === 'publish' ? publishSlugSchema : draftSlugSchema,
    title: mode === 'publish' ? requiredSingleLine(140, 'Artwork title') : cleanSingleLine(140),
    kind: z.enum(ARTWORK_KINDS),
    image: mode === 'publish' ? publishImageRefSchema : draftImageRefSchema.nullable(),
    additionalImages: z.array(imageSchema).max(16),
    year: yearSchema.nullable(),
    client: cleanSingleLine(120).nullable(),
    description: cleanMultiLine(1200).nullable(),
    tools: z.array(requiredSingleLine(60, 'Tool')).max(20),
    featured: z.boolean(),
    projectId: documentIdSchema.nullable(),
  });
}

const photoExifSchema = z.object({
  camera: cleanSingleLine(80).nullable(),
  lens: cleanSingleLine(80).nullable(),
  focalLength: cleanSingleLine(32).nullable(),
  aperture: cleanSingleLine(32).nullable(),
  shutterSpeed: cleanSingleLine(32).nullable(),
  iso: z.number().int().min(1).max(409600).nullable(),
});

function buildPhotoSchema(mode: 'draft' | 'publish'): z.ZodType<PhotoContent> {
  return z.object({
    title: cleanSingleLine(140).nullable(),
    caption: cleanMultiLine(600).nullable(),
    image: mode === 'publish' ? publishImageRefSchema : draftImageRefSchema.nullable(),
    category: cleanSingleLine(60).nullable(),
    collectionId: documentIdSchema.nullable(),
    location: cleanSingleLine(120).nullable(),
    takenOn: isoDateSchema.nullable(),
    exif: photoExifSchema,
    featured: z.boolean(),
  });
}

function buildPhotoCollectionSchema(mode: 'draft' | 'publish'): z.ZodType<PhotoCollectionContent> {
  return z.object({
    slug: mode === 'publish' ? publishSlugSchema : draftSlugSchema,
    title: mode === 'publish' ? requiredSingleLine(120, 'Collection title') : cleanSingleLine(120),
    description: cleanMultiLine(800).nullable(),
    coverImage: (mode === 'publish' ? publishImageRefSchema : draftImageRefSchema).nullable(),
    featured: z.boolean(),
  });
}

function buildBlogPostSchema(mode: 'draft' | 'publish'): z.ZodType<BlogPostContent> {
  const blockSchema = mode === 'publish' ? publishContentBlockSchema : draftContentBlockSchema;
  return z.object({
    slug: mode === 'publish' ? publishSlugSchema : draftSlugSchema,
    title: mode === 'publish' ? requiredSingleLine(160, 'Post title') : cleanSingleLine(160),
    excerpt: mode === 'publish' ? requiredMultiLine(480, 'Post excerpt') : cleanMultiLine(480),
    coverImage: (mode === 'publish' ? publishImageRefSchema : draftImageRefSchema).nullable(),
    body: z
      .array(blockSchema)
      .min(mode === 'publish' ? 1 : 0, 'A published post must contain at least one body block')
      .max(120),
    tags: tagListSchema,
    seo: mode === 'publish' ? publishSeoOverridesSchema : draftSeoOverridesSchema,
  });
}

function buildSkillSchema(mode: 'draft' | 'publish'): z.ZodType<SkillContent> {
  return z.object({
    name: mode === 'publish' ? requiredSingleLine(80, 'Skill name') : cleanSingleLine(80),
    group: z.enum(SKILL_GROUPS),
    kind: z.enum(['skill', 'tool']),
    description: cleanSingleLine(240).nullable(),
  });
}

function buildExperienceSchema(mode: 'draft' | 'publish'): z.ZodType<ExperienceContent> {
  return z
    .object({
      role: mode === 'publish' ? requiredSingleLine(120, 'Role') : cleanSingleLine(120),
      organization:
        mode === 'publish' ? requiredSingleLine(120, 'Organization') : cleanSingleLine(120),
      organizationUrl: httpsUrlSchema.nullable(),
      location: cleanSingleLine(100).nullable(),
      employmentType: z.enum(EMPLOYMENT_TYPES).nullable(),
      startDate: yearMonthSchema,
      endDate: yearMonthSchema.nullable(),
      summary: cleanMultiLine(1200).nullable(),
      highlights: z.array(requiredSingleLine(280, 'Highlight')).max(16),
    })
    .refine((v) => v.endDate === null || v.endDate >= v.startDate, {
      message: 'End date cannot precede start date',
      path: ['endDate'],
    });
}

function buildEducationSchema(mode: 'draft' | 'publish'): z.ZodType<EducationContent> {
  return z
    .object({
      institution:
        mode === 'publish' ? requiredSingleLine(140, 'Institution') : cleanSingleLine(140),
      qualification:
        mode === 'publish' ? requiredSingleLine(140, 'Qualification') : cleanSingleLine(140),
      field: cleanSingleLine(120).nullable(),
      location: cleanSingleLine(100).nullable(),
      startDate: yearMonthSchema,
      endDate: yearMonthSchema.nullable(),
      summary: cleanMultiLine(1000).nullable(),
    })
    .refine((v) => v.endDate === null || v.endDate >= v.startDate, {
      message: 'End date cannot precede start date',
      path: ['endDate'],
    });
}

/* -------------------------------------------------------------------------- */
/*                                  Singletons                                */
/* -------------------------------------------------------------------------- */

function buildProfileSchema(mode: 'draft' | 'publish'): z.ZodType<ProfileContent> {
  const imageSchema = mode === 'publish' ? publishImageRefSchema : draftImageRefSchema;
  const reqLine = mode === 'publish' ? requiredSingleLine : cleanSingleLine;
  const reqMulti = mode === 'publish' ? requiredMultiLine : cleanMultiLine;

  return z.object({
    displayName: reqLine(100, 'Display name'),
    roleTitle: reqLine(140, 'Role title'),
    shortBio: reqMulti(360, 'Short bio'),
    introduction: reqMulti(4000, 'Introduction'),
    philosophy: cleanMultiLine(4000).nullable(),
    professionalIdentity: cleanMultiLine(4000).nullable(),
    portrait: imageSchema.nullable(),
    location: cleanSingleLine(100).nullable(),
    publicEmail: z.email().max(160).nullable(),
    availability: z.object({
      status: z.enum(AVAILABILITY_STATUSES),
      message: cleanSingleLine(180).nullable(),
    }),
    interests: z.array(requiredSingleLine(80, 'Interest')).max(24),
    socialLinks: z
      .array(
        z.object({
          id: documentIdSchema,
          platform: z.enum(SOCIAL_PLATFORMS),
          label: requiredSingleLine(60, 'Social label'),
          url: httpsUrlSchema,
          visible: z.boolean(),
        }),
      )
      .max(16),
    resumeUrl: httpsUrlSchema.nullable(),
  });
}

const callToActionSchema = z.object({
  label: requiredSingleLine(48, 'CTA label'),
  route: z.enum(SITE_ROUTES),
});

function buildWebsiteSettingsSchema(mode: 'draft' | 'publish'): z.ZodType<WebsiteSettingsContent> {
  const imageSchema = mode === 'publish' ? publishImageRefSchema : draftImageRefSchema;
  const reqLine = mode === 'publish' ? requiredSingleLine : cleanSingleLine;
  const reqMulti = mode === 'publish' ? requiredMultiLine : cleanMultiLine;

  const heroSchema = z
    .object({
      eyebrow: cleanSingleLine(60),
      headline: reqLine(180, 'Hero headline'),
      emphasis: cleanSingleLine(80).nullable(),
      statement: reqMulti(420, 'Hero statement'),
      primaryCta: callToActionSchema,
      secondaryCta: callToActionSchema.nullable(),
      visual: z.enum(HERO_VISUALS),
      artwork: imageSchema.nullable(),
      dateStamp: cleanSingleLine(80).nullable().optional(),
      subcaption: cleanSingleLine(120).nullable().optional(),
      polaroidBadge: cleanSingleLine(60).nullable().optional(),
      availabilityText: cleanSingleLine(80).nullable().optional(),
      atelierEdition: cleanSingleLine(80).nullable().optional(),
      gridBadge: cleanSingleLine(80).nullable().optional(),
      headerAvailabilityBadge: cleanSingleLine(80).nullable().optional(),
    })
    .refine((h) => h.emphasis === null || h.emphasis === '' || h.headline.includes(h.emphasis), {
      message: 'Hero emphasis phrase must appear verbatim inside the hero headline',
      path: ['emphasis'],
    });

  return z
    .object({
      hero: heroSchema,
      disciplines: z
        .array(
          z.object({
            id: documentIdSchema,
            title: requiredSingleLine(80, 'Discipline title'),
            description: requiredMultiLine(320, 'Discipline description'),
          }),
        )
        .max(12),
      homeSections: z.array(
        z.object({
          id: z.enum(HOME_SECTION_IDS),
          visible: z.boolean(),
          eyebrow: cleanSingleLine(60).nullable(),
          title: cleanSingleLine(140).nullable(),
          description: cleanMultiLine(400).nullable(),
        }),
      ),
      featuredProjectIds: z.array(documentIdSchema).max(12),
      footer: z.object({
        statement: reqMulti(320, 'Footer statement'),
        copyrightName: reqLine(100, 'Copyright name'),
        showSocialLinks: z.boolean(),
        colophon: cleanSingleLine(200).nullable(),
      }),
      contact: z.object({
        formEnabled: z.boolean(),
        headline: reqLine(160, 'Contact headline'),
        collaborationCta: reqMulti(360, 'Collaboration CTA'),
        responseTimeNote: cleanSingleLine(140).nullable(),
      }),
      seo: z
        .object({
          siteName: reqLine(80, 'Site name'),
          titleTemplate: reqLine(100, 'Title template'),
          description: reqMulti(320, 'Default SEO description'),
          ogImage: imageSchema.nullable(),
          xHandle: z
            .string()
            .trim()
            .regex(/^@[A-Za-z0-9_]{1,15}$/, 'X handle must start with @')
            .nullable(),
        })
        .refine((seo) => mode === 'draft' || seo.titleTemplate.includes('%s'), {
          message: 'Title template must include "%s" placeholder for page titles',
          path: ['titleTemplate'],
        }),
      animation: z.object({
        threeDHero: z.boolean(),
        intensity: z.enum(ANIMATION_INTENSITIES),
        customCursor: z.boolean(),
        pageTransition: z.enum(PAGE_TRANSITION_PRESETS),
        heroAnimation: z.enum(HERO_ANIMATION_PRESETS),
        parallax: z.boolean(),
        reducedMotionFallback: z.enum(REDUCED_MOTION_FALLBACKS),
      }),
      arhym: z
        .object({
          androidUrl: cleanSingleLine(500),
          windowsUrl: cleanSingleLine(500),
          androidVersion: cleanSingleLine(60).nullable().optional(),
          windowsVersion: cleanSingleLine(60).nullable().optional(),
        })
        .optional(),
      elementOverrides: z.record(z.string(), z.string()).optional(),
      adminPinHash: z.string().nullable().optional(),
      adminPinSalt: z.string().nullable().optional(),
    })
    .superRefine((val, ctx) => {
      const seen = new Set<string>();
      for (const section of val.homeSections) {
        if (seen.has(section.id)) {
          ctx.addIssue({
            code: 'custom',
            path: ['homeSections'],
            message: `Duplicate homepage section id "${section.id}"`,
          });
        }
        seen.add(section.id);
      }
      if (mode === 'publish') {
        for (const requiredId of HOME_SECTION_IDS) {
          if (!seen.has(requiredId)) {
            ctx.addIssue({
              code: 'custom',
              path: ['homeSections'],
              message: `Homepage sections must include "${requiredId}" (set visible: false to hide it)`,
            });
          }
        }
      }
    });
}

const semanticColorsSchema: z.ZodType<SemanticColors> = z.object({
  background: hexColorSchema,
  surface: hexColorSchema,
  surfaceElevated: hexColorSchema,
  textPrimary: hexColorSchema,
  textSecondary: hexColorSchema,
  accent: hexColorSchema,
  accentSecondary: hexColorSchema,
  border: hexColorSchema,
});

function buildDesignTokensSchema(mode: 'draft' | 'publish'): z.ZodType<DesignTokensContent> {
  const base = z.object({
    basePreset: z.enum(THEME_PRESET_IDS),
    colors: z.object({
      dark: semanticColorsSchema,
      light: semanticColorsSchema,
    }),
    typography: z.enum(TYPOGRAPHY_PRESET_IDS),
    headingScale: z.enum(HEADING_SCALE_IDS),
    spacing: z.enum(SPACING_SCALE_IDS),
    radius: z.enum(RADIUS_SCALE_IDS),
    buttonVariant: z.enum(BUTTON_VARIANT_IDS),
    sectionLayout: z.enum(SECTION_LAYOUT_IDS),
  });

  if (mode === 'draft') {
    return base;
  }

  return base.superRefine((tokens, ctx) => {
    const findings = auditDesignTokensContrast(tokens.colors);
    for (const finding of findings) {
      if (finding.level === 'error') {
        ctx.addIssue({
          code: 'custom',
          path: ['colors', finding.mode, finding.foreground],
          message: `Insufficient WCAG contrast (${finding.ratio}:1 < ${finding.required}:1) for ${finding.foreground} on ${finding.background} in ${finding.mode} mode`,
        });
      }
    }
  });
}

function buildNavigationSchema(mode: 'draft' | 'publish'): z.ZodType<NavigationContent> {
  return z.object({
    items: z
      .array(
        z.object({
          id: documentIdSchema,
          label: requiredSingleLine(40, 'Navigation label'),
          target: z.discriminatedUnion('kind', [
            z.object({ kind: z.literal('route'), route: z.enum(SITE_ROUTES) }),
            z.object({ kind: z.literal('external'), url: httpsUrlSchema }),
          ]),
          visible: z.boolean(),
        }),
      )
      .min(mode === 'publish' ? 1 : 0, 'Published navigation must contain at least one item')
      .max(10),
    cta: callToActionSchema.nullable(),
  });
}

export type CollectionSchemaRegistry = {
  [C in ContentCollection]: z.ZodType<ContentCollectionMap[C]>;
};

export type SingletonSchemaRegistry = {
  [K in SingletonKey]: z.ZodType<SingletonMap[K]>;
};

export const draftContentSchemas: CollectionSchemaRegistry = {
  projects: buildProjectSchema('draft'),
  project_categories: buildCategorySchema('draft'),
  skills: buildSkillSchema('draft'),
  experience: buildExperienceSchema('draft'),
  education: buildEducationSchema('draft'),
  graphic_design: buildArtworkSchema('draft'),
  photography: buildPhotoSchema('draft'),
  photography_collections: buildPhotoCollectionSchema('draft'),
  blog_posts: buildBlogPostSchema('draft'),
};

export const publishContentSchemas: CollectionSchemaRegistry = {
  projects: buildProjectSchema('publish'),
  project_categories: buildCategorySchema('publish'),
  skills: buildSkillSchema('publish'),
  experience: buildExperienceSchema('publish'),
  education: buildEducationSchema('publish'),
  graphic_design: buildArtworkSchema('publish'),
  photography: buildPhotoSchema('publish'),
  photography_collections: buildPhotoCollectionSchema('publish'),
  blog_posts: buildBlogPostSchema('publish'),
};

export const draftSingletonSchemas: SingletonSchemaRegistry = {
  profile: buildProfileSchema('draft'),
  website_settings: buildWebsiteSettingsSchema('draft'),
  design_tokens: buildDesignTokensSchema('draft'),
  navigation: buildNavigationSchema('draft'),
};

export const publishSingletonSchemas: SingletonSchemaRegistry = {
  profile: buildProfileSchema('publish'),
  website_settings: buildWebsiteSettingsSchema('publish'),
  design_tokens: buildDesignTokensSchema('publish'),
  navigation: buildNavigationSchema('publish'),
};
