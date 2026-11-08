'use client';

import { useMemo, useState } from 'react';
import {
  ARTWORK_KINDS,
  type ArtworkContent,
  type ArtworkKind,
  type PublishedItem,
} from '@studio/shared-types';
import { RevealBlock } from '@/animations/animated-text';
import { Container } from '@/components/layout/container';
import { EditorialGrid, GridCell } from '@/components/layout/editorial-grid';
import { HairlineDivider } from '@/components/layout/hairline-divider';
import {
  ArtworkFrame,
  DisplayHeadline,
  EditorialLead,
  EmptyState,
  Eyebrow,
  FilterPill,
  LightboxViewer,
  StudioButton,
  StudioLinkButton,
  TagChip,
  type LightboxSlide,
} from '@/components/ui';

const ARTWORK_KIND_LABELS: Record<ArtworkKind, string> = {
  poster: 'Posters',
  'event-branding': 'Event Branding',
  'social-media': 'Social Media',
  campaign: 'Campaigns',
  typography: 'Typography',
  logo: 'Logos & Marks',
  'brand-identity': 'Brand Identity',
  illustration: 'Illustration',
  composition: 'Visual Compositions',
};

export interface GraphicDesignViewProps {
  artworks: readonly PublishedItem<ArtworkContent>[];
}

export function GraphicDesignView({ artworks }: GraphicDesignViewProps) {
  const [selectedKind, setSelectedKind] = useState<'all' | ArtworkKind>('all');
  const [activeSlideIndex, setActiveSlideIndex] = useState<number | null>(null);

  const kindCounts = useMemo(() => {
    const counts = new Map<ArtworkKind, number>();
    for (const kind of ARTWORK_KINDS) {
      counts.set(kind, 0);
    }
    for (const item of artworks) {
      counts.set(item.kind, (counts.get(item.kind) ?? 0) + 1);
    }
    return counts;
  }, [artworks]);

  const filteredArtworks = useMemo(
    () =>
      selectedKind === 'all' ? artworks : artworks.filter((item) => item.kind === selectedKind),
    [artworks, selectedKind],
  );

  const slides: LightboxSlide[] = useMemo(
    () =>
      filteredArtworks
        .filter(
          (
            item,
          ): item is PublishedItem<ArtworkContent> & {
            image: NonNullable<ArtworkContent['image']>;
          } => Boolean(item.image),
        )
        .map((item) => {
          const specs: Array<{ label: string; value: string }> = [
            { label: 'Format', value: ARTWORK_KIND_LABELS[item.kind] },
          ];
          if (item.year) {
            specs.push({ label: 'Year', value: String(item.year) });
          }
          if (item.client) {
            specs.push({ label: 'Client / Context', value: item.client });
          }
          if (item.image.width > 0 && item.image.height > 0) {
            specs.push({
              label: 'Dimensions',
              value: `${item.image.width} × ${item.image.height}`,
            });
          }

          return {
            id: item.id,
            image: item.image,
            title: item.title,
            subtitle: ARTWORK_KIND_LABELS[item.kind],
            description: item.description,
            specs,
            tags: item.tools,
          };
        }),
    [filteredArtworks],
  );

  const slideIndexById = useMemo(() => new Map(slides.map((s, idx) => [s.id, idx])), [slides]);

  return (
    <div className="pb-16">
      <section className="pt-12 pb-10 md:pt-20 md:pb-14">
        <Container className="space-y-8">
          <EditorialGrid className="items-end">
            <GridCell mobile={4} tablet={8} desktop={8} className="space-y-5">
              <Eyebrow index="02" withRule>
                Graphic Design Archive
              </Eyebrow>
              <DisplayHeadline
                as="h1"
                size="h1"
                headline="POSTERS, IDENTITIES & TYPOGRAPHIC COMPOSITIONS."
                emphasis="TYPOGRAPHIC COMPOSITIONS."
              />
            </GridCell>
            <GridCell mobile={4} tablet={8} desktop={4} className="lg:pb-2">
              <EditorialLead className="text-ink-muted">
                Presented at each work’s original aspect ratio — posters, event graphics, marks,
                experimental lettering, and campaign artifacts.
              </EditorialLead>
            </GridCell>
          </EditorialGrid>

          <div
            role="toolbar"
            aria-label="Filter graphic design archive"
            className="flex flex-wrap items-center gap-2.5 pt-2"
          >
            <FilterPill
              active={selectedKind === 'all'}
              count={artworks.length}
              onSelect={() => setSelectedKind('all')}
            >
              All Formats
            </FilterPill>
            {ARTWORK_KINDS.map((kind) => {
              const count = kindCounts.get(kind) ?? 0;
              if (artworks.length > 0 && count === 0) {
                return null;
              }
              return (
                <FilterPill
                  key={kind}
                  active={selectedKind === kind}
                  count={count}
                  onSelect={() => setSelectedKind(kind)}
                >
                  {ARTWORK_KIND_LABELS[kind]}
                </FilterPill>
              );
            })}
          </div>
        </Container>
      </section>

      <Container>
        <HairlineDivider marks />
      </Container>

      <section aria-label="Graphic design masonry exhibition" className="studio-section-spacing">
        <Container>
          {filteredArtworks.length === 0 ? (
            <EmptyState
              code="02"
              eyebrow="Print & Visual Archive"
              title={
                artworks.length === 0
                  ? 'Graphic design plates will appear here once published from the studio CMS.'
                  : 'No published artworks match this format filter.'
              }
              description={
                artworks.length === 0
                  ? 'Every poster, logo mark, campaign visual, and typographic study preserves its true proportions with fullscreen keyboard inspection.'
                  : 'Select another format category or return to the full archive.'
              }
              action={
                artworks.length === 0 ? (
                  <StudioLinkButton href="/work" tone="secondary" withArrow>
                    Explore Selected Works
                  </StudioLinkButton>
                ) : (
                  <StudioButton tone="secondary" onClick={() => setSelectedKind('all')}>
                    Show All Formats
                  </StudioButton>
                )
              }
            />
          ) : (
            <div className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6">
              {filteredArtworks.map((artwork, idx) => {
                const slideIdx = slideIndexById.get(artwork.id);

                return (
                  <RevealBlock
                    key={artwork.id}
                    delay={(idx % 3) * 0.05}
                    className="break-inside-avoid"
                  >
                    <article className="group rounded-studio-lg border border-hairline bg-surface p-3.5 transition-colors hover:border-ink/40">
                      <button
                        type="button"
                        disabled={slideIdx === undefined}
                        onClick={() => {
                          if (slideIdx !== undefined) {
                            setActiveSlideIndex(slideIdx);
                          }
                        }}
                        data-cursor-label="INSPECT"
                        className="block w-full text-left cursor-pointer disabled:cursor-default"
                      >
                        <ArtworkFrame
                          image={artwork.image}
                          aspect="intrinsic"
                          placeholderLabel={artwork.title}
                          sizes="(min-width: 1024px) 32vw, (min-width: 768px) 48vw, 100vw"
                        />
                      </button>

                      <div className="mt-3.5 space-y-2 px-1 pb-1">
                        <div className="flex items-center justify-between gap-2 studio-type-mono uppercase text-ink-muted">
                          <span className="text-accent">{ARTWORK_KIND_LABELS[artwork.kind]}</span>
                          {artwork.year ? <span>{artwork.year}</span> : null}
                        </div>

                        <h2 className="studio-type-h4 font-medium text-ink">{artwork.title}</h2>

                        {artwork.description ? (
                          <p className="studio-type-small text-ink-muted line-clamp-2">
                            {artwork.description}
                          </p>
                        ) : null}

                        {artwork.tools.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {artwork.tools.slice(0, 3).map((tool) => (
                              <TagChip key={tool}>{tool}</TagChip>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </article>
                  </RevealBlock>
                );
              })}
            </div>
          )}
        </Container>
      </section>

      <LightboxViewer
        slides={slides}
        activeIndex={activeSlideIndex}
        onClose={() => setActiveSlideIndex(null)}
        onChangeIndex={setActiveSlideIndex}
        ariaLabel="Graphic design lightbox viewer"
      />
    </div>
  );
}
