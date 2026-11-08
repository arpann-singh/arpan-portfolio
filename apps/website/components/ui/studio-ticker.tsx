'use client';

import { useMotionSettings } from '@/hooks/use-motion-settings';
import { cn } from '@/lib/cn';

interface StudioTickerProps {
  items: readonly string[];
  className?: string | undefined;
}

/**
 * Editorial studio ticker ribbon with hardware-accelerated infinite horizontal loop.
 * Pauses on pointer hover and gracefully shows a clean static list under reduced motion.
 */
export function StudioTicker({ items, className }: StudioTickerProps) {
  const motion = useMotionSettings();

  if (motion.reducedMotion) {
    return (
      <div className={cn('overflow-hidden border-y border-hairline py-3 select-none', className)}>
        <div className="flex flex-wrap items-center justify-center gap-6 studio-type-mono uppercase text-xs text-ink-muted">
          {items.map((item, idx) => (
            <span key={idx} className="flex items-center gap-6">
              <span>{item}</span>
              <span aria-hidden="true" className="text-accent">
                ✦
              </span>
            </span>
          ))}
        </div>
      </div>
    );
  }

  // Duplicate items to ensure a seamless infinite marquee loop
  const repeated = [...items, ...items, ...items, ...items];

  return (
    <div
      aria-hidden="true"
      className={cn(
        'group relative w-full overflow-hidden border-y border-hairline py-3.5 select-none bg-surface/50 backdrop-blur-sm',
        className,
      )}
    >
      <div className="flex w-max animate-marquee items-center gap-8 group-hover:[animation-play-state:paused]">
        {repeated.map((item, idx) => (
          <div
            key={idx}
            className="flex items-center gap-8 studio-type-mono text-xs uppercase tracking-widest text-ink-muted transition-colors group-hover:text-ink"
          >
            <span>{item}</span>
            <span className="text-accent">✦</span>
          </div>
        ))}
      </div>
    </div>
  );
}
