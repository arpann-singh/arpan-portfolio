import {
  SKILL_GROUPS,
  type EducationContent,
  type ExperienceContent,
  type PhotoContent,
  type ProfileContent,
  type PublishedItem,
  type SectionLayoutId,
  type SkillContent,
  type SkillGroup,
} from '@studio/shared-types';
import { RevealBlock } from '@/animations/animated-text';
import { Container } from '@/components/layout/container';
import { EditorialGrid, GridCell } from '@/components/layout/editorial-grid';
import { StudioSection } from '@/components/layout/studio-section';
import {
  ArtworkFrame,
  AvailabilityBadge,
  DisplayHeadline,
  EditorialLead,
  EmptyState,
  Eyebrow,
  FormattedText,
  Heading,
  SpecList,
  StudioLinkButton,
  SurfacePanel,
  TagChip,
} from '@/components/ui';

const SKILL_GROUP_LABELS: Record<SkillGroup, string> = {
  design: 'UI/UX & Product Design',
  graphic: 'Graphic & Brand Systems',
  development: 'Creative Engineering',
  photography: 'Photography & Direction',
  tools: 'Core Instruments & Tools',
  other: 'Additional Capabilities',
};

export interface AboutViewProps {
  profile: ProfileContent;
  skills: readonly PublishedItem<SkillContent>[];
  experience: readonly PublishedItem<ExperienceContent>[];
  education: readonly PublishedItem<EducationContent>[];
  photos: readonly PublishedItem<PhotoContent>[];
  sectionLayout: SectionLayoutId;
}

export function AboutView({
  profile,
  skills,
  experience,
  education,
  photos,
  sectionLayout,
}: AboutViewProps) {
  const groupedSkills = SKILL_GROUPS.map((group) => ({
    group,
    label: SKILL_GROUP_LABELS[group],
    items: skills.filter((s) => s.group === group),
  })).filter((entry) => entry.items.length > 0);

  const metaItems = [
    { label: 'Practice', value: profile.roleTitle },
    { label: 'Location', value: profile.location },
    {
      label: 'Direct Contact',
      value: profile.publicEmail ? (
        <a
          href={`mailto:${profile.publicEmail}`}
          className="underline decoration-accent underline-offset-4 hover:text-accent"
        >
          {profile.publicEmail}
        </a>
      ) : null,
    },
  ];

  return (
    <div className="pb-16">
      {/* Studio Portrait & Introduction ("ABOUT ME" Editorial Spread) */}
      <section className="pt-8 pb-8 md:pt-12 md:pb-12">
        <Container>
          <div className="editorial-paper-card rounded-2xl md:rounded-3xl p-6 sm:p-8 md:p-12 space-y-10">
            <EditorialGrid className="items-center gap-y-10">
              <GridCell mobile={4} tablet={8} desktop={5}>
                <div className="editorial-window-frame">
                  <div className="editorial-window-bar">
                    <div className="editorial-window-dots" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                    </div>
                    <span className="studio-type-mono text-[10px] uppercase tracking-widest text-ink-muted">
                      about me
                    </span>
                  </div>
                  <div className="p-3 sm:p-4 bg-surface">
                    <ArtworkFrame
                      image={profile.portrait}
                      aspect="4/5"
                      priority
                      placeholderLabel={profile.displayName || 'Studio Portrait'}
                      sizes="(min-width: 1024px) 38vw, 100vw"
                    />
                  </div>
                </div>
              </GridCell>

              <GridCell mobile={4} tablet={8} desktop={7} className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-4">
                    <Eyebrow index="04" withRule>
                      About &amp; Practice
                    </Eyebrow>
                    <AvailabilityBadge
                      status={profile.availability.status}
                      message={profile.availability.message}
                    />
                  </div>
                  <div className="editorial-cross-grid w-fit hidden sm:grid" aria-hidden="true">
                    <span>×</span><span>×</span><span>×</span><span>×</span><span>×</span><span>×</span>
                    <span>×</span><span>×</span><span>×</span><span>×</span><span>×</span><span>×</span>
                  </div>
                </div>

                <DisplayHeadline
                  as="h1"
                  size="h1"
                  headline={
                    profile.displayName.trim().length > 0
                      ? `${profile.displayName} — ${profile.roleTitle}`
                      : profile.roleTitle
                  }
                  emphasis={profile.roleTitle}
                />

                <EditorialLead className="text-ink">{profile.shortBio}</EditorialLead>

                <FormattedText text={profile.introduction} />

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <StudioLinkButton href="/contact" tone="primary" magnetic withArrow>
                    Collaborate
                  </StudioLinkButton>
                  {profile.resumeUrl ? (
                    <StudioLinkButton href={profile.resumeUrl} external tone="secondary" withArrow>
                      Curriculum Vitae
                    </StudioLinkButton>
                  ) : null}
                </div>
              </GridCell>
            </EditorialGrid>

            <SpecList items={metaItems} columns={4} />
          </div>
        </Container>
      </section>

      {/* Design Philosophy & Identity */}
      {profile.philosophy || profile.professionalIdentity ? (
        <StudioSection
          index="01"
          eyebrow="Philosophy"
          title="Design Principles & Perspective"
          layout={sectionLayout}
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {profile.philosophy ? (
              <SurfacePanel tone="surface" padding="lg" indexLabel="01 / DESIGN PHILOSOPHY">
                <FormattedText text={profile.philosophy} variant="lead" />
              </SurfacePanel>
            ) : null}
            {profile.professionalIdentity ? (
              <SurfacePanel tone="surface" padding="lg" indexLabel="02 / CREATIVE IDENTITY">
                <FormattedText text={profile.professionalIdentity} />
              </SurfacePanel>
            ) : null}
          </div>
        </StudioSection>
      ) : null}

      {/* Skills & Capabilities */}
      <StudioSection
        index="02"
        eyebrow="Capabilities"
        title="Disciplines, Craft & Instruments"
        description="Grouped by practice area — structured around real capabilities and daily tools rather than arbitrary percentage bars."
        layout={sectionLayout}
      >
        {groupedSkills.length === 0 ? (
          <EmptyState
            code="02"
            eyebrow="Skills Matrix"
            title="Capabilities and instruments are managed in the studio CMS."
            description="Publish skills and tools across Design, Graphic Identity, Creative Engineering, and Photography to populate this index."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {groupedSkills.map((group, idx) => (
              <RevealBlock key={group.group} delay={(idx % 2) * 0.06}>
                <SurfacePanel
                  tone="surface"
                  padding="md"
                  indexLabel={`0${idx + 1} / ${group.group.toUpperCase()}`}
                  className="h-full"
                >
                  <div className="space-y-4">
                    <Heading as="h3" size="h4">
                      {group.label}
                    </Heading>
                    <div className="flex flex-wrap gap-2">
                      {group.items.map((item) => (
                        <TagChip
                          key={item.id}
                          accent={item.kind === 'skill' ? 'purple' : 'neutral'}
                        >
                          {item.name}
                        </TagChip>
                      ))}
                    </div>
                  </div>
                </SurfacePanel>
              </RevealBlock>
            ))}
          </div>
        )}
      </StudioSection>

      {/* Experience & Education Timeline */}
      {experience.length > 0 || education.length > 0 ? (
        <StudioSection
          index="03"
          eyebrow="Chronology"
          title="Experience & Academic Background"
          layout={sectionLayout}
        >
          <div className="space-y-12">
            {experience.length > 0 ? (
              <div className="space-y-6">
                <Eyebrow withRule>Experience</Eyebrow>
                <div className="divide-y divide-hairline border-y border-hairline">
                  {experience.map((exp) => (
                    <div
                      key={exp.id}
                      className="py-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-start"
                    >
                      <div className="md:col-span-4 space-y-1">
                        <p className="studio-type-mono uppercase text-accent">
                          {exp.startDate} — {exp.endDate ?? 'Present'}
                        </p>
                        {exp.location ? (
                          <p className="studio-type-mono uppercase text-ink-muted">
                            {exp.location}
                          </p>
                        ) : null}
                      </div>
                      <div className="md:col-span-8 space-y-3">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h3 className="studio-type-h4 font-semibold text-ink">{exp.role}</h3>
                          <span className="studio-type-small font-medium text-ink-muted">
                            {exp.organization}
                          </span>
                        </div>
                        {exp.summary ? <FormattedText text={exp.summary} variant="small" /> : null}
                        {exp.highlights.length > 0 ? (
                          <ul className="space-y-1.5 pt-1 studio-type-small text-ink-muted list-disc pl-5">
                            {exp.highlights.map((line, i) => (
                              <li key={i}>{line}</li>
                            ))}
                          </ul>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {education.length > 0 ? (
              <div className="space-y-6">
                <Eyebrow withRule>Education</Eyebrow>
                <div className="divide-y divide-hairline border-y border-hairline">
                  {education.map((edu) => (
                    <div
                      key={edu.id}
                      className="py-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-start"
                    >
                      <div className="md:col-span-4 studio-type-mono uppercase text-ink-muted">
                        {edu.startDate} — {edu.endDate ?? 'Present'}
                      </div>
                      <div className="md:col-span-8 space-y-2">
                        <h3 className="studio-type-h4 font-semibold text-ink">
                          {edu.qualification}
                          {edu.field ? ` · ${edu.field}` : ''}
                        </h3>
                        <p className="studio-type-small text-ink-muted">{edu.institution}</p>
                        {edu.summary ? <FormattedText text={edu.summary} variant="small" /> : null}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </StudioSection>
      ) : null}

      {/* Creative Interests & Photographic Explorations */}
      {profile.interests.length > 0 || photos.length > 0 ? (
        <StudioSection
          index="04"
          eyebrow="Explorations"
          title="Visual Curiosity Beyond the Screen"
          action={
            <StudioLinkButton href="/photography" tone="secondary" size="sm" withArrow>
              Photography Archive
            </StudioLinkButton>
          }
          layout={sectionLayout}
        >
          <div className="space-y-8">
            {profile.interests.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {profile.interests.map((interest) => (
                  <TagChip key={interest} accent="coral">
                    {interest}
                  </TagChip>
                ))}
              </div>
            ) : null}

            {photos.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {photos.slice(0, 4).map((photo) => (
                  <ArtworkFrame
                    key={photo.id}
                    image={photo.image}
                    aspect="3/2"
                    placeholderLabel={photo.title ?? 'Visual Study'}
                    sizes="(min-width: 768px) 38vw, 100vw"
                  />
                ))}
              </div>
            ) : null}
          </div>
        </StudioSection>
      ) : null}
    </div>
  );
}
