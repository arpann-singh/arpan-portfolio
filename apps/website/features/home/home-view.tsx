import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { SKILL_GROUPS, type HomeSection, type HomeSectionId } from '@studio/shared-types';
import { AnimatedHeadline, RevealBlock } from '@/animations/animated-text';
import { HeroVisualStage } from '@/animations/hero-visual-stage';
import { ScrollStoryRail } from '@/animations/scroll-story-rail';
import { Container } from '@/components/layout/container';
import { EditorialGrid, GridCell } from '@/components/layout/editorial-grid';
import { StudioSection } from '@/components/layout/studio-section';
import { StudioLiveClock } from '@/components/navigation/studio-live-clock';
import { StudioTicker } from '@/components/ui/studio-ticker';
import {
  ArtworkFrame,
  AvailabilityBadge,
  DisplayHeadline,
  EditorialLead,
  EmptyState,
  Eyebrow,
  FormattedText,
  Heading,
  StudioLinkButton,
  SurfacePanel,
  TagChip,
} from '@/components/ui';
import { ProjectCard } from '@/features/work/project-card';
import type { HomepageData } from '@/lib/portfolio-data';
import {
  PerspectiveGridBackground,
  DisciplinesConvergenceBackground,
  LidarMeshBackground,
  SwissDraftingBackground,
  OpticalApertureBackground,
  MonographIdentityBackground,
  IntegratedCircuitBackground,
  TopologicalEdgeBackground,
} from '@/components/backgrounds';
import {
  PerspectiveSectionIcon,
  DisciplinesSectionIcon,
  CodeTerminalSectionIcon,
  PenToolSectionIcon,
  ApertureSectionIcon,
  MonographSectionIcon,
  CpuSkillsIcon,
  RadioTransmissionIcon,
} from '@/components/icons/section-icons';
import { MobileHero } from './mobile-hero';
import { PitchBanner } from './pitch-banner';

const HERO_MARQUEE_ITEMS = [
  'BRAND ARCHITECTURE',
  'SWISS EDITORIAL SYSTEMS',
  'SILKSCREEN & POSTER DESIGN',
  'REAL-TIME 3D / SHADERS',
  'BESPOKE VARIABLE TYPOGRAPHY',
  'INTERACTIVE PRODUCT CRAFT',
  'KINETIC IDENTITY SYSTEMS',
  'SPATIAL ACOUSTIC INTERFACES',
] as const;

const SECTION_DEFAULTS: Record<
  HomeSectionId,
  { eyebrow: string; title: string; description: string | null }
> = {
  introduction: {
    eyebrow: 'Studio Perspective',
    title: 'Where Systems Thinking Meets Visual Expression',
    description: null,
  },
  disciplines: {
    eyebrow: 'Creative Disciplines',
    title: 'Practice Across Product, Identity & Code',
    description: 'Independent capabilities designed to operate as one cohesive visual language.',
  },
  'selected-works': {
    eyebrow: 'Selected Works',
    title: 'Featured Commissions & Case Studies',
    description: 'Interactive products, brand architectures, and experimental builds.',
  },
  'graphic-design': {
    eyebrow: 'Graphic Design',
    title: 'Posters, Marks & Typographic Studies',
    description: 'Print and digital artifacts preserved at their intended proportions.',
  },
  photography: {
    eyebrow: 'Photography',
    title: 'Light, Form & Observational Studies',
    description: 'Selected frames from ongoing street, architectural, and portrait series.',
  },
  about: {
    eyebrow: 'About',
    title: 'Creative Identity & Practice',
    description: null,
  },
  skills: {
    eyebrow: 'Capabilities & Tools',
    title: 'Craft, Systems & Daily Instruments',
    description: null,
  },
  'contact-cta': {
    eyebrow: 'Collaborate',
    title: 'Initiate a New Project',
    description: null,
  },
};

export interface HomeViewProps {
  data: HomepageData;
}

export function HomeView({ data }: HomeViewProps) {
  const { shell, featuredProjects, categories, artworks, photos, skills } = data;
  const { profile, settings, designTokens } = shell;
  const { hero } = settings;
  const sectionLayout = designTokens.sectionLayout;

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
  const visibleSections = settings.homeSections.filter((section) => section.visible);

  function renderSection(section: HomeSection, orderIndex: number) {
    const indexLabel = String(orderIndex + 1).padStart(2, '0');
    const fallback = SECTION_DEFAULTS[section.id];
    const eyebrow = section.eyebrow ?? fallback.eyebrow;
    const title = section.title ?? fallback.title;
    const description = section.description ?? fallback.description;

    switch (section.id) {
      case 'introduction':
        return (
          <StudioSection
            key={section.id}
            id="introduction"
            index={indexLabel}
            eyebrow={eyebrow}
            title={title}
            description={description}
            layout={sectionLayout}
            backgroundGraphic={<PerspectiveGridBackground />}
            sectionIcon={<PerspectiveSectionIcon />}
          >
            <div className="space-y-6">
              <div
                data-cms-field="profile.shortBio"
                data-cms-type="textarea"
                data-cms-title="Short Biography"
                data-cms-section="Profile"
              >
                <EditorialLead className="text-ink">{profile.shortBio}</EditorialLead>
              </div>
              <FormattedText text={profile.introduction} />
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <div
                  data-cms-field="profile.roleTitle"
                  data-cms-type="text"
                  data-cms-title="Professional Role Title"
                  data-cms-section="Profile"
                >
                  <TagChip accent="purple">{profile.roleTitle}</TagChip>
                </div>
                {profile.location ? (
                  <div
                    data-cms-field="profile.location"
                    data-cms-type="text"
                    data-cms-title="Location"
                    data-cms-section="Profile"
                  >
                    <TagChip>{profile.location}</TagChip>
                  </div>
                ) : null}
              </div>
            </div>
          </StudioSection>
        );

      case 'disciplines':
        return (
          <StudioSection
            key={section.id}
            id="disciplines"
            index={indexLabel}
            eyebrow={eyebrow}
            title={title}
            description={description}
            layout={sectionLayout}
            backgroundGraphic={<DisciplinesConvergenceBackground />}
            sectionIcon={<DisciplinesSectionIcon />}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {settings.disciplines.map((discipline, idx) => (
                <RevealBlock key={discipline.id} delay={(idx % 2) * 0.07}>
                  <SurfacePanel
                    tone="surface"
                    padding="md"
                    indexLabel={`0${idx + 1} / DISCIPLINE`}
                    className="h-full"
                  >
                    <div className="space-y-3">
                      <Heading as="h3" size="h3">
                        {discipline.title}
                      </Heading>
                      <p className="studio-type-small text-ink-muted text-pretty">
                        {discipline.description}
                      </p>
                    </div>
                  </SurfacePanel>
                </RevealBlock>
              ))}
            </div>
          </StudioSection>
        );

      case 'selected-works':
        return (
          <StudioSection
            key={section.id}
            id="selected-works"
            index={indexLabel}
            eyebrow={eyebrow}
            title={title}
            description={description}
            layout="split"
            backgroundGraphic={<LidarMeshBackground />}
            sectionIcon={<CodeTerminalSectionIcon />}
            action={
              <StudioLinkButton href="/work" tone="secondary" withArrow>
                All Works
              </StudioLinkButton>
            }
          >
            {featuredProjects.length === 0 ? (
              <EmptyState
                code={indexLabel}
                eyebrow="Selected Works"
                title="Featured case studies are curated from the studio CMS."
                description="Publish a project in the Android CMS or mark it as featured to showcase interactive case studies here."
                action={
                  <StudioLinkButton href="/work" tone="secondary" withArrow>
                    Open Works Exhibition
                  </StudioLinkButton>
                }
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                {featuredProjects.map((project, idx) => (
                  <RevealBlock key={project.id} delay={(idx % 3) * 0.06} className="h-full">
                    <ProjectCard
                      project={project}
                      categoryName={
                        project.categoryId ? (categoryMap.get(project.categoryId) ?? null) : null
                      }
                      indexNumber={idx + 1}
                      aspect="16/10"
                      priority={idx < 3}
                      featured={idx === 0}
                    />
                  </RevealBlock>
                ))}
              </div>
            )}
          </StudioSection>
        );

      case 'graphic-design':
        return (
          <StudioSection
            key={section.id}
            id="graphic-design"
            index={indexLabel}
            eyebrow={eyebrow}
            title={title}
            description={description}
            layout="split"
            backgroundGraphic={<SwissDraftingBackground />}
            sectionIcon={<PenToolSectionIcon />}
            action={
              <StudioLinkButton href="/graphic-design" tone="secondary" withArrow>
                Graphic Archive
              </StudioLinkButton>
            }
          >
            {artworks.length === 0 ? (
              <EmptyState
                code={indexLabel}
                eyebrow="Graphic Design"
                title="Posters, marks, and typographic compositions live here."
                description="Artwork uploaded through the CMS is displayed at its native aspect ratio with fullscreen inspection."
                action={
                  <StudioLinkButton href="/graphic-design" tone="secondary" withArrow>
                    Visit Graphic Gallery
                  </StudioLinkButton>
                }
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
                {artworks.slice(0, 6).map((item, idx) => (
                  <RevealBlock key={item.id} delay={(idx % 3) * 0.06}>
                    <Link
                      href="/graphic-design"
                      data-cursor-label="ARCHIVE"
                      className="group block space-y-3"
                    >
                      <ArtworkFrame
                        image={item.image}
                        aspect="intrinsic"
                        placeholderLabel={item.title}
                        sizes="(min-width: 1024px) 30vw, (min-width: 640px) 48vw, 100vw"
                      />
                      <div className="flex items-center justify-between gap-2 px-0.5">
                        <span className="studio-type-small font-medium text-ink group-hover:text-accent transition-colors">
                          {item.title}
                        </span>
                        <ArrowUpRight
                          className="h-4 w-4 text-ink-muted group-hover:text-accent transition-colors"
                          aria-hidden="true"
                        />
                      </div>
                    </Link>
                  </RevealBlock>
                ))}
              </div>
            )}
          </StudioSection>
        );

      case 'photography':
        return (
          <StudioSection
            key={section.id}
            id="photography"
            index={indexLabel}
            eyebrow={eyebrow}
            title={title}
            description={description}
            layout="split"
            backgroundGraphic={<OpticalApertureBackground />}
            sectionIcon={<ApertureSectionIcon />}
            action={
              <StudioLinkButton href="/photography" tone="secondary" withArrow>
                Photography Series
              </StudioLinkButton>
            }
          >
            {photos.length === 0 ? (
              <EmptyState
                code={indexLabel}
                eyebrow="Visual Observation"
                title="Curated photography series and contact sheets."
                description="Street, architectural, portrait, and experimental frames published from the CMS appear here."
                action={
                  <StudioLinkButton href="/photography" tone="secondary" withArrow>
                    Open Photography
                  </StudioLinkButton>
                }
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {photos.slice(0, 6).map((photo, idx) => (
                  <RevealBlock key={photo.id} delay={(idx % 3) * 0.06}>
                    <Link
                      href="/photography"
                      data-cursor-label="VIEW SERIES"
                      className="group block space-y-2.5"
                    >
                      <ArtworkFrame
                        image={photo.image}
                        aspect="3/2"
                        placeholderLabel={photo.title ?? 'Photograph'}
                        sizes="(min-width: 1024px) 30vw, (min-width: 640px) 48vw, 100vw"
                      />
                      {photo.title || photo.location ? (
                        <div className="flex items-center justify-between studio-type-mono uppercase text-ink-muted">
                          <span className="text-ink group-hover:text-accent transition-colors">
                            {photo.title ?? 'Untitled Frame'}
                          </span>
                          {photo.location ? <span>{photo.location}</span> : null}
                        </div>
                      ) : null}
                    </Link>
                  </RevealBlock>
                ))}
              </div>
            )}
          </StudioSection>
        );

      case 'about':
        return (
          <StudioSection
            key={section.id}
            id="about-preview"
            index={indexLabel}
            eyebrow={eyebrow}
            title={title}
            description={description}
            layout={sectionLayout}
            backgroundGraphic={<MonographIdentityBackground />}
            sectionIcon={<MonographSectionIcon />}
            action={
              <StudioLinkButton href="/about" tone="secondary" size="sm" withArrow>
                Full Biography
              </StudioLinkButton>
            }
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5">
                <ArtworkFrame
                  image={profile.portrait}
                  aspect="4/5"
                  placeholderLabel={profile.displayName || 'Portrait'}
                  sizes="(min-width: 1024px) 32vw, 100vw"
                />
              </div>
              <div className="lg:col-span-7 space-y-5">
                {profile.philosophy ? (
                  <EditorialLead className="text-ink">{profile.philosophy}</EditorialLead>
                ) : (
                  <EditorialLead className="text-ink">{profile.shortBio}</EditorialLead>
                )}
                {profile.professionalIdentity ? (
                  <FormattedText text={profile.professionalIdentity} />
                ) : null}
                {profile.interests.length > 0 ? (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {profile.interests.map((interest) => (
                      <TagChip key={interest}>{interest}</TagChip>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </StudioSection>
        );

      case 'skills': {
        const grouped = SKILL_GROUPS.map((group) => ({
          group,
          items: skills.filter((s) => s.group === group),
        })).filter((g) => g.items.length > 0);

        return (
          <StudioSection
            key={section.id}
            id="skills"
            index={indexLabel}
            eyebrow={eyebrow}
            title={title}
            description={description}
            layout={sectionLayout}
            backgroundGraphic={<IntegratedCircuitBackground />}
            sectionIcon={<CpuSkillsIcon />}
          >
            {grouped.length === 0 ? (
              <SurfacePanel tone="surface" padding="md">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <p className="studio-type-small text-ink-muted max-w-[54ch]">
                    Design systems, interface architecture, editorial typography, brand identity,
                    motion choreography, and full-stack TypeScript engineering.
                  </p>
                  <StudioLinkButton href="/about" tone="secondary" size="sm" withArrow>
                    Practice Details
                  </StudioLinkButton>
                </div>
              </SurfacePanel>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {grouped.map((entry) => (
                  <SurfacePanel
                    key={entry.group}
                    tone="surface"
                    padding="md"
                    indexLabel={entry.group.toUpperCase()}
                  >
                    <div className="flex flex-wrap gap-2">
                      {entry.items.map((item) => (
                        <TagChip
                          key={item.id}
                          accent={item.kind === 'skill' ? 'purple' : 'neutral'}
                        >
                          {item.name}
                        </TagChip>
                      ))}
                    </div>
                  </SurfacePanel>
                ))}
              </div>
            )}
          </StudioSection>
        );
      }

      case 'contact-cta':
        return (
          <StudioSection
            key={section.id}
            id="contact-cta"
            topDivider
            surface="surface"
            layout="centered"
            backgroundGraphic={<TopologicalEdgeBackground />}
            sectionIcon={<RadioTransmissionIcon />}
          >
            <SurfacePanel tone="elevated" padding="lg" className="mx-auto max-w-5xl">
              <div className="flex flex-col items-start lg:items-center lg:text-center gap-6 py-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center gap-2.5">
                    <span className="inline-flex items-center justify-center h-6 w-6 rounded-studio-sm border border-hairline/80 bg-surface/80 text-accent shrink-0 shadow-sm">
                      <RadioTransmissionIcon />
                    </span>
                    <Eyebrow index={indexLabel}>{eyebrow}</Eyebrow>
                  </div>
                  <AvailabilityBadge
                    status={profile.availability.status}
                    message={profile.availability.message}
                  />
                </div>

                <DisplayHeadline as="h2" size="h1" headline={settings.contact.headline} />

                <EditorialLead className="text-ink-muted">
                  {settings.contact.collaborationCta}
                </EditorialLead>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <StudioLinkButton href="/contact" tone="primary" size="lg" magnetic withArrow>
                    Start a Project
                  </StudioLinkButton>
                  {profile.publicEmail ? (
                    <StudioLinkButton
                      href={`mailto:${profile.publicEmail}`}
                      external
                      tone="secondary"
                      size="lg"
                    >
                      {profile.publicEmail}
                    </StudioLinkButton>
                  ) : null}
                </div>
              </div>
            </SurfacePanel>
          </StudioSection>
        );
    }
  }

  return (
    <div>
      {/* Monumental Typography-Led Studio Hero with Dedicated Mobile vs PC Layouts */}
      <section
        aria-label="Studio introduction"
        data-cms-section-container="hero"
        data-cms-section-id="hero"
        data-cms-section-index="00"
        data-cms-section-title="Hero Atelier"
        className="pt-4 pb-6 md:pt-8 md:pb-8 relative transition-colors"
      >
        <Container>
          <PitchBanner />

          {/* MOBILE SCREENS (< 1024px): Dedicated Touch-First Editorial Magazine Layout */}
          <div className="block lg:hidden editorial-paper-card rounded-2xl p-5 sm:p-7">
            <MobileHero hero={hero} profile={profile} />
          </div>

          {/* DESKTOP / PC SCREENS (>= 1024px): Tactile Cream Paper Hero Card */}
          <div className="hidden lg:block editorial-paper-card relative rounded-3xl p-10 xl:p-12 overflow-hidden">
            <svg
              viewBox="0 0 60 60"
              className="pointer-events-none absolute top-0 right-0 h-14 w-14 text-ink/80"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M60 0H42L60 18V0ZM60 24L36 0H28L60 32V24ZM60 40L20 0H14L60 46V40Z" />
            </svg>
            <EditorialGrid className="items-center gap-y-12">
              <GridCell desktop={7} className="space-y-6 sm:space-y-7">
                {/* Minimalist Editorial Masthead Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-y border-hairline py-2.5 studio-type-mono text-[11px] uppercase tracking-wider text-ink-muted">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span
                      data-cms-field="settings.hero.availabilityText"
                      data-cms-type="text"
                      data-cms-title="Commission Availability Tag"
                      data-cms-section="Hero"
                      className="font-semibold text-ink cursor-pointer"
                    >
                      {hero.availabilityText || 'AVAILABLE FOR COMMISSIONS'}
                    </span>
                    <span className="text-hairline" aria-hidden="true">
                      /
                    </span>
                    <span
                      data-cms-field="profile.location"
                      data-cms-type="text"
                      data-cms-title="Location & Studio Region"
                      data-cms-section="Profile"
                      className="text-ink/90 font-medium cursor-pointer"
                    >
                      {profile.location || 'Bhilai, Chhattisgarh'}
                    </span>
                    <span className="text-hairline" aria-hidden="true">
                      /
                    </span>
                    <span className="font-medium text-ink">
                      <StudioLiveClock />
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span
                      data-cms-field="settings.hero.atelierEdition"
                      data-cms-type="text"
                      data-cms-title="Atelier Edition Badge"
                      data-cms-section="Hero"
                      className="font-medium text-ink cursor-pointer"
                    >
                      {hero.atelierEdition || 'ATELIER ED. 2026'}
                    </span>
                    <span className="text-hairline" aria-hidden="true">
                      ·
                    </span>
                    <span
                      data-cms-field="settings.hero.gridBadge"
                      data-cms-type="text"
                      data-cms-title="Grid Design Style Badge"
                      data-cms-section="Hero"
                      className="text-accent font-semibold cursor-pointer"
                    >
                      {hero.gridBadge || '12-COL SWISS'}
                    </span>
                  </div>
                </div>

                {/* Monumental Typography Headline */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="editorial-cross-grid w-fit" aria-hidden="true">
                      <span>×</span><span>×</span><span>×</span><span>×</span><span>×</span><span>×</span>
                      <span>×</span><span>×</span><span>×</span><span>×</span><span>×</span><span>×</span>
                    </div>
                    <div className="editorial-year-rule flex-1 max-w-[240px]">
                      <span>2022 — 2026</span>
                    </div>
                  </div>
                  <div
                    data-cms-field="settings.hero.headline"
                    data-cms-type="text"
                    data-cms-title="Hero Headline"
                    data-cms-section="Hero"
                    className="cursor-pointer"
                  >
                    <AnimatedHeadline
                      as="h1"
                      size="hero"
                      headline={hero.headline}
                      emphasis={hero.emphasis}
                      className="tracking-tight text-[clamp(2.65rem,4.6vw+0.5rem,4.75rem)] leading-[0.95] font-bold text-ink"
                    />
                  </div>
                </div>

                {/* Editorial Statement */}
                <div
                  data-cms-field="settings.hero.statement"
                  data-cms-type="textarea"
                  data-cms-title="Hero Statement"
                  data-cms-section="Hero"
                  className="cursor-pointer"
                >
                  <p className="text-base sm:text-lg lg:text-xl font-normal text-ink/85 dark:text-ink/90 leading-relaxed max-w-[50ch] text-pretty">
                    {hero.statement}
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4 pt-1">
                  <div
                    data-cms-field="settings.hero.primaryCta.label"
                    data-cms-type="text"
                    data-cms-title="Hero Primary Button Label"
                    data-cms-section="Hero"
                    className="w-full sm:w-auto inline-block"
                  >
                    <StudioLinkButton
                      href={hero.primaryCta.route}
                      tone="primary"
                      size="lg"
                      magnetic
                      withArrow
                      className="w-full sm:w-auto justify-center"
                    >
                      {hero.primaryCta.label}
                    </StudioLinkButton>
                  </div>

                  {hero.secondaryCta ? (
                    <div
                      data-cms-field="settings.hero.secondaryCta.label"
                      data-cms-type="text"
                      data-cms-title="Hero Secondary Button Label"
                      data-cms-section="Hero"
                      className="w-full sm:w-auto inline-block"
                    >
                      <StudioLinkButton
                        href={hero.secondaryCta.route}
                        tone="secondary"
                        size="lg"
                        className="w-full sm:w-auto justify-center"
                      >
                        {hero.secondaryCta.label}
                      </StudioLinkButton>
                    </div>
                  ) : null}

                  <Link
                    href="/cv"
                    className="inline-flex min-h-11 items-center justify-center sm:justify-start gap-1.5 text-xs font-mono font-medium text-ink/80 hover:text-ink hover:underline underline-offset-4 transition-all px-3 py-2"
                  >
                    <span>Curriculum Vitae</span>
                    <span aria-hidden="true">↗</span>
                  </Link>
                </div>

                {/* 2-Row Editorial Index Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-4 border-t border-hairline">
                  {[
                    { idx: '01', label: 'Case Studies', href: '/work' },
                    { idx: '02', label: 'Graphic Design', href: '/graphic-design' },
                    { idx: '03', label: 'Photography', href: '/photography' },
                    { idx: '04', label: 'Arhym App', href: '/arhym' },
                  ].map((item) => (
                    <Link
                      key={item.idx}
                      href={item.href}
                      className="group flex items-center justify-between rounded-xl border border-hairline bg-surface-elevated/80 px-3 py-2 text-xs transition-all hover:border-accent/50 hover:-translate-y-0.5"
                    >
                      <span className="truncate font-medium text-ink">
                        <span className="studio-type-mono text-accent mr-1.5">{item.idx}</span>
                        {item.label}
                      </span>
                      <span aria-hidden="true" className="text-ink-muted group-hover:text-accent">
                        ↗
                      </span>
                    </Link>
                  ))}
                </div>
              </GridCell>

              <GridCell desktop={5}>
                <HeroVisualStage hero={hero} profile={profile} />
              </GridCell>
            </EditorialGrid>
          </div>
        </Container>

        {/* Infinite Studio Discipline Marquee */}
        <div className="mt-8 sm:mt-16">
          <StudioTicker items={HERO_MARQUEE_ITEMS} />
        </div>
      </section>

      {/* CMS-Ordered Modular Homepage Sections */}
      {visibleSections.map((section, idx) => renderSection(section, idx))}

      {/* Admin Added Custom Sections (Persisted in Firestore Settings) */}
      {(() => {
        try {
          if (!settings.elementOverrides?.['custom_sections']) return null;
          const customSections = JSON.parse(settings.elementOverrides['custom_sections']);
          if (!Array.isArray(customSections)) return null;
          return customSections.map((cSec: any, cIdx: number) => {
            const cIndexLabel = String(visibleSections.length + cIdx + 1).padStart(2, '0');
            return (
              <StudioSection
                key={cSec.id}
                id={cSec.id}
                index={cIndexLabel}
                eyebrow={cSec.eyebrow || 'CUSTOM SECTION'}
                title={cSec.title}
                description={cSec.description}
                layout={cSec.layout || 'split'}
              >
                {cSec.template === 'quote' ? (
                  <blockquote className="space-y-4 max-w-3xl">
                    <p className="studio-type-h2 italic text-ink font-serif leading-relaxed">
                      &ldquo;{cSec.quote || cSec.content || 'Great design is transparent.'}&rdquo;
                    </p>
                    {cSec.citation ? (
                      <cite className="block studio-type-mono text-xs uppercase tracking-widest text-ink-muted not-italic">
                        — {cSec.citation}
                      </cite>
                    ) : null}
                  </blockquote>
                ) : cSec.template === 'metrics' ? (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {(cSec.metrics || [
                      { label: 'Years Experience', val: '10+' },
                      { label: 'Selected Works', val: '50+' },
                      { label: 'Code Quality', val: '100%' },
                      { label: 'Design Awards', val: '4' },
                    ]).map((m: any, mIdx: number) => (
                      <div
                        key={mIdx}
                        className="rounded-xl border border-hairline bg-surface/70 p-5 space-y-1"
                      >
                        <div className="studio-type-h1 font-bold text-accent font-mono">{m.val}</div>
                        <div className="studio-type-small text-ink-muted">{m.label}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="max-w-3xl text-ink space-y-4">
                    <FormattedText text={cSec.content || cSec.description || ''} />
                  </div>
                )}
              </StudioSection>
            );
          });
        } catch {
          return null;
        }
      })()}

      {/* Editorial Closing Card — "THANK YOU" */}
      <section aria-label="Closing note" className="py-12 md:py-16">
        <Container>
          <SurfacePanel tone="surface" padding="lg" className="text-center space-y-5">
            <div className="flex items-center justify-between text-[11px] studio-type-mono uppercase tracking-widest text-ink-muted border-b border-hairline pb-3">
              <span>Creative Portfolio</span>
              <span>2022 — 2026</span>
            </div>
            <div className="mx-auto editorial-cross-grid w-fit pt-2" aria-hidden="true">
              <span>×</span><span>×</span><span>×</span><span>×</span><span>×</span><span>×</span>
              <span>×</span><span>×</span><span>×</span><span>×</span><span>×</span><span>×</span>
            </div>
            <div className="space-y-1">
              <p className="editorial-script text-2xl sm:text-3xl">grateful for your time</p>
              <h2 className="editorial-condensed text-5xl sm:text-7xl font-bold text-ink tracking-wider">
                THANK YOU
              </h2>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-6 pt-3 border-t border-hairline studio-type-mono text-[11px] uppercase text-ink-muted">
              <span>{profile.displayName || 'Arpann Singh'}</span>
              {profile.publicEmail ? <span>{profile.publicEmail}</span> : null}
              <span>{profile.location || 'Bhilai, Chhattisgarh'}</span>
            </div>
          </SurfacePanel>
        </Container>
      </section>
    </div>
  );
}
