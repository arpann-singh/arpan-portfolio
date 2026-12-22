'use client';

import { useMemo, useState } from 'react';
import {
  ARTWORK_KINDS,
  type ArtworkContent,
  type ArtworkKind,
  type PublishedItem,
} from '@studio/shared-types';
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
  const [viewMode, setViewMode] = useState<'gallery' | 'contact'>('gallery');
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
    <div className="pb-12 md:pb-16">
      <section className="pt-8 pb-6 md:pt-16 md:pb-12">
        <Container className="space-y-6 md:space-y-8">
          <EditorialGrid className="items-end">
            <GridCell mobile={4} tablet={8} desktop={8} className="space-y-4 md:space-y-5">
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
            className="flex flex-nowrap sm:flex-wrap items-center gap-2 sm:gap-2.5 overflow-x-auto no-scrollbar pb-1 pt-1"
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
            <div className="space-y-5 md:space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
                <span className="studio-type-mono text-xs uppercase text-ink-muted">
                  Drafting Board · {filteredArtworks.length} Print Sheets
                </span>
                <div className="inline-flex rounded-full border border-hairline bg-surface p-1">
                  <button
                    type="button"
                    onClick={() => setViewMode('gallery')}
                    className={`rounded-full px-3 py-1 sm:px-3.5 studio-type-mono text-[11px] uppercase transition-colors cursor-pointer ${
                      viewMode === 'gallery' ? 'bg-ink text-canvas font-semibold' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    Gallery View
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('contact')}
                    className={`rounded-full px-3 py-1 sm:px-3.5 studio-type-mono text-[11px] uppercase transition-colors cursor-pointer ${
                      viewMode === 'contact' ? 'bg-ink text-canvas font-semibold' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    Contact Sheet
                  </button>
                </div>
              </div>

              <div
                className={
                  viewMode === 'contact'
                    ? 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5'
                    : 'columns-1 sm:columns-2 lg:columns-3 gap-4 sm:gap-6 space-y-4 sm:space-y-6'
                }
              >
                {filteredArtworks.map((artwork, idx) => {
                  const slideIdx = slideIndexById.get(artwork.id);

                  return (
                    <article
                      key={artwork.id}
                      className="break-inside-avoid editorial-paper-card editorial-paper-interactive group relative rounded-2xl p-2.5 sm:p-3.5"
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-1.5 left-1/2 -translate-x-1/2 h-3 w-12 rounded-sm bg-ink/10 border border-hairline/70"
                      />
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
                          aspect={viewMode === 'contact' ? '4/5' : 'intrinsic'}
                          priority={idx < 3}
                          placeholderLabel={artwork.title}
                          sizes={
                            viewMode === 'contact'
                              ? '(min-width: 1024px) 24vw, (min-width: 640px) 32vw, 48vw'
                              : '(min-width: 1024px) 32vw, (min-width: 640px) 48vw, 100vw'
                          }
                        />
                      </button>

                      <div className="mt-3 space-y-1.5 sm:space-y-2 px-1 pb-1">
                        <div className="flex items-center justify-between gap-2 studio-type-mono uppercase text-ink-muted">
                          <span className="text-accent truncate">{ARTWORK_KIND_LABELS[artwork.kind]}</span>
                          <span className="shrink-0">{artwork.year ? `${artwork.year} · ` : ''}A2</span>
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
                  );
                })}
              </div>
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
