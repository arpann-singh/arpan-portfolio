'use client';

import { useEffect } from 'react';
import { RefreshCw, ArrowLeft } from 'lucide-react';
import { StudioSection } from '@/components/layout/studio-section';
import { StudioButton, StudioLinkButton } from '@/components/ui/studio-button';
import { DisplayHeadline, EditorialLead, Eyebrow } from '@/components/ui/typography';

export interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Editorial error boundary for the public website.
 * Captures route-level failures, preserves studio visual hierarchy,
 * logs the error client-side, and offers a graceful retry action without exposing stack traces.
 */
export default function ErrorBoundary({ error, reset }: ErrorProps) {
  useEffect(() => {
    // In production, errors can be reported to a client monitoring service if configured.
    console.error('Studio Route Error caught by boundary:', error);
  }, [error]);

  return (
    <StudioSection topDivider={false} layout="centered" className="py-20">
      <div className="mx-auto max-w-2xl flex flex-col items-start gap-6">
        <Eyebrow index="500" withRule>
          Disrupted Sequence
        </Eyebrow>
        <DisplayHeadline
          as="h1"
          size="h1"
          headline="An unexpected interruption occurred."
          emphasis="interruption occurred."
        />
        <EditorialLead className="text-ink-muted">
          The requested studio view encountered a rendering issue. You can retry loading this
          experience or return safely to the primary portfolio index.
        </EditorialLead>

        {error.digest ? (
          <p className="studio-type-mono uppercase text-xs text-ink-muted/70 tracking-wider">
            Diagnostic reference: {error.digest}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <StudioButton type="button" onClick={() => reset()} tone="primary" size="md">
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Retry Experience</span>
          </StudioButton>
          <StudioLinkButton href="/" tone="secondary" size="md">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Return to Studio</span>
          </StudioLinkButton>
        </div>
      </div>
    </StudioSection>
  );
}
