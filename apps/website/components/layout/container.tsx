import type { ElementType, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface ContainerProps {
  as?: ElementType;
  /** `narrow` constrains editorial essays; `bleed` removes max-width for full-bleed showcases. */
  width?: 'default' | 'narrow' | 'bleed';
  children: ReactNode;
  className?: string;
}

export function Container({
  as: Tag = 'div',
  width = 'default',
  children,
  className,
}: ContainerProps) {
  return (
    <Tag
      className={cn(
        'w-full mx-auto px-[var(--studio-space-gutter)]',
        width === 'default' && 'max-w-[var(--studio-grid-max-width)]',
        width === 'narrow' && 'max-w-4xl',
        className,
      )}
    >
      {children}
    </Tag>
  );
}
