import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface TagChipProps {
  children: ReactNode;
  accent?: 'neutral' | 'purple' | 'coral';
  className?: string;
}

/** Non-interactive editorial metadata tag (discipline, tool, EXIF lens). */
export function TagChip({ children, accent = 'neutral', className }: TagChipProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 border border-hairline bg-surface px-2.5 py-1 rounded-studio-sm studio-type-mono uppercase text-ink-muted',
        className,
      )}
    >
      {accent !== 'neutral' ? (
        <span
          aria-hidden="true"
          className={cn(
            'h-1.5 w-1.5 rounded-full',
            accent === 'purple' ? 'bg-accent' : 'bg-accent-coral',
          )}
        />
      ) : null}
      <span>{children}</span>
    </span>
  );
}

export interface FilterPillProps {
  active: boolean;
  onSelect: () => void;
  count?: number;
  children: ReactNode;
  className?: string;
}

/** Accessible category filter pill (`aria-pressed`) for Selected Works, Graphic Design & Photography. */
export function FilterPill({ active, onSelect, count, children, className }: FilterPillProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onSelect}
      className={cn(
        'inline-flex min-h-11 sm:min-h-10 shrink-0 whitespace-nowrap items-center gap-2 rounded-studio-pill border px-4 py-1.5 studio-type-mono uppercase transition-colors cursor-pointer active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
        active
          ? 'border-ink bg-ink text-canvas'
          : 'border-hairline bg-surface text-ink-muted hover:border-ink hover:text-ink',
        className,
      )}
    >
      <span>{children}</span>
      {count !== undefined ? (
        <span
          className={cn('text-[0.7em] tabular-nums', active ? 'text-canvas/75' : 'text-ink-muted')}
        >
          ({count})
        </span>
      ) : null}
    </button>
  );
}
