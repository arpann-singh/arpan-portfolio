import type { ElementType, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type DesktopSpan = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
export type TabletSpan = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type MobileSpan = 1 | 2 | 3 | 4;

const MOBILE_SPAN: Record<MobileSpan, string> = {
  1: 'col-span-1',
  2: 'col-span-2',
  3: 'col-span-3',
  4: 'col-span-4',
};

const TABLET_SPAN: Record<TabletSpan, string> = {
  1: 'md:col-span-1',
  2: 'md:col-span-2',
  3: 'md:col-span-3',
  4: 'md:col-span-4',
  5: 'md:col-span-5',
  6: 'md:col-span-6',
  7: 'md:col-span-7',
  8: 'md:col-span-8',
};

const DESKTOP_SPAN: Record<DesktopSpan, string> = {
  1: 'lg:col-span-1',
  2: 'lg:col-span-2',
  3: 'lg:col-span-3',
  4: 'lg:col-span-4',
  5: 'lg:col-span-5',
  6: 'lg:col-span-6',
  7: 'lg:col-span-7',
  8: 'lg:col-span-8',
  9: 'lg:col-span-9',
  10: 'lg:col-span-10',
  11: 'lg:col-span-11',
  12: 'lg:col-span-12',
};

const DESKTOP_START: Record<DesktopSpan, string> = {
  1: 'lg:col-start-1',
  2: 'lg:col-start-2',
  3: 'lg:col-start-3',
  4: 'lg:col-start-4',
  5: 'lg:col-start-5',
  6: 'lg:col-start-6',
  7: 'lg:col-start-7',
  8: 'lg:col-start-8',
  9: 'lg:col-start-9',
  10: 'lg:col-start-10',
  11: 'lg:col-start-11',
  12: 'lg:col-start-12',
};

export interface EditorialGridProps {
  as?: ElementType;
  children: ReactNode;
  className?: string;
}

/**
 * Swiss 4 / 8 / 12-column responsive layout grid driven by `--studio-space-grid-gap`.
 */
export function EditorialGrid({ as: Tag = 'div', children, className }: EditorialGridProps) {
  return <Tag className={cn('studio-editorial-grid', className)}>{children}</Tag>;
}

export interface GridCellProps {
  as?: ElementType | undefined;
  mobile?: MobileSpan | undefined;
  tablet?: TabletSpan | undefined;
  desktop?: DesktopSpan | undefined;
  /** Optional explicit column start on desktop (`1..12`) for asymmetric Swiss offsets. */
  desktopStart?: DesktopSpan | undefined;
  children: ReactNode;
  className?: string | undefined;
}

export function GridCell({
  as: Tag = 'div',
  mobile = 4,
  tablet = 8,
  desktop = 12,
  desktopStart,
  children,
  className,
}: GridCellProps) {
  return (
    <Tag
      className={cn(
        'min-w-0',
        MOBILE_SPAN[mobile],
        TABLET_SPAN[tablet],
        DESKTOP_SPAN[desktop],
        desktopStart ? DESKTOP_START[desktopStart] : undefined,
        className,
      )}
    >
      {children}
    </Tag>
  );
}
