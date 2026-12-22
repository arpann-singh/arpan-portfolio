import type { ReactNode } from 'react';
import { MonoMeta } from '@/components/ui/typography';
import { cn } from '@/lib/cn';

export interface SurfacePanelProps {
  tone?: 'surface' | 'elevated' | 'canvas' | undefined;
  padding?: 'sm' | 'md' | 'lg' | undefined;
  indexLabel?: string | undefined;
  children: ReactNode;
  className?: string | undefined;
}

export function SurfacePanel({
  tone = 'surface',
  padding = 'md',
  indexLabel,
  children,
  className,
}: SurfacePanelProps) {
  return (
    <div
      className={cn(
        'relative border border-hairline rounded-studio-lg transition-shadow duration-300',
        tone === 'surface' && 'editorial-paper-card bg-surface',
        tone === 'elevated' && 'editorial-paper-card bg-surface-elevated',
        tone === 'canvas' && 'bg-canvas',
        padding === 'sm' && 'p-4 md:p-5',
        padding === 'md' && 'p-6 md:p-8',
        padding === 'lg' && 'p-8 md:p-11',
        className,
      )}
    >
      {indexLabel ? (
        <div className="mb-4 studio-type-mono uppercase text-ink-muted">{indexLabel}</div>
      ) : null}
      {children}
    </div>
  );
}

export interface SpecItem {
  label: string;
  value: ReactNode;
}

export interface SpecListProps {
  items: readonly SpecItem[];
  columns?: 2 | 4;
  className?: string;
}

/** Semantic `<dl>` metadata specification table for case studies and exhibitions. */
export function SpecList({ items, columns = 4, className }: SpecListProps) {
  const visible = items.filter(
    (item) => item.value !== null && item.value !== undefined && item.value !== '',
  );
  if (visible.length === 0) {
    return null;
  }

  return (
    <dl
      className={cn(
        'grid gap-6 border-y border-hairline py-6',
        columns === 4 ? 'grid-cols-2 lg:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2',
        className,
      )}
    >
      {visible.map((item) => (
        <MonoMeta key={item.label} label={item.label} value={item.value} />
      ))}
    </dl>
  );
}
