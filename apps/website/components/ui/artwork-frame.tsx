import Image from 'next/image';
import type { ImageRef } from '@studio/shared-types';
import { cn } from '@/lib/cn';

export type FrameAspect = 'intrinsic' | '4/5' | '16/10' | '16/9' | '3/2' | '1/1';

const ASPECT_RATIO_VALUES: Record<Exclude<FrameAspect, 'intrinsic'>, string> = {
  '4/5': '4 / 5',
  '16/10': '16 / 10',
  '16/9': '16 / 9',
  '3/2': '3 / 2',
  '1/1': '1 / 1',
};

export interface ArtworkFrameProps {
  image: ImageRef | null;
  /** Optional secondary image cross-faded on pointer hover (Selected Works cards). */
  hoverImage?: ImageRef | null;
  /** `intrinsic` preserves each artwork's exact `width / height` proportion. */
  aspect?: FrameAspect;
  sizes?: string;
  priority?: boolean;
  /** Shown inside the intentional placeholder frame when `image` is null (e.g. draft preview). */
  placeholderLabel?: string;
  className?: string;
}

/**
 * CLS-free editorial media frame backed by `next/image`.
 * Preserves original artwork proportions when `aspect="intrinsic"` and renders an
 * architectural composition frame rather than a broken image when unpopulated.
 */
function resolveLocalAssetUrl(url: string): string {
  if (url.startsWith('https://arpan.page/images/')) {
    return url.replace('https://arpan.page', '');
  }
  return url;
}

function isExternalCdnUrl(url: string): boolean {
  return url.startsWith('https://i.ibb.co/') || url.startsWith('https://ibb.co/');
}

export function ArtworkFrame({
  image,
  hoverImage,
  aspect = 'intrinsic',
  sizes = '(min-width: 1024px) 50vw, 100vw',
  priority = false,
  placeholderLabel = 'Artwork Frame',
  className,
}: ArtworkFrameProps) {
  const computedAspect =
    aspect === 'intrinsic'
      ? image && image.width > 0 && image.height > 0
        ? `${image.width} / ${image.height}`
        : '4 / 3'
      : ASPECT_RATIO_VALUES[aspect];

  if (!image) {
    return (
      <div
        style={{ aspectRatio: computedAspect }}
        className={cn(
          'relative w-full overflow-hidden border border-hairline bg-surface rounded-studio-md flex flex-col justify-between p-5 select-none',
          className,
        )}
      >
        <div className="flex items-center justify-between studio-type-mono uppercase text-ink-muted">
          <span>{placeholderLabel}</span>
          <span>{computedAspect.replace(/\s+/g, '')}</span>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-5 border border-dashed border-hairline/70 rounded-studio-sm"
        />
        <div className="studio-type-mono uppercase text-ink-muted/70">Awaiting Media</div>
      </div>
    );
  }

  const resolvedSrc = resolveLocalAssetUrl(image.url);
  const resolvedHoverSrc = hoverImage ? resolveLocalAssetUrl(hoverImage.url) : null;

  return (
    <div
      style={{ aspectRatio: computedAspect }}
      className={cn(
        'group/frame relative w-full overflow-hidden border border-hairline bg-surface rounded-studio-md',
        className,
      )}
    >
      <Image
        src={resolvedSrc}
        alt={image.alt}
        fill
        sizes={sizes}
        priority={priority}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        unoptimized={isExternalCdnUrl(resolvedSrc)}
        {...(image.blurDataUrl
          ? { placeholder: 'blur' as const, blurDataURL: image.blurDataUrl }
          : {})}
        className={cn(
          'object-cover transition-transform duration-500 ease-out group-hover/frame:scale-[1.02] motion-reduce:transition-none motion-reduce:transform-none',
          hoverImage && 'group-hover/frame:opacity-0 transition-opacity duration-300',
        )}
      />

      {hoverImage && resolvedHoverSrc ? (
        <Image
          src={resolvedHoverSrc}
          alt={hoverImage.alt || image.alt}
          fill
          sizes={sizes}
          loading="lazy"
          decoding="async"
          unoptimized={isExternalCdnUrl(resolvedHoverSrc)}
          aria-hidden="true"
          className="object-cover opacity-0 transition-opacity duration-300 group-hover/frame:opacity-100 motion-reduce:transition-none"
        />
      ) : null}
    </div>
  );
}
