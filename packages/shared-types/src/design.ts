import type { HexColor } from './common.js';

/**
 * Shape of the editable design system. Default values and helpers live in
 * `@studio/design-tokens`; this package only defines the contract.
 */

export const COLOR_ROLES = [
  'background',
  'surface',
  'surfaceElevated',
  'textPrimary',
  'textSecondary',
  'accent',
  'accentSecondary',
  'border',
] as const;
export type ColorRole = (typeof COLOR_ROLES)[number];

export type SemanticColors = Record<ColorRole, HexColor>;

export const THEME_MODES = ['light', 'dark'] as const;
export type ThemeMode = (typeof THEME_MODES)[number];

/** Visitor preference; `system` follows `prefers-color-scheme`. Stored locally, never server-side. */
export type ThemePreference = ThemeMode | 'system';

export const THEME_PRESET_IDS = ['studio', 'graphite', 'paper'] as const;
export type ThemePresetId = (typeof THEME_PRESET_IDS)[number];

export const TYPOGRAPHY_PRESET_IDS = ['syne-inter', 'grotesk-manrope'] as const;
export type TypographyPresetId = (typeof TYPOGRAPHY_PRESET_IDS)[number];

export const HEADING_SCALE_IDS = ['restrained', 'editorial', 'monumental'] as const;
export type HeadingScaleId = (typeof HEADING_SCALE_IDS)[number];

export const SPACING_SCALE_IDS = ['compact', 'comfortable', 'airy'] as const;
export type SpacingScaleId = (typeof SPACING_SCALE_IDS)[number];

export const RADIUS_SCALE_IDS = ['sharp', 'soft', 'round'] as const;
export type RadiusScaleId = (typeof RADIUS_SCALE_IDS)[number];

export const BUTTON_VARIANT_IDS = ['solid', 'outline', 'underline'] as const;
export type ButtonVariantId = (typeof BUTTON_VARIANT_IDS)[number];

export const SECTION_LAYOUT_IDS = ['asymmetric', 'centered', 'split'] as const;
export type SectionLayoutId = (typeof SECTION_LAYOUT_IDS)[number];

/** `design_tokens/global` */
export interface DesignTokensContent {
  /** Preset the colours were last reset from; used for "reset to preset". */
  basePreset: ThemePresetId;
  colors: Record<ThemeMode, SemanticColors>;
  typography: TypographyPresetId;
  headingScale: HeadingScaleId;
  spacing: SpacingScaleId;
  radius: RadiusScaleId;
  buttonVariant: ButtonVariantId;
  sectionLayout: SectionLayoutId;
}
