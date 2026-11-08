import { Eye } from 'lucide-react';
import { Container } from '@/components/layout/container';

/**
 * Visible banner rendered only when Next.js Draft Mode has been activated with a
 * signed administrator preview token from the CMS.
 */
export function DraftModeBanner() {
  return (
    <div
      role="region"
      aria-label="Draft preview notice"
      className="border-b border-hairline bg-surface-elevated py-2.5 text-ink"
    >
      <Container className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2.5 studio-type-mono uppercase">
          <Eye className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          <span>Draft Preview Active — Viewing unpublished CMS revisions</span>
        </div>
        <a
          href="/api/preview/exit"
          className="studio-type-mono uppercase text-accent underline underline-offset-4 hover:text-ink transition-colors"
        >
          Exit Preview
        </a>
      </Container>
    </div>
  );
}
