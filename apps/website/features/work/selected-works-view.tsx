'use client';

import { useMemo, useState } from 'react';
import {
  DEFAULT_PROJECT_CATEGORIES,
  type ProjectCategoryContent,
  type ProjectContent,
  type PublishedItem,
} from '@studio/shared-types';
import { RevealBlock } from '@/animations/animated-text';
import { Container } from '@/components/layout/container';
import { EditorialGrid, GridCell, type DesktopSpan } from '@/components/layout/editorial-grid';
import { HairlineDivider } from '@/components/layout/hairline-divider';
import {
  DisplayHeadline,
  EditorialLead,
  EmptyState,
  Eyebrow,
  FilterPill,
  StudioButton,
  StudioLinkButton,
  type FrameAspect,
} from '@/components/ui';
import { ProjectCard } from '@/features/work/project-card';

export interface SelectedWorksViewProps {
  projects: readonly PublishedItem<ProjectContent>[];
  categories: readonly PublishedItem<ProjectCategoryContent>[];
}

interface AsymmetricSlot {
  desktop: DesktopSpan;
  desktopStart?: DesktopSpan | undefined;
  aspect: FrameAspect;
  offsetClass?: string | undefined;
}

const ASYMMETRIC_RHYTHM: readonly AsymmetricSlot[] = [
  { desktop: 7, aspect: '16/10' },
  { desktop: 5, aspect: '4/5', offsetClass: 'lg:mt-16' },
  { desktop: 5, aspect: '3/2' },
  { desktop: 7, aspect: '16/10', offsetClass: 'lg:mt-12' },
  { desktop: 8, desktopStart: 3, aspect: '16/9' },
];

export function SelectedWorksView({ projects, categories }: SelectedWorksViewProps) {
  const [activeCategoryId, setActiveCategoryId] = useState<string>('all');

  const categoryById = useMemo(() => new Map(categories.map((cat) => [cat.id, cat])), [categories]);

  // Present admin-published categories when populated; otherwise show the canonical 8 studio disciplines.
  const filterCategories = useMemo(() => {
    if (categories.length > 0) {
      return categories.map((c) => ({
        id: c.id,
        name: c.name,
        count: projects.filter((p) => p.categoryId === c.id || p.categoryId === c.slug).length,
      }));
    }
    return DEFAULT_PROJECT_CATEGORIES.map((seed) => ({
      id: seed.slug,
      name: seed.name,
      count: projects.filter((p) => p.categoryId === seed.slug || p.categoryId === seed.name).length,
    }));
  }, [categories, projects]);

  const filteredProjects = useMemo(() => {
    if (activeCategoryId === 'all') {
      return projects;
    }
    const targetCat = categoryById.get(activeCategoryId);
    return projects.filter(
      (project) =>
        project.categoryId === activeCategoryId ||
        (targetCat && project.categoryId === targetCat.slug)
    );
  }, [activeCategoryId, categoryById, projects]);

  return (
    <div className="pb-16">
      {/* Exhibition Header */}
      <section className="pt-12 pb-10 md:pt-20 md:pb-14">
        <Container className="space-y-8">
          <EditorialGrid className="items-end">
            <GridCell mobile={4} tablet={8} desktop={8} className="space-y-5">
              <Eyebrow index="01" withRule>
                Selected Works
              </Eyebrow>
              <DisplayHeadline
                as="h1"
                size="h1"
                headline="DIGITAL PRODUCTS, BRAND SYSTEMS & VISUAL EXPERIMENTS."
                emphasis="VISUAL EXPERIMENTS."
              />
            </GridCell>
            <GridCell mobile={4} tablet={8} desktop={4} className="lg:pb-2">
              <EditorialLead className="text-ink-muted">
                Selected commissions, product case studies, and self-directed explorations across
                UI/UX, graphic identity, and creative engineering.
              </EditorialLead>
            </GridCell>
          </EditorialGrid>

          {/* Accessible Category Filter Bar */}
          <div
            role="toolbar"
            aria-label="Filter projects by discipline"
            className="flex flex-nowrap overflow-x-auto no-scrollbar -mx-1 px-1 pb-1 sm:mx-0 sm:px-0 sm:pb-0 sm:flex-wrap items-center gap-2 sm:gap-2.5 pt-2 [&>*]:shrink-0"
          >
            <FilterPill
              active={activeCategoryId === 'all'}
              count={projects.length}
              onSelect={() => setActiveCategoryId('all')}
            >
              All Works
            </FilterPill>
            {filterCategories.map((cat) => (
              <FilterPill
                key={cat.id}
                active={activeCategoryId === cat.id}
                count={cat.count}
                onSelect={() => setActiveCategoryId(cat.id)}
              >
                {cat.name}
              </FilterPill>
            ))}
          </div>
        </Container>
      </section>

      <Container>
        <HairlineDivider marks />
      </Container>

      {/* Asymmetric Exhibition Grid */}
      <section aria-label="Projects exhibition" className="studio-section-spacing">
        <Container>
          {filteredProjects.length === 0 ? (
            <EmptyState
              code="01"
              eyebrow={projects.length === 0 ? 'Exhibition Queue' : 'Category Filter'}
              title={
                projects.length === 0
                  ? 'Case studies will appear here as they are published from the studio CMS.'
                  : 'No published projects match the selected discipline yet.'
              }
              description={
                projects.length === 0
                  ? 'Each published project unfolds into a modular case study with custom layouts, photography, interactive prototypes, and structured process notes.'
                  : 'Select another discipline filter or return to the full archive.'
              }
              action={
                projects.length === 0 ? (
                  <StudioLinkButton href="/contact" tone="secondary" withArrow>
                    Inquire About Availability
                  </StudioLinkButton>
                ) : (
                  <StudioButton tone="secondary" onClick={() => setActiveCategoryId('all')}>
                    Show All Works
                  </StudioButton>
                )
              }
            />
          ) : (
            <EditorialGrid className="gap-y-14 lg:gap-y-20">
              {filteredProjects.map((project, index) => {
                const slot =
                  ASYMMETRIC_RHYTHM[index % ASYMMETRIC_RHYTHM.length] ?? ASYMMETRIC_RHYTHM[0]!;
                const categoryName = project.categoryId
                  ? (categoryById.get(project.categoryId)?.name ??
                     categories.find((c) => c.slug === project.categoryId)?.name ??
                     null)
                  : null;

                return (
                  <GridCell
                    key={project.id}
                    mobile={4}
                    tablet={index % 3 === 0 ? 8 : 4}
                    desktop={slot.desktop}
                    desktopStart={slot.desktopStart}
                    className={slot.offsetClass}
                  >
                    <RevealBlock delay={(index % 2) * 0.08}>
                      <ProjectCard
                        project={project}
                        categoryName={categoryName}
                        indexNumber={index + 1}
                        aspect={slot.aspect}
                        priority={index < 2}
                      />
                    </RevealBlock>
                  </GridCell>
                );
              })}
            </EditorialGrid>
          )}
        </Container>
      </section>
    </div>
  );
}
