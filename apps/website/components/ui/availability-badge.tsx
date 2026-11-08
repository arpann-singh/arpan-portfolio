import type { AvailabilityStatus } from '@studio/shared-types';
import { cn } from '@/lib/cn';

const DEFAULT_LABELS: Record<AvailabilityStatus, string> = {
  available: 'Available for Roles',
  limited: 'Limited Availability',
  unavailable: 'Currently Booked',
};

const DOT_CLASSES: Record<AvailabilityStatus, string> = {
  available: 'bg-emerald-500',
  limited: 'bg-amber-500',
  unavailable: 'bg-ink-muted',
};

export interface AvailabilityBadgeProps {
  status: AvailabilityStatus;
  message?: string | null;
  compact?: boolean;
  className?: string;
}

export function AvailabilityBadge({
  status,
  message,
  compact = false,
  className,
}: AvailabilityBadgeProps) {
  // If a concise custom message is provided (<= 26 chars), use it.
  // Otherwise, use the concise standard label so the pill remains sleek, razor-sharp, and balanced.
  const isMessageShort = Boolean(
    message && message.trim().length > 0 && message.trim().length <= 26,
  );
  const labelText = isMessageShort && message ? message.trim() : DEFAULT_LABELS[status];
  const fullTooltip =
    message && message.trim().length > 0 ? message.trim() : DEFAULT_LABELS[status];

  return (
    <div
      title={fullTooltip}
      className={cn(
        'inline-flex items-center gap-2 studio-type-mono text-[10px] sm:text-[11px] uppercase tracking-wider text-ink font-medium select-none',
        !compact &&
          'border border-hairline/80 bg-surface/90 px-2.5 py-1 rounded-full shadow-2xs backdrop-blur-xs hover:border-ink/30 transition-colors',
        className,
      )}
    >
      <span className="relative flex h-1.5 w-1.5 shrink-0" aria-hidden="true">
        {status === 'available' ? (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60 motion-reduce:hidden" />
        ) : null}
        <span className={cn('relative inline-flex h-1.5 w-1.5 rounded-full', DOT_CLASSES[status])} />
      </span>
      <span className="truncate">{labelText}</span>
    </div>
  );
}
