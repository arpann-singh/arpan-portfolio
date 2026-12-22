import { useId, type ReactNode } from 'react';
import type { SectionLayoutId } from '@studio/shared-types';
import { Container } from '@/components/layout/container';
import { EditorialGrid, GridCell } from '@/components/layout/editorial-grid';
import { HairlineDivider } from '@/components/layout/hairline-divider';
import { Eyebrow, Heading } from '@/components/ui/typography';
import { cn } from '@/lib/cn';

export interface StudioSectionProps {
  id?: string | undefined;
  /** Two-digit section number such as `"01"`. */
  index?: string | undefined;
  eyebrow?: string | null | undefined;
  title?: string | null | undefined;
  description?: string | null | undefined;
  /** Controlled by CMS `DesignTokensContent.sectionLayout` or overridden per section. */
  layout?: SectionLayoutId | undefined;
  /** Optional CTA / filter controls placed in the section header. */
  action?: ReactNode | undefined;
  topDivider?: boolean | undefined;
  surface?: 'canvas' | 'surface' | undefined;
  /** Render Swiss architectural corner brackets ┌ ┐ └ ┘ */
  framed?: boolean | undefined;
  backgroundGraphic?: ReactNode | undefined;
  sectionIcon?: ReactNode | undefined;
  children: ReactNode;
  className?: string | undefined;
}

/**
 * Modular editorial section supporting the three CMS-selectable compositions:
 * - `asymmetric`: sticky index/eyebrow rail in cols 1–4 + wide content field in cols 5–12.
 * - `split`: 5 / 7 architectural header split above a full 12-column canvas.
 * - `centered`: composed editorial header centred above the content grid.
 */
export function StudioSection({
  id,
  index,
  eyebrow,
  title,
  description,
  layout = 'asymmetric',
  action,
  topDivider = true,
  surface = 'canvas',
  framed = true,
  backgroundGraphic,
  sectionIcon,
  children,
  className,
}: StudioSectionProps) {
  const autoHeadingId = useId();
  const headingId = title ? `${id ?? autoHeadingId}-heading` : undefined;
  const hasHeader = Boolean(eyebrow || title || description || action);

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      data-cms-section-container={id}
      data-cms-section-id={id}
      data-cms-section-index={index}
      data-cms-section-title={title || eyebrow || id}
      data-cms-section-layout={layout}
      className={cn(
        'relative group/studio-section py-4 md:py-6 transition-all',
        className
      )}
    >
      <Container>
        <div className="editorial-paper-card relative rounded-2xl md:rounded-3xl px-5 py-8 sm:px-8 sm:py-10 md:px-11 md:py-12 overflow-hidden">
          {/* Optional Background Animated SVG Graphic */}
          {backgroundGraphic ? (
            <div className="pointer-events-none select-none absolute inset-0 z-0 overflow-hidden opacity-45" aria-hidden="true">
              {backgroundGraphic}
            </div>
          ) : null}

          {/* Editorial Cross-Grid Accent */}
          {framed ? (
            <div className="pointer-events-none select-none absolute top-5 right-6 hidden sm:grid editorial-cross-grid z-1" aria-hidden="true">
              <span>×</span><span>×</span><span>×</span><span>×</span><span>×</span><span>×</span>
              <span>×</span><span>×</span><span>×</span><span>×</span><span>×</span><span>×</span>
            </div>
          ) : null}

          {topDivider ? (
            <div className="relative z-1 mb-6">
              <HairlineDivider marks index={index} eyebrow={eyebrow} />
            </div>
          ) : null}

          <div className="relative z-1" data-cms-section-content="true">
        {layout === 'asymmetric' && hasHeader ? (
          <EditorialGrid className="items-start">
            <GridCell
              mobile={4}
              tablet={8}
              desktop={4}
              className="lg:sticky lg:top-28 space-y-4 pb-4 lg:pb-0"
            >
              <div className="flex items-center gap-2.5">
                {sectionIcon ? (
                  <span className="inline-flex items-center justify-center h-6 w-6 rounded-studio-sm border border-hairline/80 bg-surface/80 text-accent shrink-0 shadow-sm">
                    {sectionIcon}
                  </span>
                ) : null}
                {eyebrow ? <Eyebrow index={index}>{eyebrow}</Eyebrow> : null}
              </div>
              {title ? (
                <div className="space-y-0.5">
                  {eyebrow ? (
                    <span className="editorial-script block text-xl sm:text-2xl leading-none">
                      {eyebrow.toLowerCase()}
                    </span>
                  ) : null}
                  <Heading as="h2" size="h2" id={headingId}>
                    {title}
                  </Heading>
                </div>
              ) : null}
              {description ? (
                <p className="studio-type-body text-ink-muted max-w-[38ch] text-pretty">
                  {description}
                </p>
              ) : null}
              {action ? <div className="pt-2">{action}</div> : null}
            </GridCell>

            <GridCell mobile={4} tablet={8} desktop={8}>
              {children}
            </GridCell>
          </EditorialGrid>
        ) : null}

        {layout === 'split' && hasHeader ? (
          <div className="space-y-[var(--studio-space-stack-lg)]">
            <EditorialGrid className="items-end">
              <GridCell mobile={4} tablet={5} desktop={7} className="space-y-4">
                <div className="flex items-center gap-2.5">
                  {sectionIcon ? (
                    <span className="inline-flex items-center justify-center h-6 w-6 rounded-studio-sm border border-hairline/80 bg-surface/80 text-accent shrink-0 shadow-sm">
                      {sectionIcon}
                    </span>
                  ) : null}
                  {eyebrow ? (
                    <Eyebrow index={index} withRule>
                      {eyebrow}
                    </Eyebrow>
                  ) : null}
                </div>
                {title ? (
                  <div className="space-y-0.5">
                    {eyebrow ? (
                      <span className="editorial-script block text-xl sm:text-2xl leading-none">
                        {eyebrow.toLowerCase()}
                      </span>
                    ) : null}
                    <Heading as="h2" size="h1" id={headingId}>
                      {title}
                    </Heading>
                  </div>
                ) : null}
              </GridCell>
              <GridCell
                mobile={4}
                tablet={3}
                desktop={5}
                className="flex flex-col items-start lg:items-end justify-between gap-4"
              >
                {description ? (
                  <p className="studio-type-body text-ink-muted max-w-[44ch] lg:text-right text-pretty">
                    {description}
                  </p>
                ) : null}
                {action}
              </GridCell>
            </EditorialGrid>
            <div>{children}</div>
          </div>
        ) : null}

        {layout === 'centered' && hasHeader ? (
          <div className="space-y-[var(--studio-space-stack-lg)]">
            <div className="mx-auto max-w-3xl text-center space-y-4 flex flex-col items-center">
              <div className="flex items-center gap-2.5">
                {sectionIcon ? (
                  <span className="inline-flex items-center justify-center h-6 w-6 rounded-studio-sm border border-hairline/80 bg-surface/80 text-accent shrink-0 shadow-sm">
                    {sectionIcon}
                  </span>
                ) : null}
                {eyebrow ? <Eyebrow index={index}>{eyebrow}</Eyebrow> : null}
              </div>
              {title ? (
                <div className="space-y-0.5">
                  {eyebrow ? (
                    <span className="editorial-script block text-xl sm:text-2xl leading-none">
                      {eyebrow.toLowerCase()}
                    </span>
                  ) : null}
                  <Heading as="h2" size="h1" id={headingId}>
                    {title}
                  </Heading>
                </div>
              ) : null}
              {description ? (
                <p className="studio-type-body text-ink-muted max-w-[54ch] text-pretty">
                  {description}
                </p>
              ) : null}
              {action ? <div className="pt-2">{action}</div> : null}
            </div>
            <div>{children}</div>
          </div>
        ) : null}

        {!hasHeader ? children : null}
          </div>
        </div>
      </Container>
    </section>
  );
}
