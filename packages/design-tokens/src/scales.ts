import type { RadiusScaleId, SpacingScaleId } from '@studio/shared-types';

export interface SpacingScaleDefinition {
  id: SpacingScaleId;
  label: string;
  /** Vertical padding between major page sections (CSS `clamp()`). */
  sectionY: string;
  /** Outer page gutter (CSS `clamp()`). */
  containerGutter: string;
  /** Asymmetric editorial grid gap (CSS `clamp()`). */
  gridGap: string;
  /** Vertical rhythm inside content stacks. */
  stackSm: string;
  stackMd: string;
  stackLg: string;
}

export const SPACING_SCALES: Record<SpacingScaleId, SpacingScaleDefinition> = {
  compact: {
    id: 'compact',
    label: 'Compact Studio',
    sectionY: 'clamp(4rem, 7vw, 6.5rem)',
    containerGutter: 'clamp(1.25rem, 3.5vw, 3rem)',
    gridGap: 'clamp(1rem, 2vw, 1.75rem)',
    stackSm: '0.75rem',
    stackMd: '1.5rem',
    stackLg: '2.75rem',
  },
  comfortable: {
    id: 'comfortable',
    label: 'Editorial Rhythm',
    sectionY: 'clamp(5.25rem, 9.5vw, 9rem)',
    containerGutter: 'clamp(1.25rem, 4vw, 4rem)',
    gridGap: 'clamp(1.25rem, 2.5vw, 2.25rem)',
    stackSm: '1rem',
    stackMd: '2rem',
    stackLg: '3.75rem',
  },
  airy: {
    id: 'airy',
    label: 'Gallery Exhibition',
    sectionY: 'clamp(6.5rem, 12vw, 11.5rem)',
    containerGutter: 'clamp(1.5rem, 5vw, 5rem)',
    gridGap: 'clamp(1.5rem, 3.2vw, 3rem)',
    stackSm: '1.25rem',
    stackMd: '2.5rem',
    stackLg: '4.75rem',
  },
};

export interface RadiusScaleDefinition {
  id: RadiusScaleId;
  label: string;
  /** Numeric pixel values usable directly in React Native and serialised to `px` on web. */
  px: {
    none: number;
    sm: number;
    md: number;
    lg: number;
    pill: number;
  };
}

export const RADIUS_SCALES: Record<RadiusScaleId, RadiusScaleDefinition> = {
  sharp: {
    id: 'sharp',
    label: 'Swiss Sharp',
    px: { none: 0, sm: 2, md: 4, lg: 6, pill: 9999 },
  },
  soft: {
    id: 'soft',
    label: 'Refined Architectural',
    px: { none: 0, sm: 4, md: 8, lg: 14, pill: 9999 },
  },
  round: {
    id: 'round',
    label: 'Tactile Studio',
    px: { none: 0, sm: 8, md: 14, lg: 22, pill: 9999 },
  },
};

/** Numeric 4-point base spacing tokens shared with the Android CMS. */
export const SPACE_PX = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
  20: 80,
} as const;

export const BREAKPOINTS_PX = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const;

export const EDITORIAL_GRID = {
  maxWidthPx: 1480,
  columnsDesktop: 12,
  columnsTablet: 8,
  columnsMobile: 4,
} as const;
