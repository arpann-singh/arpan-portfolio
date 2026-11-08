import type { DesignTokensContent, ThemeMode } from '@studio/shared-types';
import { STUDIO_DARK_COLORS, STUDIO_LIGHT_COLORS, THEME_CHROME } from './colors.js';
import { HEADING_SCALES, TYPOGRAPHY_PRESETS } from './typography.js';
import { EDITORIAL_GRID, RADIUS_SCALES, SPACING_SCALES } from './scales.js';

/** Canonical default design-token state used before any CMS customisation is published. */
export const DEFAULT_DESIGN_TOKENS: DesignTokensContent = {
  basePreset: 'studio',
  colors: {
    dark: { ...STUDIO_DARK_COLORS },
    light: { ...STUDIO_LIGHT_COLORS },
  },
  typography: 'syne-inter',
  headingScale: 'editorial',
  spacing: 'comfortable',
  radius: 'soft',
  buttonVariant: 'solid',
  sectionLayout: 'asymmetric',
};

export interface CssCustomPropertiesOptions {
  /**
   * Optional map from font family name (e.g. `"Syne"`) to a CSS variable reference
   * (e.g. `"var(--font-syne)"`) injected by `next/font/google`.
   */
  fontVariables?: Readonly<Record<string, string>>;
}

function formatFontStack(
  font: { family: string; fallback: string },
  fontVariables?: Readonly<Record<string, string>>,
): string {
  const mappedVar = fontVariables?.[font.family];
  const primary = mappedVar ? `${mappedVar}, "${font.family}"` : `"${font.family}"`;
  return `${primary}, ${font.fallback}`;
}

/**
 * Serialises a {@link DesignTokensContent} snapshot and active {@link ThemeMode} into
 * CSS custom properties (`--studio-*`) consumed by Tailwind and CSS modules on the website.
 * Components reference only semantic custom properties — never raw hex literals.
 */
export function toCssCustomProperties(
  tokens: DesignTokensContent,
  mode: ThemeMode,
  options?: CssCustomPropertiesOptions,
): Record<`--studio-${string}`, string> {
  const palette = tokens.colors[mode];
  const chrome = THEME_CHROME[mode];
  const fonts = TYPOGRAPHY_PRESETS[tokens.typography];
  const scale = HEADING_SCALES[tokens.headingScale];
  const spacing = SPACING_SCALES[tokens.spacing];
  const radius = RADIUS_SCALES[tokens.radius];

  return {
    '--studio-color-bg': palette.background,
    '--studio-color-surface': palette.surface,
    '--studio-color-surface-elevated': palette.surfaceElevated,
    '--studio-color-text-primary': palette.textPrimary,
    '--studio-color-text-secondary': palette.textSecondary,
    '--studio-color-accent': palette.accent,
    '--studio-color-accent-secondary': palette.accentSecondary,
    '--studio-color-border': palette.border,

    '--studio-color-success': chrome.statusSuccess,
    '--studio-color-warning': chrome.statusWarning,
    '--studio-color-danger': chrome.statusDanger,
    '--studio-shadow-subtle': chrome.shadowSubtle,
    '--studio-shadow-elevated': chrome.shadowElevated,
    '--studio-shadow-floating': chrome.shadowFloating,
    '--studio-backdrop-scrim': chrome.backdropScrim,

    '--studio-font-display': formatFontStack(fonts.display, options?.fontVariables),
    '--studio-font-body': formatFontStack(fonts.body, options?.fontVariables),
    '--studio-font-editorial': formatFontStack(fonts.editorial, options?.fontVariables),
    '--studio-font-mono': formatFontStack(fonts.mono, options?.fontVariables),

    '--studio-text-hero': scale.hero.fontSize,
    '--studio-text-hero-lh': String(scale.hero.lineHeight),
    '--studio-text-hero-ls': scale.hero.letterSpacing,
    '--studio-text-h1': scale.h1.fontSize,
    '--studio-text-h1-lh': String(scale.h1.lineHeight),
    '--studio-text-h1-ls': scale.h1.letterSpacing,
    '--studio-text-h2': scale.h2.fontSize,
    '--studio-text-h2-lh': String(scale.h2.lineHeight),
    '--studio-text-h2-ls': scale.h2.letterSpacing,
    '--studio-text-h3': scale.h3.fontSize,
    '--studio-text-h3-lh': String(scale.h3.lineHeight),
    '--studio-text-h3-ls': scale.h3.letterSpacing,
    '--studio-text-h4': scale.h4.fontSize,
    '--studio-text-h4-lh': String(scale.h4.lineHeight),
    '--studio-text-h4-ls': scale.h4.letterSpacing,
    '--studio-text-lead': scale.lead.fontSize,
    '--studio-text-lead-lh': String(scale.lead.lineHeight),
    '--studio-text-body': scale.body.fontSize,
    '--studio-text-body-lh': String(scale.body.lineHeight),
    '--studio-text-small': scale.small.fontSize,
    '--studio-text-mono': scale.mono.fontSize,
    '--studio-text-mono-ls': scale.mono.letterSpacing,

    '--studio-space-section-y': spacing.sectionY,
    '--studio-space-gutter': spacing.containerGutter,
    '--studio-space-grid-gap': spacing.gridGap,
    '--studio-space-stack-sm': spacing.stackSm,
    '--studio-space-stack-md': spacing.stackMd,
    '--studio-space-stack-lg': spacing.stackLg,

    '--studio-radius-none': `${radius.px.none}px`,
    '--studio-radius-sm': `${radius.px.sm}px`,
    '--studio-radius-md': `${radius.px.md}px`,
    '--studio-radius-lg': `${radius.px.lg}px`,
    '--studio-radius-pill': `${radius.px.pill}px`,

    '--studio-grid-max-width': `${EDITORIAL_GRID.maxWidthPx}px`,
  };
}

function formatRuleBody(vars: Record<string, string>): string {
  return Object.entries(vars)
    .map(([key, value]) => `${key}:${value};`)
    .join('');
}

/**
 * Produces a complete, SSR-safe stylesheet defining both dark and light semantic tokens,
 * plus an automatic `prefers-color-scheme: light` fallback when JavaScript is disabled.
 */
export function serializeDesignTokensStylesheet(
  tokens: DesignTokensContent,
  options?: CssCustomPropertiesOptions,
): string {
  const darkBody = formatRuleBody(toCssCustomProperties(tokens, 'dark', options));
  const lightBody = formatRuleBody(toCssCustomProperties(tokens, 'light', options));

  return [
    `:root,[data-theme="dark"]{color-scheme:dark;${darkBody}}`,
    `[data-theme="light"]{color-scheme:light;${lightBody}}`,
    `@media (prefers-color-scheme: light){:root:not([data-theme]){color-scheme:light;${lightBody}}}`,
  ].join('\n');
}
