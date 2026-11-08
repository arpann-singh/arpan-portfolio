import { StudioSection } from '@/components/layout/studio-section';
import { StudioLinkButton } from '@/components/ui/studio-button';
import { DisplayHeadline, EditorialLead, Eyebrow } from '@/components/ui/typography';

export default function NotFound() {
  return (
    <StudioSection topDivider={false} layout="centered">
      <div className="mx-auto max-w-3xl flex flex-col items-start gap-6 py-12">
        <Eyebrow index="404" withRule>
          Unindexed Coordinate
        </Eyebrow>
        <DisplayHeadline
          as="h1"
          size="h1"
          headline="This page is not in the studio archive."
          emphasis="studio archive."
        />
        <EditorialLead className="text-ink-muted">
          The requested address may have moved, been unpublished, or never existed. Return to the
          studio index to explore published works.
        </EditorialLead>
        <div className="pt-2">
          <StudioLinkButton href="/" size="lg" magnetic withArrow>
            Return to Studio Index
          </StudioLinkButton>
        </div>
      </div>
    </StudioSection>
  );
}
