import type { HeadingScaleId, TypographyPresetId } from '@studio/shared-types';

export interface FontFamilyPreset {
  id: TypographyPresetId;
  label: string;
  display: { family: string; fallback: string };
  body: { family: string; fallback: string };
  editorial: { family: string; fallback: string };
  mono: { family: string; fallback: string };
}

export const TYPOGRAPHY_PRESETS: Record<TypographyPresetId, FontFamilyPreset> = {
  'syne-inter': {
    id: 'syne-inter',
    label: 'Syne + Inter + Instrument Serif',
    display: { family: 'Syne', fallback: 'system-ui, -apple-system, sans-serif' },
    body: { family: 'Inter', fallback: 'system-ui, -apple-system, sans-serif' },
    editorial: { family: 'Instrument Serif', fallback: 'Georgia, Cambria, serif' },
    mono: { family: 'JetBrains Mono', fallback: 'ui-monospace, SFMono-Regular, monospace' },
  },
  'grotesk-manrope': {
    id: 'grotesk-manrope',
    label: 'Space Grotesk + Manrope + Instrument Serif',
    display: { family: 'Space Grotesk', fallback: 'system-ui, -apple-system, sans-serif' },
    body: { family: 'Manrope', fallback: 'system-ui, -apple-system, sans-serif' },
    editorial: { family: 'Instrument Serif', fallback: 'Georgia, Cambria, serif' },
    mono: { family: 'JetBrains Mono', fallback: 'ui-monospace, SFMono-Regular, monospace' },
  },
};

export interface FluidTypeStep {
  /** Responsive CSS `clamp()` value for the web portfolio. */
  fontSize: string;
  lineHeight: number;
  letterSpacing: string;
}

export interface FluidTypeScale {
  id: HeadingScaleId;
  label: string;
  hero: FluidTypeStep;
  h1: FluidTypeStep;
  h2: FluidTypeStep;
  h3: FluidTypeStep;
  h4: FluidTypeStep;
  lead: FluidTypeStep;
  body: FluidTypeStep;
  small: FluidTypeStep;
  mono: FluidTypeStep;
}

export const HEADING_SCALES: Record<HeadingScaleId, FluidTypeScale> = {
  restrained: {
    id: 'restrained',
    label: 'Restrained Swiss',
    hero: {
      fontSize: 'clamp(2.5rem, 4.4vw + 0.5rem, 4.25rem)',
      lineHeight: 0.98,
      letterSpacing: '-0.03em',
    },
    h1: {
      fontSize: 'clamp(2.25rem, 4.2vw + 0.85rem, 4rem)',
      lineHeight: 1.04,
      letterSpacing: '-0.03em',
    },
    h2: {
      fontSize: 'clamp(1.75rem, 2.8vw + 0.75rem, 2.75rem)',
      lineHeight: 1.1,
      letterSpacing: '-0.025em',
    },
    h3: {
      fontSize: 'clamp(1.35rem, 1.6vw + 0.75rem, 1.875rem)',
      lineHeight: 1.2,
      letterSpacing: '-0.015em',
    },
    h4: {
      fontSize: 'clamp(1.125rem, 0.8vw + 0.85rem, 1.375rem)',
      lineHeight: 1.3,
      letterSpacing: '-0.01em',
    },
    lead: {
      fontSize: 'clamp(1.15rem, 0.9vw + 0.9rem, 1.45rem)',
      lineHeight: 1.5,
      letterSpacing: '-0.005em',
    },
    body: {
      fontSize: 'clamp(1rem, 0.25vw + 0.94rem, 1.0625rem)',
      lineHeight: 1.65,
      letterSpacing: '0em',
    },
    small: {
      fontSize: 'clamp(0.84rem, 0.15vw + 0.8rem, 0.9rem)',
      lineHeight: 1.5,
      letterSpacing: '0.005em',
    },
    mono: {
      fontSize: 'clamp(0.75rem, 0.15vw + 0.72rem, 0.8125rem)',
      lineHeight: 1.4,
      letterSpacing: '0.08em',
    },
  },
  editorial: {
    id: 'editorial',
    label: 'Experimental Editorial',
    hero: {
      fontSize: 'clamp(2.65rem, 5vw + 0.5rem, 4.75rem)',
      lineHeight: 0.98,
      letterSpacing: '-0.035em',
    },
    h1: {
      fontSize: 'clamp(2.5rem, 5.4vw + 0.9rem, 5rem)',
      lineHeight: 1.0,
      letterSpacing: '-0.035em',
    },
    h2: {
      fontSize: 'clamp(1.9rem, 3.4vw + 0.8rem, 3.35rem)',
      lineHeight: 1.06,
      letterSpacing: '-0.028em',
    },
    h3: {
      fontSize: 'clamp(1.45rem, 2vw + 0.8rem, 2.15rem)',
      lineHeight: 1.16,
      letterSpacing: '-0.02em',
    },
    h4: {
      fontSize: 'clamp(1.15rem, 1vw + 0.85rem, 1.5rem)',
      lineHeight: 1.28,
      letterSpacing: '-0.012em',
    },
    lead: {
      fontSize: 'clamp(1.22rem, 1.1vw + 0.92rem, 1.625rem)',
      lineHeight: 1.48,
      letterSpacing: '-0.008em',
    },
    body: {
      fontSize: 'clamp(1rem, 0.3vw + 0.93rem, 1.08rem)',
      lineHeight: 1.65,
      letterSpacing: '0em',
    },
    small: {
      fontSize: 'clamp(0.85rem, 0.15vw + 0.81rem, 0.92rem)',
      lineHeight: 1.5,
      letterSpacing: '0.005em',
    },
    mono: {
      fontSize: 'clamp(0.75rem, 0.15vw + 0.72rem, 0.8125rem)',
      lineHeight: 1.4,
      letterSpacing: '0.08em',
    },
  },
  monumental: {
    id: 'monumental',
    label: 'Monumental Display',
    hero: {
      fontSize: 'clamp(3.6rem, 10vw + 1rem, 9.5rem)',
      lineHeight: 0.9,
      letterSpacing: '-0.045em',
    },
    h1: {
      fontSize: 'clamp(2.75rem, 6.5vw + 0.9rem, 6rem)',
      lineHeight: 0.97,
      letterSpacing: '-0.038em',
    },
    h2: {
      fontSize: 'clamp(2.1rem, 4vw + 0.85rem, 3.85rem)',
      lineHeight: 1.04,
      letterSpacing: '-0.03em',
    },
    h3: {
      fontSize: 'clamp(1.55rem, 2.2vw + 0.85rem, 2.4rem)',
      lineHeight: 1.14,
      letterSpacing: '-0.022em',
    },
    h4: {
      fontSize: 'clamp(1.2rem, 1.1vw + 0.9rem, 1.625rem)',
      lineHeight: 1.26,
      letterSpacing: '-0.014em',
    },
    lead: {
      fontSize: 'clamp(1.28rem, 1.25vw + 0.95rem, 1.75rem)',
      lineHeight: 1.45,
      letterSpacing: '-0.01em',
    },
    body: {
      fontSize: 'clamp(1rem, 0.32vw + 0.93rem, 1.1rem)',
      lineHeight: 1.66,
      letterSpacing: '0em',
    },
    small: {
      fontSize: 'clamp(0.85rem, 0.15vw + 0.81rem, 0.92rem)',
      lineHeight: 1.5,
      letterSpacing: '0.005em',
    },
    mono: {
      fontSize: 'clamp(0.75rem, 0.18vw + 0.72rem, 0.84rem)',
      lineHeight: 1.4,
      letterSpacing: '0.085em',
    },
  },
};

export interface NativeTypeStep {
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
}

/**
 * Numeric density-independent point scale for the Android CMS (`apps/admin`),
 * keeping visual hierarchy aligned with the website without CSS string parsing.
 */
export const ADMIN_NATIVE_TYPE_SCALE = {
  display: { fontSize: 32, lineHeight: 36, letterSpacing: -0.9 },
  titleLg: { fontSize: 24, lineHeight: 30, letterSpacing: -0.5 },
  titleMd: { fontSize: 19, lineHeight: 25, letterSpacing: -0.3 },
  titleSm: { fontSize: 16, lineHeight: 22, letterSpacing: -0.15 },
  body: { fontSize: 15, lineHeight: 22, letterSpacing: 0 },
  bodySm: { fontSize: 13, lineHeight: 19, letterSpacing: 0 },
  mono: { fontSize: 11, lineHeight: 16, letterSpacing: 0.9 },
} as const satisfies Record<string, NativeTypeStep>;
