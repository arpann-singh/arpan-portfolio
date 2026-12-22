'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from 'lucide-react';
import type { ImageRef } from '@studio/shared-types';
import { TagChip } from '@/components/ui/tag-chip';

export interface LightboxSlide {
  id: string;
  image: ImageRef;
  title?: string | null | undefined;
  subtitle?: string | null | undefined;
  description?: string | null | undefined;
  specs?: ReadonlyArray<{ label: string; value: string }> | undefined;
  tags?: readonly string[] | undefined;
  relatedHref?: string | null | undefined;
  relatedLabel?: string | null | undefined;
}

export interface LightboxViewerProps {
  slides: readonly LightboxSlide[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
  ariaLabel?: string | undefined;
}

/**
 * Accessible fullscreen artwork & photography inspection modal with keyboard navigation
 * (`Escape`, `ArrowLeft`, `ArrowRight`), focus restoration, intrinsic aspect preservation,
 * and structured metadata / EXIF rail.
 */
export function LightboxViewer({
  slides,
  activeIndex,
  onClose,
  onChangeIndex,
  ariaLabel = 'Media lightbox viewer',
}: LightboxViewerProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const isOpen = activeIndex !== null && activeIndex >= 0 && activeIndex < slides.length;
  const slide = isOpen ? slides[activeIndex] : undefined;

  const goPrev = useCallback(() => {
    if (activeIndex === null || slides.length <= 1) {
      return;
    }
    onChangeIndex((activeIndex - 1 + slides.length) % slides.length);
  }, [activeIndex, onChangeIndex, slides.length]);

  const goNext = useCallback(() => {
    if (activeIndex === null || slides.length <= 1) {
      return;
    }
    onChangeIndex((activeIndex + 1) % slides.length);
  }, [activeIndex, onChangeIndex, slides.length]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        goNext();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus();
    };
  }, [isOpen, onClose, goPrev, goNext]);

  if (!isOpen || !slide || typeof document === 'undefined') {
    return null;
  }

  const counterText = `${String(activeIndex + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      className="fixed inset-0 z-50 flex flex-col bg-canvas/95 backdrop-blur-md"
    >
      {/* Top control bar */}
      <div className="flex items-center justify-between border-b border-hairline px-5 py-3.5 md:px-8">
        <div className="flex items-center gap-4 studio-type-mono uppercase text-ink-muted">
          <span className="text-accent font-medium">{counterText}</span>
          {slide.subtitle ? <span>{slide.subtitle}</span> : null}
        </div>

        <div className="flex items-center gap-2">
          {slides.length > 1 ? (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous item"
                className="inline-flex h-10 w-10 items-center justify-center rounded-studio-pill border border-hairline bg-surface text-ink hover:border-ink transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next item"
                className="inline-flex h-10 w-10 items-center justify-center rounded-studio-pill border border-hairline bg-surface text-ink hover:border-ink transition-colors cursor-pointer"
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </>
          ) : null}

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close viewer"
            className="inline-flex h-10 items-center gap-2 rounded-studio-pill border border-ink bg-ink px-4 studio-type-mono uppercase text-canvas hover:bg-accent hover:border-accent transition-colors cursor-pointer"
          >
            <span>Close</span>
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Main inspection stage + metadata drawer */}
      <div className="grid flex-1 min-h-0 grid-cols-1 lg:grid-cols-12">
        <div
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              onClose();
            }
          }}
          className="relative flex min-h-[52vh] lg:col-span-8 xl:col-span-9 items-center justify-center p-4 md:p-8"
        >
          <div className="relative h-full w-full max-h-[78vh]">
            <Image
              src={slide.image.url}
              alt={slide.image.alt}
              fill
              sizes="(min-width: 1024px) 72vw, 100vw"
              priority
              unoptimized={
                slide.image.url.startsWith('https://i.ibb.co/') ||
                slide.image.url.startsWith('https://ibb.co/')
              }
              {...(slide.image.blurDataUrl
                ? { placeholder: 'blur' as const, blurDataURL: slide.image.blurDataUrl }
                : {})}
              className="object-contain"
            />
          </div>
        </div>

        <aside className="flex flex-col justify-between gap-6 overflow-y-auto border-t lg:border-t-0 lg:border-l border-hairline bg-surface p-6 md:p-8 lg:col-span-4 xl:col-span-3">
          <div className="space-y-5">
            {slide.title ? (
              <h2 className="studio-type-h3 font-semibold text-ink">{slide.title}</h2>
            ) : null}
            {slide.description ? (
              <p className="studio-type-small text-ink-muted text-pretty">{slide.description}</p>
            ) : null}

            {slide.specs && slide.specs.length > 0 ? (
              <dl className="grid grid-cols-2 gap-4 border-y border-hairline py-4">
                {slide.specs.map((spec) => (
                  <div key={spec.label} className="space-y-1">
                    <dt className="studio-type-mono uppercase text-ink-muted">{spec.label}</dt>
                    <dd className="studio-type-small font-medium text-ink">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}

            {slide.tags && slide.tags.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {slide.tags.map((tag) => (
                  <TagChip key={tag}>{tag}</TagChip>
                ))}
              </div>
            ) : null}
          </div>

          <div className="space-y-4 pt-2">
            {slide.relatedHref ? (
              <Link
                href={slide.relatedHref}
                onClick={onClose}
                className="inline-flex items-center gap-2 studio-type-mono uppercase text-accent hover:underline underline-offset-4"
              >
                <span>{slide.relatedLabel ?? 'View Related Case Study'}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : null}
            <p className="studio-type-mono uppercase text-ink-muted/75">
              Use ← → keys to navigate · Esc to close
            </p>
          </div>
        </aside>
      </div>
    </div>,
    document.body,
  );
}
