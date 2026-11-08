import {
  PortfolioApiError,
  UPLOAD_MAX_DIMENSION_PX,
  publishContentSchemas,
  publishSingletonSchemas,
  type ContentBlock,
  type ContentBlockType,
  type ContentCollection,
  type ContentCollectionMap,
  type SingletonKey,
  type SingletonMap,
  type ValidationIssue,
} from './contracts';

/** Converts an arbitrary title string into a valid URL-safe lowercase hyphenated slug. */
export function slugifyTitle(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 96);
}

/** Pure immutable array reorder helper used by section, block, and collection reorder UIs. */
export function moveItemInArray<T>(items: readonly T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    fromIndex >= items.length ||
    toIndex < 0 ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return [...items];
  }
  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  if (moved === undefined) {
    return [...items];
  }
  next.splice(toIndex, 0, moved);
  return next;
}

/**
 * Computes aspect-preserving target dimensions so camera/gallery images never exceed
 * `maxDimension` on their longest edge before upload.
 */
export function computeConstrainedDimensions(
  width: number,
  height: number,
  maxDimension: number = UPLOAD_MAX_DIMENSION_PX,
): { width: number; height: number; resized: boolean } {
  if (width <= 0 || height <= 0) {
    return { width: maxDimension, height: maxDimension, resized: false };
  }
  const longest = Math.max(width, height);
  if (longest <= maxDimension) {
    return { width: Math.round(width), height: Math.round(height), resized: false };
  }
  const scale = maxDimension / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
    resized: true,
  };
}

export function formatByteSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatRelativeTimestamp(iso: string | null, nowMs: number = Date.now()): string {
  if (!iso) {
    return 'Never';
  }
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) {
    return iso;
  }
  const diffSec = Math.max(0, Math.floor((nowMs - parsed) / 1000));
  if (diffSec < 60) {
    return 'Just now';
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return `${diffMin}m ago`;
  }
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) {
    return `${diffHr}h ago`;
  }
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) {
    return `${diffDay}d ago`;
  }
  return iso.slice(0, 10);
}

function makeBlockId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/** Creates an initialized empty block for any of the 10 case-study / journal block types. */
export function createDefaultBlock(type: ContentBlockType): ContentBlock {
  const id = makeBlockId(type);
  switch (type) {
    case 'heading':
      return { id, type: 'heading', level: 2, text: 'Section Heading', eyebrow: null };
    case 'paragraph':
      return { id, type: 'paragraph', text: '', variant: 'body' };
    case 'image':
      return {
        id,
        type: 'image',
        image: {
          mediaId: '',
          url: 'https://i.ibb.co/placeholder/select-image.png',
          thumbUrl: null,
          width: 1600,
          height: 1000,
          alt: '',
          blurDataUrl: null,
        },
        caption: null,
        layout: 'wide',
      };
    case 'gallery':
      return { id, type: 'gallery', layout: 'grid', images: [], caption: null };
    case 'video':
      return {
        id,
        type: 'video',
        provider: 'youtube',
        url: '',
        poster: null,
        caption: null,
        autoplayLoop: false,
      };
    case 'quote':
      return { id, type: 'quote', text: '', attribution: null };
    case 'stats':
      return {
        id,
        type: 'stats',
        items: [{ id: makeBlockId('stat'), value: '01', label: 'Key metric', note: null }],
      };
    case 'two-column':
      return {
        id,
        type: 'two-column',
        ratio: '1:1',
        left: [{ id: makeBlockId('p-left'), type: 'paragraph', text: '', variant: 'body' }],
        right: [{ id: makeBlockId('p-right'), type: 'paragraph', text: '', variant: 'body' }],
      };
    case 'full-width-media':
      return {
        id,
        type: 'full-width-media',
        media: {
          kind: 'image',
          image: {
            mediaId: '',
            url: 'https://i.ibb.co/placeholder/select-image.png',
            thumbUrl: null,
            width: 2400,
            height: 1350,
            alt: '',
            blurDataUrl: null,
          },
        },
        caption: null,
      };
    case 'embed':
      return {
        id,
        type: 'embed',
        provider: 'figma',
        url: '',
        title: 'Interactive prototype',
        aspectRatio: '16:9',
      };
  }
}

/** Concise one-line summary shown in mobile block cards before expanding. */
export function summarizeBlock(block: ContentBlock): string {
  switch (block.type) {
    case 'heading':
      return `H${block.level}: ${block.text || '(Untitled heading)'}`;
    case 'paragraph':
      return block.text.slice(0, 72) || '(Empty paragraph)';
    case 'image':
      return block.image.mediaId ? `Image • ${block.image.alt || 'No alt text'}` : '(Select image)';
    case 'gallery':
      return `${block.images.length} image(s) • ${block.layout}`;
    case 'video':
      return `${block.provider} • ${block.url || 'Unconfigured video URL'}`;
    case 'quote':
      return `“${block.text.slice(0, 56) || 'Empty quote'}”`;
    case 'stats':
      return `${block.items.length} metric item(s)`;
    case 'two-column':
      return `Columns (${block.ratio}) • ${block.left.length}L / ${block.right.length}R`;
    case 'full-width-media':
      return block.media.kind === 'image'
        ? block.media.image.mediaId
          ? `Full bleed image • ${block.media.image.alt || 'No alt text'}`
          : '(Select full-width image)'
        : `Full bleed video • ${block.media.provider}`;
    case 'embed':
      return `${block.provider} prototype • ${block.title || 'Untitled'}`;
  }
}

export interface PublishReadiness {
  ready: boolean;
  issues: ValidationIssue[];
}

/** Runs the exact backend `publishContentSchemas` check locally on device for instant UX feedback. */
export function checkContentPublishReadiness<C extends ContentCollection>(
  collection: C,
  draft: ContentCollectionMap[C],
): PublishReadiness {
  const schema = publishContentSchemas[collection];
  const parsed = schema.safeParse(draft);
  if (parsed.success) {
    return { ready: true, issues: [] };
  }
  return {
    ready: false,
    issues: parsed.error.issues.map((issue) => ({
      path: issue.path.filter((p): p is string | number => typeof p !== 'symbol'),
      message: issue.message,
    })),
  };
}

/** Runs the exact backend `publishSingletonSchemas` check locally on device (including WCAG contrast). */
export function checkSingletonPublishReadiness<K extends SingletonKey>(
  key: K,
  draft: SingletonMap[K],
): PublishReadiness {
  const schema = publishSingletonSchemas[key];
  const parsed = schema.safeParse(draft);
  if (parsed.success) {
    return { ready: true, issues: [] };
  }
  return {
    ready: false,
    issues: parsed.error.issues.map((issue) => ({
      path: issue.path.filter((p): p is string | number => typeof p !== 'symbol'),
      message: issue.message,
    })),
  };
}

export interface ClassifiedApiError {
  title: string;
  message: string;
  issues: ValidationIssue[];
  isConflict: boolean;
  isUnauthenticated: boolean;
  isForbidden: boolean;
}

export function classifyApiError(error: unknown): ClassifiedApiError {
  if (error instanceof PortfolioApiError) {
    return {
      title:
        error.code === 'conflict'
          ? 'Document Updated Elsewhere'
          : error.code === 'validation_failed'
            ? 'Validation Required'
            : error.code === 'forbidden'
              ? 'Insufficient Privileges'
              : 'Request Failed',
      message: error.message,
      issues: error.details ?? [],
      isConflict: error.code === 'conflict',
      isUnauthenticated: error.code === 'unauthenticated',
      isForbidden: error.code === 'forbidden',
    };
  }

  return {
    title: 'Network or Unexpected Error',
    message: error instanceof Error ? error.message : 'Unable to reach studio backend.',
    issues: [],
    isConflict: false,
    isUnauthenticated: false,
    isForbidden: false,
  };
}
