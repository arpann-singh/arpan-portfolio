import type {
  ContrastFinding,
  DesignTokensContent,
  HexColor,
  SemanticColors,
  ThemeMode,
  ThemePresetId,
} from '@studio/shared-types';

/**
 * Canonical Studio Dark & Light palettes from the master specification,
 * plus curated companion presets (`graphite`, `paper`) for safe one-tap resets in the CMS.
 */
export const STUDIO_DARK_COLORS: SemanticColors = {
  background: '#111113',
  surface: '#1B1A20',
  surfaceElevated: '#242329',
  textPrimary: '#F4F1EC',
  textSecondary: '#A8A5AC',
  accent: '#A78BFA',
  accentSecondary: '#FF795F',
  border: '#343239',
};

export const STUDIO_LIGHT_COLORS: SemanticColors = {
  background: '#F4F1EC',
  surface: '#FFFFFF',
  surfaceElevated: '#EBE7E0',
  textPrimary: '#171719',
  textSecondary: '#66636B',
  accent: '#7955C8',
  accentSecondary: '#E96A53',
  border: '#DED9D1',
};

export interface ThemePresetDefinition {
  id: ThemePresetId;
  label: string;
  description: string;
  colors: Record<ThemeMode, SemanticColors>;
}

export const THEME_PRESETS: Record<ThemePresetId, ThemePresetDefinition> = {
  studio: {
    id: 'studio',
    label: 'Digital Creative Studio',
    description: 'Warm archival paper and deep obsidian with violet and editorial coral accents.',
    colors: {
      dark: STUDIO_DARK_COLORS,
      light: STUDIO_LIGHT_COLORS,
    },
  },
  graphite: {
    id: 'graphite',
    label: 'Monolith Graphite',
    description: 'Neutral architectural greys with high-contrast iris and vermilion accents.',
    colors: {
      dark: {
        background: '#0E0F12',
        surface: '#17181D',
        surfaceElevated: '#21232A',
        textPrimary: '#F2F3F5',
        textSecondary: '#A3A7B3',
        accent: '#B49BFF',
        accentSecondary: '#FF8166',
        border: '#2E313B',
      },
      light: {
        background: '#F6F7F9',
        surface: '#FFFFFF',
        surfaceElevated: '#ECEEF2',
        textPrimary: '#121317',
        textSecondary: '#595E6B',
        accent: '#6844BC',
        accentSecondary: '#D95B43',
        border: '#D7DBE3',
      },
    },
  },
  paper: {
    id: 'paper',
    label: 'Editorial Print',
    description: 'Soft limestone stock paired with ink-black typography and muted plum.',
    colors: {
      dark: {
        background: '#141312',
        surface: '#1E1C1A',
        surfaceElevated: '#282522',
        textPrimary: '#F5F0E6',
        textSecondary: '#B0A89E',
        accent: '#B99DFB',
        accentSecondary: '#FF856D',
        border: '#38332E',
      },
      light: {
        background: '#EFECE4',
        surface: '#FAF8F3',
        surfaceElevated: '#E5E0D5',
        textPrimary: '#191816',
        textSecondary: '#635E57',
        accent: '#6E4AB8',
        accentSecondary: '#D95F48',
        border: '#D5CFC3',
      },
    },
  },
};

/**
 * Independently tuned elevation shadows, overlays and semantic status colours per mode.
 * Dark mode relies on subtle luminance borders + deep ambient shadows; light mode uses
 * warm low-opacity ink shadows rather than muddy black.
 */
export interface ThemeChromeTokens {
  shadowSubtle: string;
  shadowElevated: string;
  shadowFloating: string;
  backdropScrim: string;
  statusSuccess: HexColor;
  statusWarning: HexColor;
  statusDanger: HexColor;
}

export const THEME_CHROME: Record<ThemeMode, ThemeChromeTokens> = {
  dark: {
    shadowSubtle: '0 1px 2px rgba(0, 0, 0, 0.45)',
    shadowElevated: '0 12px 32px -8px rgba(0, 0, 0, 0.62)',
    shadowFloating: '0 24px 64px -12px rgba(0, 0, 0, 0.78)',
    backdropScrim: 'rgba(10, 10, 12, 0.76)',
    statusSuccess: '#4ADE80',
    statusWarning: '#FBBF24',
    statusDanger: '#FB7185',
  },
  light: {
    shadowSubtle: '0 1px 2px rgba(23, 23, 25, 0.06)',
    shadowElevated: '0 12px 32px -8px rgba(23, 23, 25, 0.10)',
    shadowFloating: '0 24px 64px -12px rgba(23, 23, 25, 0.16)',
    backdropScrim: 'rgba(23, 23, 25, 0.48)',
    statusSuccess: '#15803D',
    statusWarning: '#B45309',
    statusDanger: '#BE123C',
  },
};

/* -------------------------------------------------------------------------- */
/*                          WCAG 2.1 contrast auditing                        */
/* -------------------------------------------------------------------------- */

const HEX_COLOR_RE = /^#([0-9a-fA-F]{6})$/;

export function parseHexColor(hex: string): { r: number; g: number; b: number } | null {
  const match = HEX_COLOR_RE.exec(hex);
  const digits = match?.[1];
  if (!digits) {
    return null;
  }
  return {
    r: Number.parseInt(digits.slice(0, 2), 16),
    g: Number.parseInt(digits.slice(2, 4), 16),
    b: Number.parseInt(digits.slice(4, 6), 16),
  };
}

function channelToLinear(channel8Bit: number): number {
  const srgb = channel8Bit / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

/** WCAG 2.1 relative luminance in `[0, 1]`. Throws on malformed hex strings. */
export function getRelativeLuminance(hex: HexColor): number {
  const rgb = parseHexColor(hex);
  if (!rgb) {
    throw new Error(`Invalid #RRGGBB hex colour: "${hex}"`);
  }
  return (
    0.2126 * channelToLinear(rgb.r) +
    0.7152 * channelToLinear(rgb.g) +
    0.0722 * channelToLinear(rgb.b)
  );
}

/** WCAG 2.1 contrast ratio in `[1, 21]`, rounded to 2 decimals. */
export function getContrastRatio(foreground: HexColor, background: HexColor): number {
  const lumA = getRelativeLuminance(foreground);
  const lumB = getRelativeLuminance(background);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  const raw = (lighter + 0.05) / (darker + 0.05);
  return Math.round(raw * 100) / 100;
}

interface ContrastRule {
  foreground: keyof SemanticColors;
  background: keyof SemanticColors;
  /** Minimum contrast ratio required to publish (`error` when violated). */
  minError: number;
  /** Advisory threshold (`warning` when violated, e.g. normal-text AA on accent). */
  minWarning?: number;
}

const CONTRAST_RULES: readonly ContrastRule[] = [
  { foreground: 'textPrimary', background: 'background', minError: 4.5, minWarning: 7 },
  { foreground: 'textPrimary', background: 'surface', minError: 4.5, minWarning: 7 },
  { foreground: 'textPrimary', background: 'surfaceElevated', minError: 4.5 },
  { foreground: 'textSecondary', background: 'background', minError: 4.5 },
  { foreground: 'textSecondary', background: 'surface', minError: 4.5 },
  { foreground: 'accent', background: 'background', minError: 3, minWarning: 4.5 },
  { foreground: 'accent', background: 'surface', minError: 3, minWarning: 4.5 },
  // Secondary coral is a spot/badge highlight, not a body-copy ink; block invisible pairings (<2.2)
  // and warn below WCAG UI-component 3.0 so the CMS guides safe usage.
  { foreground: 'accentSecondary', background: 'background', minError: 2.2, minWarning: 3 },
];

export function auditSemanticColors(mode: ThemeMode, colors: SemanticColors): ContrastFinding[] {
  const findings: ContrastFinding[] = [];
  for (const rule of CONTRAST_RULES) {
    const fgHex = colors[rule.foreground];
    const bgHex = colors[rule.background];
    const ratio = getContrastRatio(fgHex, bgHex);
    if (ratio < rule.minError) {
      findings.push({
        mode,
        foreground: rule.foreground,
        background: rule.background,
        ratio,
        required: rule.minError,
        level: 'error',
      });
    } else if (rule.minWarning !== undefined && ratio < rule.minWarning) {
      findings.push({
        mode,
        foreground: rule.foreground,
        background: rule.background,
        ratio,
        required: rule.minWarning,
        level: 'warning',
      });
    }
  }
  return findings;
}

export function auditDesignTokensContrast(
  colors: DesignTokensContent['colors'],
): ContrastFinding[] {
  return [
    ...auditSemanticColors('dark', colors.dark),
    ...auditSemanticColors('light', colors.light),
  ];
}
