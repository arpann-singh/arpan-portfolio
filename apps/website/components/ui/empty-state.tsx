import type { ReactNode } from 'react';
import { Eyebrow, Heading } from '@/components/ui/typography';
import { cn } from '@/lib/cn';

export interface EmptyStateProps {
  code?: string | undefined;
  eyebrow?: string | undefined;
  title: string;
  description: string;
  action?: ReactNode | undefined;
  className?: string | undefined;
}

/**
 * Intentionally art-directed empty state used when a portfolio collection or category
 * filter currently has zero published entries.
 */
export function EmptyState({
  code = '00',
  eyebrow = 'Curatorial Archive',
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'border border-hairline bg-surface rounded-studio-lg p-8 md:p-12 flex flex-col items-start gap-5',
        className,
      )}
    >
      <Eyebrow index={code} withRule>
        {eyebrow}
      </Eyebrow>
      <Heading as="h3" size="h3">
        {title}
      </Heading>
      <p className="studio-type-body text-ink-muted max-w-[54ch] text-pretty">{description}</p>
      {action ? <div className="pt-2">{action}</div> : null}
    </div>
  );
}
