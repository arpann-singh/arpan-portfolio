import { z } from 'zod';
import type {
  EmbedProvider,
  ExternalLink,
  ImageRef,
  SeoOverrides,
  VideoProvider,
} from '@studio/shared-types';

// Strip non-printable ASCII control chars (keeps \n and \t when multiline is true).
const SINGLE_LINE_CTRL_RE = /[\u0000-\u001F\u007F]/g;
const MULTI_LINE_CTRL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function cleanSingleLine(maxLength: number) {
  return z
    .string()
    .transform((v) => v.replace(SINGLE_LINE_CTRL_RE, ' ').trim())
    .pipe(z.string().max(maxLength));
}

export function requiredSingleLine(maxLength: number, label = 'Field') {
  return cleanSingleLine(maxLength).refine((v) => v.length > 0, {
    message: `${label} is required`,
  });
}

export function cleanMultiLine(maxLength: number) {
  return z
    .string()
    .transform((v) => v.replace(/\r\n/g, '\n').replace(MULTI_LINE_CTRL_RE, '').trim())
    .pipe(z.string().max(maxLength));
}

export function requiredMultiLine(maxLength: number, label = 'Field') {
  return cleanMultiLine(maxLength).refine((v) => v.length > 0, {
    message: `${label} is required`,
  });
}

export const documentIdSchema = z
  .string()
  .trim()
  .min(1, 'Document id is required')
  .max(128)
  .regex(
    /^[A-Za-z0-9_-]+$/,
    'Document id may only contain letters, digits, hyphens and underscores',
  );

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const publishSlugSchema = z
  .string()
  .trim()
  .min(1, 'Slug is required before publishing')
  .max(96, 'Slug must be at most 96 characters')
  .regex(SLUG_RE, 'Slug must be lowercase letters, numbers and single hyphens');

/** Allows an empty slug while saving a draft, while rejecting malformed non-empty slugs. */
export const draftSlugSchema = z
  .string()
  .trim()
  .max(96, 'Slug must be at most 96 characters')
  .refine((v) => v === '' || SLUG_RE.test(v), {
    message: 'Slug must be lowercase letters, numbers and single hyphens',
  });

export const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, 'Must be a 6-digit #RRGGBB hex colour')
  .transform((v) => v.toUpperCase());

export const yearMonthSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Must be formatted as YYYY-MM');

export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, 'Must be formatted as YYYY-MM-DD');

export const isoDateTimeSchema = z.iso.datetime({ offset: true });

export const httpsUrlSchema = z.url({ protocol: /^https$/ }).max(2048);

const ALLOWED_EMBED_HOSTS: Record<EmbedProvider, readonly string[]> = {
  figma: ['figma.com', 'www.figma.com'],
  framer: ['framer.website', 'framer.app', 'framer.com', 'www.framer.com'],
  protopie: ['cloud.protopie.io'],
  youtube: [
    'youtube.com',
    'www.youtube.com',
    'youtube-nocookie.com',
    'www.youtube-nocookie.com',
    'youtu.be',
  ],
  vimeo: ['vimeo.com', 'player.vimeo.com'],
  codepen: ['codepen.io'],
};

const ALLOWED_VIDEO_HOSTS: Record<Exclude<VideoProvider, 'mp4'>, readonly string[]> = {
  youtube: ALLOWED_EMBED_HOSTS.youtube,
  vimeo: ALLOWED_EMBED_HOSTS.vimeo,
};

function matchesAllowedHost(urlString: string, allowedHosts: readonly string[]): boolean {
  try {
    const parsed = new URL(urlString);
    if (parsed.protocol !== 'https:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    return allowedHosts.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
  } catch {
    return false;
  }
}

export function isAllowedEmbedUrl(provider: EmbedProvider, urlString: string): boolean {
  return matchesAllowedHost(urlString, ALLOWED_EMBED_HOSTS[provider]);
}

export function isAllowedVideoUrl(provider: VideoProvider, urlString: string): boolean {
  if (provider === 'mp4') {
    try {
      return new URL(urlString).protocol === 'https:';
    } catch {
      return false;
    }
  }
  return matchesAllowedHost(urlString, ALLOWED_VIDEO_HOSTS[provider]);
}

export const draftImageRefSchema: z.ZodType<ImageRef> = z.object({
  mediaId: documentIdSchema,
  url: httpsUrlSchema,
  thumbUrl: httpsUrlSchema.nullable(),
  width: z.number().int().positive().max(20000),
  height: z.number().int().positive().max(20000),
  alt: cleanSingleLine(240),
  blurDataUrl: z
    .string()
    .max(4096)
    .regex(
      /^data:image\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=]+$/,
      'Invalid blur placeholder data URI',
    )
    .nullable(),
});

export const publishImageRefSchema: z.ZodType<ImageRef> = draftImageRefSchema.refine(
  (img) => img.alt.trim().length > 0,
  {
    message: 'Accessible alt text is required on every published image',
    path: ['alt'],
  },
);

export const externalLinkSchema: z.ZodType<ExternalLink> = z.object({
  id: documentIdSchema,
  label: requiredSingleLine(80, 'Link label'),
  url: httpsUrlSchema,
});

export const draftSeoOverridesSchema: z.ZodType<SeoOverrides> = z.object({
  title: cleanSingleLine(120).nullable(),
  description: cleanSingleLine(320).nullable(),
  ogImage: draftImageRefSchema.nullable(),
  noIndex: z.boolean(),
});

export const publishSeoOverridesSchema: z.ZodType<SeoOverrides> = z.object({
  title: cleanSingleLine(120).nullable(),
  description: cleanSingleLine(320).nullable(),
  ogImage: publishImageRefSchema.nullable(),
  noIndex: z.boolean(),
});
