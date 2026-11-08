import type { ImageRef } from './media.js';

/**
 * Flexible, orderable content blocks used by case studies and journal posts.
 *
 * Text fields accept a deliberately small inline syntax — `**bold**`, `_italic_` and
 * `[label](https://url)` — rendered by a safe parser. Raw HTML is never accepted or rendered.
 */

export const CONTENT_BLOCK_TYPES = [
  'heading',
  'paragraph',
  'image',
  'gallery',
  'video',
  'quote',
  'stats',
  'two-column',
  'full-width-media',
  'embed',
] as const;
export type ContentBlockType = (typeof CONTENT_BLOCK_TYPES)[number];

export const VIDEO_PROVIDERS = ['youtube', 'vimeo', 'mp4'] as const;
export type VideoProvider = (typeof VIDEO_PROVIDERS)[number];

/** Embeds are limited to vetted prototype/video hosts; the URL host is validated server-side. */
export const EMBED_PROVIDERS = [
  'figma',
  'framer',
  'protopie',
  'youtube',
  'vimeo',
  'codepen',
] as const;
export type EmbedProvider = (typeof EMBED_PROVIDERS)[number];

export const EMBED_ASPECT_RATIOS = ['16:9', '4:3', '1:1', '9:16', 'device'] as const;
export type EmbedAspectRatio = (typeof EMBED_ASPECT_RATIOS)[number];

interface BlockBase {
  /** Stable client-generated id, used as React key and for reordering. */
  id: string;
}

export interface HeadingBlock extends BlockBase {
  type: 'heading';
  level: 2 | 3 | 4;
  text: string;
  /** Short mono label rendered above the heading, e.g. "01 — Research". */
  eyebrow: string | null;
}

export interface ParagraphBlock extends BlockBase {
  type: 'paragraph';
  text: string;
  /** Editorial lead paragraphs render larger, in the serif face. */
  variant: 'body' | 'lead';
}

export interface ImageBlock extends BlockBase {
  type: 'image';
  image: ImageRef;
  caption: string | null;
  layout: 'inline' | 'wide' | 'full';
}

export interface GalleryBlock extends BlockBase {
  type: 'gallery';
  images: ImageRef[];
  layout: 'grid' | 'masonry' | 'carousel';
  caption: string | null;
}

export interface VideoBlock extends BlockBase {
  type: 'video';
  provider: VideoProvider;
  url: string;
  poster: ImageRef | null;
  caption: string | null;
  /** Only honoured for `mp4`; always muted, and disabled under reduced motion. */
  autoplayLoop: boolean;
}

export interface QuoteBlock extends BlockBase {
  type: 'quote';
  text: string;
  attribution: string | null;
}

export interface StatItem {
  id: string;
  value: string;
  label: string;
  note: string | null;
}

export interface StatsBlock extends BlockBase {
  type: 'stats';
  items: StatItem[];
}

/** Blocks allowed inside a column (no nesting of layout blocks). */
export type ColumnBlock = HeadingBlock | ParagraphBlock | ImageBlock | QuoteBlock;

export interface TwoColumnBlock extends BlockBase {
  type: 'two-column';
  ratio: '1:1' | '1:2' | '2:1';
  left: ColumnBlock[];
  right: ColumnBlock[];
}

export type FullWidthMedia =
  | { kind: 'image'; image: ImageRef }
  | { kind: 'video'; provider: VideoProvider; url: string; poster: ImageRef | null };

export interface FullWidthMediaBlock extends BlockBase {
  type: 'full-width-media';
  media: FullWidthMedia;
  caption: string | null;
}

export interface EmbedBlock extends BlockBase {
  type: 'embed';
  provider: EmbedProvider;
  url: string;
  title: string;
  aspectRatio: EmbedAspectRatio;
}

export type ContentBlock =
  | HeadingBlock
  | ParagraphBlock
  | ImageBlock
  | GalleryBlock
  | VideoBlock
  | QuoteBlock
  | StatsBlock
  | TwoColumnBlock
  | FullWidthMediaBlock
  | EmbedBlock;
