'use client';

import { useState } from 'react';
import { ExternalLink as ExternalLinkIcon } from 'lucide-react';
import type {
  ColumnBlock,
  ContentBlock,
  EmbedAspectRatio,
  ImageRef,
  VideoProvider,
} from '@studio/shared-types';
import { ParallaxMedia } from '@/animations/parallax-media';
import { ScopedLenisStrip } from '@/animations/scoped-lenis-panel';
import { EditorialGrid, GridCell } from '@/components/layout/editorial-grid';
import {
  ArtworkFrame,
  Eyebrow,
  FormattedText,
  Heading,
  LightboxViewer,
  SurfacePanel,
  TagChip,
  type LightboxSlide,
} from '@/components/ui';
import { useMotionSettings } from '@/hooks/use-motion-settings';
import { cn } from '@/lib/cn';

const EMBED_ASPECT_CSS: Record<EmbedAspectRatio, string> = {
  '16:9': '16 / 9',
  '4:3': '4 / 3',
  '1:1': '1 / 1',
  '9:16': '9 / 16',
  device: '10 / 19.5',
};

function toEmbedVideoUrl(provider: VideoProvider, rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (provider === 'youtube') {
      if (parsed.hostname.includes('youtu.be')) {
        const id = parsed.pathname.replace(/^\/+/, '').split('/')[0];
        if (id) {
          return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`;
        }
      }
      const v = parsed.searchParams.get('v');
      if (v) {
        return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v)}`;
      }
    }
    if (provider === 'vimeo' && parsed.hostname === 'vimeo.com') {
      const id = parsed.pathname.replace(/^\/+/, '').split('/')[0];
      if (id && /^\d+$/.test(id)) {
        return `https://player.vimeo.com/video/${id}`;
      }
    }
  } catch {
    return rawUrl;
  }
  return rawUrl;
}

function VideoPlayer({
  provider,
  url,
  poster,
  autoplayLoop,
  title,
}: {
  provider: VideoProvider;
  url: string;
  poster: ImageRef | null;
  autoplayLoop: boolean;
  title: string;
}) {
  const { reducedMotion } = useMotionSettings();
  const shouldAutoplay = provider === 'mp4' && autoplayLoop && !reducedMotion;

  if (provider === 'mp4') {
    return (
      <div className="relative aspect-video w-full overflow-hidden rounded-studio-md border border-hairline bg-surface">
        <video
          src={url}
          poster={poster?.url}
          controls={!shouldAutoplay}
          autoPlay={shouldAutoplay}
          loop={shouldAutoplay}
          muted={shouldAutoplay}
          playsInline
          preload="metadata"
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  const embedUrl = toEmbedVideoUrl(provider, url);
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-studio-md border border-hairline bg-surface">
      <iframe
        src={embedUrl}
        title={title}
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        sandbox="allow-scripts allow-same-origin allow-presentation"
        allow="fullscreen; picture-in-picture"
        className="h-full w-full border-0"
      />
    </div>
  );
}

function ColumnBlockItem({
  block,
  onInspectImage,
}: {
  block: ColumnBlock;
  onInspectImage: (image: ImageRef, caption: string | null) => void;
}) {
  switch (block.type) {
    case 'heading': {
      const tag = block.level === 2 ? 'h2' : block.level === 3 ? 'h3' : 'h4';
      return (
        <div className="space-y-2">
          {block.eyebrow ? <Eyebrow>{block.eyebrow}</Eyebrow> : null}
          <Heading as={tag} size={tag}>
            {block.text}
          </Heading>
        </div>
      );
    }
    case 'paragraph':
      return <FormattedText text={block.text} variant={block.variant} />;
    case 'image':
      return (
        <figure className="space-y-2.5">
          <button
            type="button"
            onClick={() => onInspectImage(block.image, block.caption)}
            data-cursor-label="INSPECT"
            className="block w-full text-left cursor-pointer"
          >
            <ArtworkFrame image={block.image} aspect="intrinsic" />
          </button>
          {block.caption ? (
            <figcaption className="studio-type-mono uppercase text-ink-muted">
              {block.caption}
            </figcaption>
          ) : null}
        </figure>
      );
    case 'quote':
      return (
        <blockquote className="border-l-2 border-accent pl-5 py-1 space-y-3">
          <p className="studio-type-lead italic text-ink">“{block.text}”</p>
          {block.attribution ? (
            <footer className="studio-type-mono uppercase text-ink-muted">
              — {block.attribution}
            </footer>
          ) : null}
        </blockquote>
      );
  }
}

export interface ContentBlockRendererProps {
  blocks: readonly ContentBlock[];
  className?: string | undefined;
}

/**
 * Renders all 10 structured CMS content block kinds (`heading`, `paragraph`, `image`,
 * `gallery`, `video`, `quote`, `stats`, `two-column`, `full-width-media`, `embed`)
 * with zero raw HTML injection and interactive lightbox inspection.
 */
export function ContentBlockRenderer({ blocks, className }: ContentBlockRendererProps) {
  const [lightboxState, setLightboxState] = useState<{
    slides: LightboxSlide[];
    index: number;
  } | null>(null);

  if (blocks.length === 0) {
    return null;
  }

  const openSingleImage = (image: ImageRef, caption: string | null) => {
    setLightboxState({
      slides: [
        {
          id: image.mediaId,
          image,
          title: image.alt,
          description: caption,
        },
      ],
      index: 0,
    });
  };

  return (
    <>
      <div className={cn('space-y-10 md:space-y-14', className)}>
        {blocks.map((block) => {
          switch (block.type) {
            case 'heading': {
              const tag = block.level === 2 ? 'h2' : block.level === 3 ? 'h3' : 'h4';
              return (
                <div key={block.id} className="space-y-3 pt-2">
                  {block.eyebrow ? <Eyebrow withRule>{block.eyebrow}</Eyebrow> : null}
                  <Heading as={tag} size={tag}>
                    {block.text}
                  </Heading>
                </div>
              );
            }

            case 'paragraph':
              return <FormattedText key={block.id} text={block.text} variant={block.variant} />;

            case 'image': {
              const frameNode = (
                <button
                  type="button"
                  onClick={() => openSingleImage(block.image, block.caption)}
                  data-cursor-label="INSPECT"
                  className="block w-full text-left cursor-pointer"
                >
                  <ArtworkFrame
                    image={block.image}
                    aspect="intrinsic"
                    sizes={
                      block.layout === 'inline'
                        ? '(min-width: 1024px) 58vw, 100vw'
                        : '(min-width: 1024px) 88vw, 100vw'
                    }
                  />
                </button>
              );

              return (
                <figure
                  key={block.id}
                  className={cn('space-y-3', block.layout === 'inline' && 'max-w-3xl')}
                >
                  {block.layout === 'full' ? <ParallaxMedia>{frameNode}</ParallaxMedia> : frameNode}
                  {block.caption ? (
                    <figcaption className="studio-type-mono uppercase text-ink-muted">
                      {block.caption}
                    </figcaption>
                  ) : null}
                </figure>
              );
            }

            case 'gallery': {
              const gallerySlides: LightboxSlide[] = block.images.map((img, idx) => ({
                id: `${block.id}-${idx}`,
                image: img,
                title: img.alt,
                description: block.caption,
              }));

              if (block.layout === 'carousel') {
                return (
                  <figure key={block.id} className="space-y-3">
                    <ScopedLenisStrip ariaLabel={block.caption ?? 'Image gallery carousel'}>
                      {block.images.map((img, idx) => (
                        <button
                          key={`${img.mediaId}-${idx}`}
                          type="button"
                          onClick={() => setLightboxState({ slides: gallerySlides, index: idx })}
                          data-cursor-label="EXPAND"
                          className="w-[min(78vw,520px)] shrink-0 text-left cursor-pointer"
                        >
                          <ArtworkFrame
                            image={img}
                            aspect="16/10"
                            sizes="(min-width: 1024px) 45vw, 80vw"
                          />
                        </button>
                      ))}
                    </ScopedLenisStrip>
                    {block.caption ? (
                      <figcaption className="studio-type-mono uppercase text-ink-muted">
                        {block.caption}
                      </figcaption>
                    ) : null}
                  </figure>
                );
              }

              if (block.layout === 'masonry') {
                return (
                  <figure key={block.id} className="space-y-3">
                    <div className="columns-1 sm:columns-2 gap-5 space-y-5">
                      {block.images.map((img, idx) => (
                        <button
                          key={`${img.mediaId}-${idx}`}
                          type="button"
                          onClick={() => setLightboxState({ slides: gallerySlides, index: idx })}
                          data-cursor-label="EXPAND"
                          className="block w-full break-inside-avoid text-left cursor-pointer"
                        >
                          <ArtworkFrame
                            image={img}
                            aspect="intrinsic"
                            sizes="(min-width: 768px) 44vw, 100vw"
                          />
                        </button>
                      ))}
                    </div>
                    {block.caption ? (
                      <figcaption className="studio-type-mono uppercase text-ink-muted">
                        {block.caption}
                      </figcaption>
                    ) : null}
                  </figure>
                );
              }

              return (
                <figure key={block.id} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    {block.images.map((img, idx) => (
                      <button
                        key={`${img.mediaId}-${idx}`}
                        type="button"
                        onClick={() => setLightboxState({ slides: gallerySlides, index: idx })}
                        data-cursor-label="EXPAND"
                        className="block w-full text-left cursor-pointer"
                      >
                        <ArtworkFrame
                          image={img}
                          aspect="4/5"
                          sizes="(min-width: 768px) 44vw, 100vw"
                        />
                      </button>
                    ))}
                  </div>
                  {block.caption ? (
                    <figcaption className="studio-type-mono uppercase text-ink-muted">
                      {block.caption}
                    </figcaption>
                  ) : null}
                </figure>
              );
            }

            case 'video':
              return (
                <figure key={block.id} className="space-y-3">
                  <VideoPlayer
                    provider={block.provider}
                    url={block.url}
                    poster={block.poster}
                    autoplayLoop={block.autoplayLoop}
                    title={block.caption ?? 'Case study video'}
                  />
                  {block.caption ? (
                    <figcaption className="studio-type-mono uppercase text-ink-muted">
                      {block.caption}
                    </figcaption>
                  ) : null}
                </figure>
              );

            case 'quote':
              return (
                <SurfacePanel key={block.id} tone="surface" padding="lg">
                  <blockquote className="space-y-4">
                    <p className="studio-type-lead italic text-ink">“{block.text}”</p>
                    {block.attribution ? (
                      <footer className="studio-type-mono uppercase text-accent">
                        — {block.attribution}
                      </footer>
                    ) : null}
                  </blockquote>
                </SurfacePanel>
              );

            case 'stats':
              return (
                <div
                  key={block.id}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
                >
                  {block.items.map((stat, idx) => (
                    <SurfacePanel
                      key={stat.id}
                      tone="surface"
                      padding="md"
                      indexLabel={String(idx + 1).padStart(2, '0')}
                    >
                      <div className="space-y-2">
                        <p className="studio-type-h1 font-bold tabular-nums text-ink">
                          {stat.value}
                        </p>
                        <p className="studio-type-mono uppercase text-accent">{stat.label}</p>
                        {stat.note ? (
                          <p className="studio-type-small text-ink-muted">{stat.note}</p>
                        ) : null}
                      </div>
                    </SurfacePanel>
                  ))}
                </div>
              );

            case 'two-column': {
              const leftSpan = block.ratio === '1:2' ? 4 : block.ratio === '2:1' ? 8 : 6;
              const rightSpan = block.ratio === '1:2' ? 8 : block.ratio === '2:1' ? 4 : 6;

              return (
                <EditorialGrid key={block.id} className="items-start">
                  <GridCell mobile={4} tablet={4} desktop={leftSpan} className="space-y-6">
                    {block.left.map((child) => (
                      <ColumnBlockItem
                        key={child.id}
                        block={child}
                        onInspectImage={openSingleImage}
                      />
                    ))}
                  </GridCell>
                  <GridCell mobile={4} tablet={4} desktop={rightSpan} className="space-y-6">
                    {block.right.map((child) => (
                      <ColumnBlockItem
                        key={child.id}
                        block={child}
                        onInspectImage={openSingleImage}
                      />
                    ))}
                  </GridCell>
                </EditorialGrid>
              );
            }

            case 'full-width-media':
              return (
                <figure key={block.id} className="space-y-3">
                  {block.media.kind === 'image' ? (
                    <ParallaxMedia>
                      <button
                        type="button"
                        onClick={() =>
                          block.media.kind === 'image' &&
                          openSingleImage(block.media.image, block.caption)
                        }
                        data-cursor-label="INSPECT"
                        className="block w-full text-left cursor-pointer"
                      >
                        <ArtworkFrame image={block.media.image} aspect="16/9" sizes="100vw" />
                      </button>
                    </ParallaxMedia>
                  ) : (
                    <VideoPlayer
                      provider={block.media.provider}
                      url={block.media.url}
                      poster={block.media.poster}
                      autoplayLoop={false}
                      title={block.caption ?? 'Full-width media'}
                    />
                  )}
                  {block.caption ? (
                    <figcaption className="studio-type-mono uppercase text-ink-muted">
                      {block.caption}
                    </figcaption>
                  ) : null}
                </figure>
              );

            case 'embed':
              return (
                <div key={block.id} className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <TagChip accent="purple">{block.provider}</TagChip>
                      <span className="studio-type-small font-medium text-ink">{block.title}</span>
                    </div>
                    <a
                      href={block.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 studio-type-mono uppercase text-ink-muted hover:text-accent transition-colors"
                    >
                      <span>Open Interactive Source</span>
                      <ExternalLinkIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>

                  <div
                    style={{ aspectRatio: EMBED_ASPECT_CSS[block.aspectRatio] }}
                    className={cn(
                      'relative w-full overflow-hidden rounded-studio-lg border border-hairline bg-surface',
                      block.aspectRatio === 'device' && 'mx-auto max-w-sm',
                    )}
                  >
                    <iframe
                      src={block.url}
                      title={block.title}
                      loading="lazy"
                      referrerPolicy="strict-origin-when-cross-origin"
                      sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
                      allow="fullscreen"
                      className="h-full w-full border-0"
                    />
                  </div>
                </div>
              );
          }
        })}
      </div>

      <LightboxViewer
        slides={lightboxState?.slides ?? []}
        activeIndex={lightboxState?.index ?? null}
        onClose={() => setLightboxState(null)}
        onChangeIndex={(nextIndex) =>
          setLightboxState((prev) => (prev ? { ...prev, index: nextIndex } : null))
        }
        ariaLabel="Case study media viewer"
      />
    </>
  );
}
