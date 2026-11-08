import { z } from 'zod';
import {
  EMBED_ASPECT_RATIOS,
  EMBED_PROVIDERS,
  VIDEO_PROVIDERS,
  type ColumnBlock,
  type ContentBlock,
} from '@studio/shared-types';
import {
  cleanMultiLine,
  cleanSingleLine,
  documentIdSchema,
  draftImageRefSchema,
  httpsUrlSchema,
  isAllowedEmbedUrl,
  isAllowedVideoUrl,
  publishImageRefSchema,
  requiredMultiLine,
  requiredSingleLine,
} from './primitives.js';

function buildBlockSchemas(mode: 'draft' | 'publish') {
  const imageSchema = mode === 'publish' ? publishImageRefSchema : draftImageRefSchema;
  const textReq = mode === 'publish' ? requiredMultiLine : cleanMultiLine;
  const lineReq = mode === 'publish' ? requiredSingleLine : cleanSingleLine;

  const headingBlock = z.object({
    id: documentIdSchema,
    type: z.literal('heading'),
    level: z.union([z.literal(2), z.literal(3), z.literal(4)]),
    text: lineReq(200, 'Heading text'),
    eyebrow: cleanSingleLine(60).nullable(),
  });

  const paragraphBlock = z.object({
    id: documentIdSchema,
    type: z.literal('paragraph'),
    text: textReq(12000, 'Paragraph text'),
    variant: z.enum(['body', 'lead']),
  });

  const imageBlock = z.object({
    id: documentIdSchema,
    type: z.literal('image'),
    image: imageSchema,
    caption: cleanSingleLine(280).nullable(),
    layout: z.enum(['inline', 'wide', 'full']),
  });

  const quoteBlock = z.object({
    id: documentIdSchema,
    type: z.literal('quote'),
    text: textReq(1200, 'Quote text'),
    attribution: cleanSingleLine(140).nullable(),
  });

  const columnBlockSchema: z.ZodType<ColumnBlock> = z.discriminatedUnion('type', [
    headingBlock,
    paragraphBlock,
    imageBlock,
    quoteBlock,
  ]);

  const galleryBlock = z.object({
    id: documentIdSchema,
    type: z.literal('gallery'),
    images: z
      .array(imageSchema)
      .min(mode === 'publish' ? 1 : 0, 'Gallery block requires at least one image')
      .max(24),
    layout: z.enum(['grid', 'masonry', 'carousel']),
    caption: cleanSingleLine(280).nullable(),
  });

  const videoBlock = z
    .object({
      id: documentIdSchema,
      type: z.literal('video'),
      provider: z.enum(VIDEO_PROVIDERS),
      url: httpsUrlSchema,
      poster: imageSchema.nullable(),
      caption: cleanSingleLine(280).nullable(),
      autoplayLoop: z.boolean(),
    })
    .refine((val) => isAllowedVideoUrl(val.provider, val.url), {
      message: 'Video URL does not match the selected video provider',
      path: ['url'],
    });

  const statsBlock = z.object({
    id: documentIdSchema,
    type: z.literal('stats'),
    items: z
      .array(
        z.object({
          id: documentIdSchema,
          value: lineReq(40, 'Stat value'),
          label: lineReq(80, 'Stat label'),
          note: cleanSingleLine(140).nullable(),
        }),
      )
      .min(mode === 'publish' ? 1 : 0, 'Stats block requires at least one metric')
      .max(6),
  });

  const twoColumnBlock = z.object({
    id: documentIdSchema,
    type: z.literal('two-column'),
    ratio: z.enum(['1:1', '1:2', '2:1']),
    left: z.array(columnBlockSchema).max(12),
    right: z.array(columnBlockSchema).max(12),
  });

  const fullWidthMediaBlock = z.object({
    id: documentIdSchema,
    type: z.literal('full-width-media'),
    media: z.discriminatedUnion('kind', [
      z.object({
        kind: z.literal('image'),
        image: imageSchema,
      }),
      z
        .object({
          kind: z.literal('video'),
          provider: z.enum(VIDEO_PROVIDERS),
          url: httpsUrlSchema,
          poster: imageSchema.nullable(),
        })
        .refine((val) => isAllowedVideoUrl(val.provider, val.url), {
          message: 'Video URL does not match the selected video provider',
          path: ['url'],
        }),
    ]),
    caption: cleanSingleLine(280).nullable(),
  });

  const embedBlock = z
    .object({
      id: documentIdSchema,
      type: z.literal('embed'),
      provider: z.enum(EMBED_PROVIDERS),
      url: httpsUrlSchema,
      title: lineReq(140, 'Embed title'),
      aspectRatio: z.enum(EMBED_ASPECT_RATIOS),
    })
    .refine((val) => isAllowedEmbedUrl(val.provider, val.url), {
      message: 'Embed URL hostname is not permitted for the selected provider',
      path: ['url'],
    });

  const contentBlockSchema: z.ZodType<ContentBlock> = z.discriminatedUnion('type', [
    headingBlock,
    paragraphBlock,
    imageBlock,
    galleryBlock,
    videoBlock,
    quoteBlock,
    statsBlock,
    twoColumnBlock,
    fullWidthMediaBlock,
    embedBlock,
  ]);

  return contentBlockSchema;
}

export const draftContentBlockSchema = buildBlockSchemas('draft');
export const publishContentBlockSchema = buildBlockSchemas('publish');
