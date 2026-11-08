'use client';

import { useState } from 'react';
import { COLOR_ROLES, DEFAULT_PROJECT_CATEGORIES, type ColorRole } from '@studio/shared-types';
import { Container } from '@/components/layout/container';
import { EditorialGrid, GridCell } from '@/components/layout/editorial-grid';
import { HairlineDivider } from '@/components/layout/hairline-divider';
import { StudioSection } from '@/components/layout/studio-section';
import { ThemeSwitcher } from '@/components/theme/theme-switcher';
import {
  ArtworkFrame,
  AvailabilityBadge,
  DisplayHeadline,
  EditorialLead,
  EmptyState,
  Eyebrow,
  FilterPill,
  FormattedText,
  Heading,
  SpecList,
  StudioButton,
  StudioLinkButton,
  SurfacePanel,
  TagChip,
} from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';

const ROLE_DESCRIPTIONS: Record<ColorRole, string> = {
  background: 'Primary canvas',
  surface: 'Editorial surface',
  surfaceElevated: 'Elevated sheet',
  textPrimary: 'Primary ink',
  textSecondary: 'Muted caption ink',
  accent: 'Interactive violet',
  accentSecondary: 'Editorial coral spot',
  border: 'Architectural hairline',
};

const SWATCH_BG_CLASSES: Record<ColorRole, string> = {
  background: 'bg-canvas',
  surface: 'bg-surface',
  surfaceElevated: 'bg-surface-elevated',
  textPrimary: 'bg-ink',
  textSecondary: 'bg-ink-muted',
  accent: 'bg-accent',
  accentSecondary: 'bg-accent-coral',
  border: 'bg-hairline',
};

export function DesignSystemShowcase() {
  const { resolvedTheme, tokens } = useTheme();
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const activePalette = tokens.colors[resolvedTheme];

  return (
    <div>
      {/* Introductory Studio Specimen Header */}
      <section className="bg-canvas pt-14 pb-20 md:pt-24 md:pb-28">
        <Container className="space-y-12">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Eyebrow index="00" withRule>
              Creative / Studio — Design System Specimen
            </Eyebrow>
            <AvailabilityBadge status="available" message="Dark & Light Themes Active" />
          </div>

          <EditorialGrid className="items-end gap-y-10">
            <GridCell mobile={4} tablet={8} desktop={9}>
              <DisplayHeadline
                as="h1"
                size="hero"
                headline="THINK. DESIGN. CREATE."
                emphasis="DESIGN."
              />
            </GridCell>

            <GridCell mobile={4} tablet={8} desktop={3} className="space-y-5">
              <EditorialLead>
                An exploration of design, technology and visual storytelling.
              </EditorialLead>
              <p className="studio-type-small text-ink-muted">
                Hybrid Minimalism × Experimental Editorial foundation. Switch themes live to inspect
                independently tuned contrast, surfaces and typography.
              </p>
              <ThemeSwitcher variant="segmented" />
            </GridCell>
          </EditorialGrid>

          <SpecList
            items={[
              { label: 'Active Theme', value: `${resolvedTheme.toUpperCase()} MODE` },
              { label: 'Typography Preset', value: tokens.typography },
              { label: 'Heading Scale', value: tokens.headingScale },
              { label: 'Grid System', value: '4 / 8 / 12 Swiss Modular' },
            ]}
          />
        </Container>
      </section>

      {/* 01 — Semantic Colour System */}
      <StudioSection
        id="tokens-color"
        index="01"
        eyebrow="Semantic Palette"
        title="Dual-Tuned Colour Architecture"
        description="Every surface, hairline and typographic ink resolves through semantic CSS custom properties validated against WCAG 2.1 contrast thresholds."
        layout={tokens.sectionLayout}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {COLOR_ROLES.map((role) => (
            <SurfacePanel key={role} padding="sm" className="space-y-4">
              <div
                className={`h-20 w-full rounded-studio-sm border border-hairline ${SWATCH_BG_CLASSES[role]}`}
              />
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="studio-type-mono uppercase text-ink font-medium">{role}</span>
                  <span className="studio-type-mono uppercase text-ink-muted">
                    {activePalette[role]}
                  </span>
                </div>
                <p className="studio-type-small text-ink-muted">{ROLE_DESCRIPTIONS[role]}</p>
              </div>
            </SurfacePanel>
          ))}
        </div>
      </StudioSection>

      {/* 02 — Controlled Typography Hierarchy */}
      <StudioSection
        id="tokens-typography"
        index="02"
        eyebrow="Typography"
        title="Expressive Fluid Scale"
        description="Syne / Space Grotesk display geometry paired with Instrument Serif editorial emphasis, Inter / Manrope prose and JetBrains Mono technical indices."
        layout={tokens.sectionLayout}
        surface="surface"
      >
        <div className="space-y-8 divide-y divide-hairline">
          <div className="space-y-2 pb-8">
            <span className="studio-type-mono uppercase text-ink-muted">
              Display Hero — clamp() fluid
            </span>
            <DisplayHeadline
              as="h3"
              size="h1"
              headline="Designing ideas into digital experiences."
              emphasis="digital experiences."
            />
          </div>

          <div className="space-y-3 py-8">
            <span className="studio-type-mono uppercase text-ink-muted">
              Editorial Lead — Instrument Serif
            </span>
            <EditorialLead>
              Typography acts as the primary architectural material — establishing pace, tension and
              clarity without decorative clutter.
            </EditorialLead>
          </div>

          <div className="space-y-3 pt-8">
            <span className="studio-type-mono uppercase text-ink-muted">
              Safe Inline Prose — Bold, Serif Italic & Validated Links
            </span>
            <FormattedText
              text={
                'Every case study and journal entry renders through a **strictly typed AST parser** supporting _editorial emphasis_ and [accessible internal routing](/work) without raw HTML injection.'
              }
            />
          </div>
        </div>
      </StudioSection>

      {/* 03 — Interactive Controls, Category Filters & Asymmetric Frames */}
      <StudioSection
        id="tokens-primitives"
        index="03"
        eyebrow="Reusable Primitives"
        title="Controls, Proportions & Empty States"
        description="Buttons, category filters, intrinsic aspect-ratio frames and curatorial empty states shared across every portfolio route."
        layout="split"
      >
        <div className="space-y-12">
          <SurfacePanel tone="elevated" className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <Heading as="h3" size="h4">
                Action Variants & Restrained Magnetic Motion
              </Heading>
              <div className="flex flex-wrap gap-2">
                <TagChip accent="purple">UI/UX Design</TagChip>
                <TagChip accent="coral">Graphic Identity</TagChip>
                <TagChip>Creative Dev</TagChip>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <StudioButton variantOverride="solid" magnetic withArrow>
                Solid Primary
              </StudioButton>
              <StudioButton variantOverride="outline" magnetic withArrow>
                Outline Variant
              </StudioButton>
              <StudioButton variantOverride="underline" withArrow>
                Editorial Underline
              </StudioButton>
              <StudioButton tone="secondary">Secondary Surface</StudioButton>
              <StudioButton tone="ghost">Ghost Action</StudioButton>
            </div>

            <HairlineDivider />

            <div className="space-y-3">
              <span className="studio-type-mono uppercase text-ink-muted block">
                Interactive Category Filter Bar
              </span>
              <div className="flex flex-wrap gap-2">
                <FilterPill
                  active={activeCategory === 'all'}
                  onSelect={() => setActiveCategory('all')}
                >
                  All Works
                </FilterPill>
                {DEFAULT_PROJECT_CATEGORIES.map((category) => (
                  <FilterPill
                    key={category.slug}
                    active={activeCategory === category.slug}
                    onSelect={() => setActiveCategory(category.slug)}
                  >
                    {category.name}
                  </FilterPill>
                ))}
              </div>
            </div>
          </SurfacePanel>

          {/* Asymmetric Intrinsic Proportion Grid */}
          <EditorialGrid className="items-start">
            <GridCell mobile={4} tablet={5} desktop={7} className="space-y-3">
              <ArtworkFrame
                image={null}
                aspect="16/10"
                placeholderLabel="01 / Landscape Case Study Frame"
              />
              <p className="studio-type-mono uppercase text-ink-muted">
                Cols 1–7 · 16:10 Editorial Showcase Proportion
              </p>
            </GridCell>

            <GridCell mobile={4} tablet={3} desktop={4} desktopStart={9} className="space-y-3">
              <ArtworkFrame image={null} aspect="4/5" placeholderLabel="02 / Poster Frame" />
              <p className="studio-type-mono uppercase text-ink-muted">
                Cols 9–12 · Asymmetric Offset Poster Proportion
              </p>
            </GridCell>
          </EditorialGrid>

          <EmptyState
            code="04"
            eyebrow="Intentional Empty State"
            title="No fabricated sample projects"
            description="In accordance with studio quality guidelines, unpopulated collections present a deliberate curatorial notice rather than stock photography or invented client credentials."
            action={
              <StudioLinkButton href="#top" tone="secondary">
                Back to Specimen Top
              </StudioLinkButton>
            }
          />
        </div>
      </StudioSection>
    </div>
  );
}
