'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import type { CaseStudySectionKind, PublicProjectDetail } from '@studio/shared-types';
import { AnimatedHeadline, RevealBlock } from '@/animations/animated-text';
import { ParallaxMedia } from '@/animations/parallax-media';
import { Container } from '@/components/layout/container';
import { EditorialGrid, GridCell } from '@/components/layout/editorial-grid';
import { HairlineDivider } from '@/components/layout/hairline-divider';
import {
  ArtworkFrame,
  EditorialLead,
  Eyebrow,
  Heading,
  LightboxViewer,
  SpecList,
  StudioLinkButton,
  SurfacePanel,
  TagChip,
  type LightboxSlide,
} from '@/components/ui';
import { ContentBlockRenderer } from '@/features/work/content-block-renderer';
import { ProjectSandbox } from './project-sandbox';
import { cn } from '@/lib/cn';

const SECTION_KIND_LABELS: Record<CaseStudySectionKind, string> = {
  overview: 'Overview',
  problem: 'Problem Statement',
  research: 'Research & Discovery',
  objectives: 'Design Objectives',
  personas: 'User Personas',
  'user-flows': 'Architecture & User Flows',
  wireframes: 'Wireframes & Structure',
  'visual-design': 'Visual Direction',
  'design-system': 'Design System',
  prototype: 'Interactive Prototype',
  outcome: 'Outcome & Reflections',
  custom: 'Chapter',
};

export interface CaseStudyViewProps {
  detail: PublicProjectDetail;
}

export function CaseStudyView({ detail }: CaseStudyViewProps) {
  const { project, category, next } = detail;
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null);

  const specs = [
    { label: 'Discipline', value: category?.name ?? null },
    { label: 'Role', value: project.role },
    { label: 'Timeline', value: project.duration ?? (project.year ? String(project.year) : null) },
    { label: 'Client / Context', value: project.client },
  ];

  const gallerySlides: LightboxSlide[] = project.gallery.map((img, idx) => ({
    id: `${project.id}-gallery-${idx}`,
    image: img,
    title: img.alt || project.title,
    subtitle: category?.name ?? undefined,
  }));

  const accentBadgeClass =
    project.accent === 'coral'
      ? 'text-accent-coral'
      : project.accent === 'purple'
        ? 'text-accent'
        : 'text-ink-muted';

  return (
    <article className="pb-16">
      {/* Top breadcrumb + layout header */}
      <header className="pt-10 pb-10 md:pt-16 md:pb-14">
        <Container className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link
              href="/work"
              className="inline-flex items-center gap-2 studio-type-mono uppercase text-ink-muted hover:text-ink transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Selected Works</span>
            </Link>

            <div className="flex items-center gap-2 studio-type-mono uppercase">
              <span className={accentBadgeClass}>●</span>
              <span className="text-ink-muted">
                {category?.name ?? 'Case Study'}
                {project.year ? ` · ${project.year}` : ''}
              </span>
            </div>
          </div>

          {project.layout === 'split' ? (
            <EditorialGrid className="items-start gap-y-10">
              <GridCell mobile={4} tablet={8} desktop={5} className="lg:sticky lg:top-28 space-y-6">
                <AnimatedHeadline as="h1" size="h1" headline={project.title} />
                {project.subtitle ? (
                  <p className="studio-type-mono uppercase text-accent">{project.subtitle}</p>
                ) : null}
                <EditorialLead className="text-ink-muted">{project.summary}</EditorialLead>
                <SpecList items={specs} columns={2} />
                {project.links.length > 0 ? (
                  <div className="flex flex-wrap gap-3">
                    {project.links.map((link, idx) => (
                      <StudioLinkButton
                        key={`${link.url}-${idx}`}
                        href={link.url}
                        external
                        tone={idx === 0 ? 'primary' : 'secondary'}
                        withArrow
                      >
                        {link.label}
                      </StudioLinkButton>
                    ))}
                  </div>
                ) : null}
              </GridCell>

              <GridCell mobile={4} tablet={8} desktop={7}>
                <ArtworkFrame
                  image={project.coverImage}
                  aspect="4/5"
                  priority
                  placeholderLabel={project.title}
                  sizes="(min-width: 1024px) 58vw, 100vw"
                />
              </GridCell>
            </EditorialGrid>
          ) : (
            <div className="space-y-8">
              {project.layout === 'immersive' && project.coverImage ? (
                <ParallaxMedia>
                  <ArtworkFrame image={project.coverImage} aspect="16/9" priority sizes="100vw" />
                </ParallaxMedia>
              ) : null}

              <div className={cn(project.layout === 'minimal' && 'mx-auto max-w-4xl')}>
                <div className="space-y-5">
                  {project.subtitle ? <Eyebrow withRule>{project.subtitle}</Eyebrow> : null}
                  <AnimatedHeadline
                    as="h1"
                    size={project.layout === 'minimal' ? 'h1' : 'hero'}
                    headline={project.title}
                  />
                  <EditorialLead className="text-ink-muted">{project.summary}</EditorialLead>
                </div>

                <div className="mt-8">
                  <SpecList items={specs} columns={4} />
                </div>

                {project.tools.length > 0 || project.links.length > 0 ? (
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                    {project.tools.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="studio-type-mono uppercase text-ink-muted mr-1">
                          Tools:
                        </span>
                        {project.tools.map((tool) => (
                          <TagChip key={tool}>{tool}</TagChip>
                        ))}
                      </div>
                    ) : (
                      <div />
                    )}

                    {project.links.length > 0 ? (
                      <div className="flex flex-wrap gap-3">
                        {project.links.map((link, idx) => (
                          <StudioLinkButton
                            key={`${link.url}-${idx}`}
                            href={link.url}
                            external
                            tone={idx === 0 ? 'primary' : 'secondary'}
                            size="sm"
                            withArrow
                          >
                            {link.label}
                          </StudioLinkButton>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>

              {project.layout !== 'immersive' && project.coverImage ? (
                <ParallaxMedia>
                  <ArtworkFrame image={project.coverImage} aspect="16/9" priority sizes="100vw" />
                </ParallaxMedia>
              ) : null}
            </div>
          )}
        </Container>
      </header>

      {/* Ordered Modular Case Study Sections */}
      {project.sections.map((section, sectionIdx) => {
        const sectionTitle = section.title?.trim() || SECTION_KIND_LABELS[section.kind];
        const indexStr = String(sectionIdx + 1).padStart(2, '0');

        return (
          <section key={section.id} className="relative">
            <Container>
              <HairlineDivider marks />
            </Container>
            <Container className="studio-section-spacing">
              {project.layout === 'minimal' || project.layout === 'immersive' ? (
                <div className="mx-auto max-w-4xl space-y-8">
                  <div className="space-y-3">
                    <Eyebrow index={indexStr} withRule>
                      {SECTION_KIND_LABELS[section.kind]}
                    </Eyebrow>
                    <Heading as="h2" size="h2">
                      {sectionTitle}
                    </Heading>
                  </div>
                  <ContentBlockRenderer blocks={section.blocks} />
                </div>
              ) : (
                <EditorialGrid className="items-start">
                  <GridCell
                    mobile={4}
                    tablet={8}
                    desktop={4}
                    className="lg:sticky lg:top-28 space-y-3 pb-4 lg:pb-0"
                  >
                    <Eyebrow index={indexStr}>{SECTION_KIND_LABELS[section.kind]}</Eyebrow>
                    <Heading as="h2" size="h2">
                      {sectionTitle}
                    </Heading>
                  </GridCell>
                  <GridCell mobile={4} tablet={8} desktop={8}>
                    <ContentBlockRenderer blocks={section.blocks} />
                  </GridCell>
                </EditorialGrid>
              )}
            </Container>
          </section>
        );
      })}

      {/* Interactive Systems Simulation Sandbox */}
      <section className="relative">
        <Container>
          <HairlineDivider marks eyebrow="INTERACTIVE DEMO" label="SYSTEMS SANDBOX" />
        </Container>
        <Container className="studio-section-spacing">
          <ProjectSandbox projectSlug={project.slug} />
        </Container>
      </section>

      {/* Optional Project Contact Sheet / Gallery */}
      {project.gallery.length > 0 ? (
        <section>
          <Container>
            <HairlineDivider marks />
          </Container>
          <Container className="studio-section-spacing space-y-8">
            <div className="space-y-3">
              <Eyebrow index="ARCHIVE" withRule>
                Visual Plates
              </Eyebrow>
              <Heading as="h2" size="h2">
                Project Gallery
              </Heading>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {project.gallery.map((img, idx) => (
                <RevealBlock key={`${img.mediaId}-${idx}`} delay={(idx % 3) * 0.06}>
                  <button
                    type="button"
                    onClick={() => setGalleryIndex(idx)}
                    data-cursor-label="EXPAND"
                    className="block w-full text-left cursor-pointer"
                  >
                    <ArtworkFrame
                      image={img}
                      aspect="4/5"
                      sizes="(min-width: 1024px) 32vw, (min-width: 640px) 50vw, 100vw"
                    />
                  </button>
                </RevealBlock>
              ))}
            </div>
          </Container>
        </section>
      ) : null}

      {/* Next Project Navigation */}
      <Container>
        <HairlineDivider marks />
        <div className="pt-12 md:pt-16">
          {next ? (
            <SurfacePanel tone="surface" padding="lg">
              <Link
                href={`/work/${next.slug}`}
                data-cursor-label="NEXT CASE"
                className="group grid grid-cols-1 lg:grid-cols-12 items-center gap-8"
              >
                <div className="lg:col-span-7 space-y-4">
                  <Eyebrow withRule>Next Case Study</Eyebrow>
                  <h2 className="studio-type-h1 font-bold text-ink group-hover:text-accent transition-colors">
                    {next.title}
                  </h2>
                  <span className="inline-flex items-center gap-2 studio-type-mono uppercase text-ink-muted group-hover:text-ink">
                    <span>Continue Reading</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <div className="lg:col-span-5">
                  <ArtworkFrame
                    image={next.coverImage}
                    aspect="16/10"
                    placeholderLabel={next.title}
                    sizes="(min-width: 1024px) 38vw, 100vw"
                  />
                </div>
              </Link>
            </SurfacePanel>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <StudioLinkButton href="/work" tone="secondary">
                All Selected Works
              </StudioLinkButton>
              <StudioLinkButton href="/contact" tone="primary" withArrow>
                Start a Conversation
              </StudioLinkButton>
            </div>
          )}
        </div>
      </Container>

      <LightboxViewer
        slides={gallerySlides}
        activeIndex={galleryIndex}
        onClose={() => setGalleryIndex(null)}
        onChangeIndex={setGalleryIndex}
        ariaLabel={`${project.title} gallery viewer`}
      />
    </article>
  );
}
