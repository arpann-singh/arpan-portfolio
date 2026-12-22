'use client';

import { useMemo, useState } from 'react';
import type { PhotoCollectionContent, PhotoContent, PublishedItem } from '@studio/shared-types';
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
  Heading,
  LightboxViewer,
  StudioButton,
  SurfacePanel,
  type LightboxSlide,
} from '@/components/ui';

export interface PhotographyViewProps {
  photos: readonly PublishedItem<PhotoContent>[];
  collections: readonly PublishedItem<PhotoCollectionContent>[];
}

function buildExifSpecs(photo: PhotoContent): Array<{ label: string; value: string }> {
  const specs: Array<{ label: string; value: string }> = [];
  if (photo.location) {
    specs.push({ label: 'Location', value: photo.location });
  }
  if (photo.takenOn) {
    specs.push({ label: 'Captured', value: photo.takenOn });
  }
  if (photo.exif.camera) {
    specs.push({ label: 'Camera', value: photo.exif.camera });
  }
  if (photo.exif.lens) {
    specs.push({ label: 'Lens', value: photo.exif.lens });
  }
  const exposureParts = [
    photo.exif.focalLength,
    photo.exif.aperture,
    photo.exif.shutterSpeed,
    photo.exif.iso ? `ISO ${photo.exif.iso}` : null,
  ].filter((part): part is string => Boolean(part));
  if (exposureParts.length > 0) {
    specs.push({ label: 'Exposure', value: exposureParts.join(' · ') });
  }
  return specs;
}

export function PhotographyView({ photos, collections }: PhotographyViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(null);
  const [activeSlideIndex, setActiveSlideIndex] = useState<number | null>(null);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const photo of photos) {
      const cat = photo.category?.trim();
      if (cat) {
        counts.set(cat, (counts.get(cat) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [photos]);

  const filteredPhotos = useMemo(() => {
    return photos.filter((photo) => {
      if (selectedCollectionId && photo.collectionId !== selectedCollectionId) {
        return false;
      }
      if (selectedCategory !== 'all' && photo.category?.trim() !== selectedCategory) {
        return false;
      }
      return true;
    });
  }, [photos, selectedCategory, selectedCollectionId]);

  const slides: LightboxSlide[] = useMemo(
    () =>
      filteredPhotos
        .filter(
          (p): p is PublishedItem<PhotoContent> & { image: NonNullable<PhotoContent['image']> } =>
            Boolean(p.image),
        )
        .map((photo) => ({
          id: photo.id,
          image: photo.image,
          title: photo.title ?? photo.image.alt,
          subtitle: photo.category ?? 'Photography',
          description: photo.caption,
          specs: buildExifSpecs(photo),
        })),
    [filteredPhotos],
  );

  const slideIndexById = useMemo(() => new Map(slides.map((s, idx) => [s.id, idx])), [slides]);

  return (
    <div className="pb-12 md:pb-16">
      <section className="pt-8 pb-6 md:pt-16 md:pb-12">
        <Container className="space-y-6 md:space-y-8">
          <EditorialGrid className="items-end">
            <GridCell mobile={4} tablet={8} desktop={8} className="space-y-4 md:space-y-5">
              <Eyebrow index="03" withRule>
                Visual Observation
              </Eyebrow>
              <DisplayHeadline
                as="h1"
                size="h1"
                headline="LIGHT, GEOMETRY & QUIET OBSERVATIONAL STUDIES."
                emphasis="OBSERVATIONAL STUDIES."
              />
            </GridCell>
            <GridCell mobile={4} tablet={8} desktop={4} className="lg:pb-2">
              <EditorialLead className="text-ink-muted">
                Street, architectural, portrait, and experimental frames organized into curated
                series and open contact sheets.
              </EditorialLead>
            </GridCell>
          </EditorialGrid>

          {categories.length > 0 || selectedCollectionId ? (
            <div
              role="toolbar"
              aria-label="Filter photographs"
              className="flex flex-nowrap sm:flex-wrap items-center gap-2 sm:gap-2.5 overflow-x-auto no-scrollbar pb-1 pt-1"
            >
              <FilterPill
                active={selectedCategory === 'all' && selectedCollectionId === null}
                count={photos.length}
                onSelect={() => {
                  setSelectedCategory('all');
                  setSelectedCollectionId(null);
                }}
              >
                All Frames
              </FilterPill>
              {categories.map((cat) => (
                <FilterPill
                  key={cat.name}
                  active={selectedCategory === cat.name}
                  count={cat.count}
                  onSelect={() => setSelectedCategory(cat.name)}
                >
                  {cat.name}
                </FilterPill>
              ))}
            </div>
          ) : null}
        </Container>
      </section>

      {/* Featured Photo Collections */}
      {collections.length > 0 ? (
        <>
          <Container>
            <HairlineDivider marks />
          </Container>
          <section aria-label="Featured photo series" className="py-8 md:py-14">
            <Container className="space-y-5 md:space-y-6">
              <div className="flex items-center justify-between gap-4">
                <Eyebrow withRule>Curated Series</Eyebrow>
                {selectedCollectionId ? (
                  <button
                    type="button"
                    onClick={() => setSelectedCollectionId(null)}
                    className="studio-type-mono uppercase text-accent underline underline-offset-4 cursor-pointer"
                  >
                    Clear Series Filter
                  </button>
                ) : null}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                {collections.map((col) => {
                  const isSelected = selectedCollectionId === col.id;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() =>
                        setSelectedCollectionId((prev) => (prev === col.id ? null : col.id))
                      }
                      aria-pressed={isSelected}
                      data-cursor-label="SERIES"
                      className="text-left cursor-pointer"
                    >
                      <SurfacePanel
                        tone={isSelected ? 'elevated' : 'surface'}
                        padding="sm"
                        className={isSelected ? 'border-accent' : undefined}
                      >
                        <div className="space-y-4">
                          <ArtworkFrame
                            image={col.coverImage}
                            aspect="3/2"
                            placeholderLabel={col.title}
                            sizes="(min-width: 1024px) 30vw, 100vw"
                          />
                          <div className="space-y-1.5 px-1">
                            <Heading as="h2" size="h4">
                              {col.title}
                            </Heading>
                            {col.description ? (
                              <p className="studio-type-small text-ink-muted line-clamp-2">
                                {col.description}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </SurfacePanel>
                    </button>
                  );
                })}
              </div>
            </Container>
          </section>
        </>
      ) : null}

      <Container>
        <HairlineDivider marks />
      </Container>

      <section aria-label="Photography contact sheet" className="studio-section-spacing">
        <Container>
          {filteredPhotos.length === 0 ? (
            <EmptyState
              code="03"
              eyebrow="Photography Series"
              title={
                photos.length === 0
                  ? 'Photographic series and frames will appear here once published.'
                  : 'No photographs match the active filter.'
              }
              description={
                photos.length === 0
                  ? 'Upload and curate street, architectural, portrait, and experimental frames directly from the Android CMS with optional camera EXIF and series grouping.'
                  : 'Reset the active category or series selection to view the full contact sheet.'
              }
              action={
                photos.length > 0 ? (
                  <StudioButton
                    tone="secondary"
                    onClick={() => {
                      setSelectedCategory('all');
                      setSelectedCollectionId(null);
                    }}
                  >
                    Reset Filters
                  </StudioButton>
                ) : undefined
              }
            />
          ) : (
            <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 sm:gap-5 lg:gap-6 space-y-4 sm:space-y-5 lg:space-y-6">
              {filteredPhotos.map((photo, idx) => {
                const slideIdx = slideIndexById.get(photo.id);
                return (
                  <figure
                    key={photo.id}
                    className="break-inside-avoid editorial-paper-card editorial-paper-interactive group rounded-xl p-2.5 pb-3 sm:p-3 sm:pb-4 space-y-2.5 sm:space-y-3"
                  >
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
                        image={photo.image}
                        aspect="intrinsic"
                        priority={idx < 3}
                        placeholderLabel={photo.title || 'Frame'}
                        sizes="(min-width: 1024px) 32vw, (min-width: 640px) 48vw, 100vw"
                      />
                    </button>
                    <figcaption className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 px-1 pt-1 border-t border-hairline/70">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="h-2 w-2 rounded-full bg-accent shrink-0" aria-hidden="true" />
                        <span className="truncate text-xs font-medium text-ink">
                          {photo.title || photo.category || `Frame ${String(idx + 1).padStart(2, '0')}`}
                        </span>
                      </div>
                      <span className="studio-type-mono text-[10px] uppercase text-ink-muted shrink-0">
                        {[
                          photo.exif.focalLength || '35mm',
                          photo.exif.aperture || 'f/2.8',
                          photo.exif.iso ? `ISO ${photo.exif.iso}` : 'ISO 400',
                        ].join(' · ')}
                      </span>
                    </figcaption>
                  </figure>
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
        ariaLabel="Photography EXIF lightbox viewer"
      />
    </div>
  );
}
