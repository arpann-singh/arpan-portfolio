/**
 * Material 3 (Material You) tonal role system for the Android CMS.
 *
 * Every role is *derived* at runtime from the canonical studio brand palette
 * (`STUDIO_DARK_COLORS` / `STUDIO_LIGHT_COLORS` + `THEME_CHROME`) through linear
 * RGB mixing. This keeps the "zero hardcoded #RRGGBB" invariant of `apps/admin`
 * intact while giving the app proper M3 surface-container elevation tones,
 * tonal containers, outline roles and state-layer colours.
 */
import { parseHexColor, type SemanticColors, type ThemeChromeTokens, type ThemeMode } from './contracts';

interface Rgb {
  r: number;
  g: number;
  b: number;
}

const BLACK: Rgb = { r: 0, g: 0, b: 0 };
const WHITE: Rgb = { r: 255, g: 255, b: 255 };
const RGB_PATTERN = /rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)/i;

function toRgb(color: string): Rgb {
  if (color.startsWith('#')) {
    return parseHexColor(color) ?? { r: 128, g: 128, b: 128 };
  }
  const match = RGB_PATTERN.exec(color);
  if (match) {
    return { r: Number(match[1]), g: Number(match[2]), b: Number(match[3]) };
  }
  return { r: 128, g: 128, b: 128 };
}

function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  return {
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
  };
}

function css(c: Rgb, alpha = 1): string {
  const r = Math.round(c.r);
  const g = Math.round(c.g);
  const b = Math.round(c.b);
  return alpha >= 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Linear blend of two colours (hex or rgb strings). `t = 0` → a, `t = 1` → b. */
export function mixColors(a: string, b: string, t: number): string {
  return css(mixRgb(toRgb(a), toRgb(b), t));
}

/** Applies an opacity to any hex/rgb colour, e.g. for M3 state layers. */
export function withAlpha(color: string, alpha: number): string {
  return css(toRgb(color), alpha);
}

export interface MaterialRoles {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  tertiary: string;
  onTertiary: string;
  tertiaryContainer: string;
  onTertiaryContainer: string;
  error: string;
  onError: string;
  errorContainer: string;
  onErrorContainer: string;
  success: string;
  successContainer: string;
  onSuccessContainer: string;
  warning: string;
  warningContainer: string;
  onWarningContainer: string;
  surface: string;
  surfaceContainerLowest: string;
  surfaceContainerLow: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  surfaceContainerHighest: string;
  onSurface: string;
  onSurfaceVariant: string;
  outline: string;
  outlineVariant: string;
  inverseSurface: string;
  inverseOnSurface: string;
  scrim: string;
  shadow: string;
  /** Pressed-state ripple / state layer on neutral surfaces. */
  ripple: string;
  /** Pressed-state ripple on primary-filled surfaces. */
  rippleOnPrimary: string;
}

/** Material 3 shape scale (dp). */
export const MD_SHAPE = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 28,
  full: 999,
} as const;

/** Material 3 type scale (sp) tuned for the studio brand. */
export const MD_TYPE = {
  displaySm: { fontSize: 34, lineHeight: 40, letterSpacing: -0.6, fontWeight: '600' },
  headlineLg: { fontSize: 30, lineHeight: 36, letterSpacing: -0.4, fontWeight: '600' },
  headlineMd: { fontSize: 26, lineHeight: 32, letterSpacing: -0.3, fontWeight: '600' },
  headlineSm: { fontSize: 22, lineHeight: 28, letterSpacing: -0.2, fontWeight: '600' },
  titleLg: { fontSize: 20, lineHeight: 26, letterSpacing: -0.1, fontWeight: '600' },
  titleMd: { fontSize: 16, lineHeight: 22, letterSpacing: 0.1, fontWeight: '600' },
  titleSm: { fontSize: 14, lineHeight: 20, letterSpacing: 0.1, fontWeight: '600' },
  bodyLg: { fontSize: 16, lineHeight: 24, letterSpacing: 0.15, fontWeight: '400' },
  bodyMd: { fontSize: 14, lineHeight: 20, letterSpacing: 0.2, fontWeight: '400' },
  bodySm: { fontSize: 12, lineHeight: 16, letterSpacing: 0.3, fontWeight: '400' },
  labelLg: { fontSize: 14, lineHeight: 20, letterSpacing: 0.1, fontWeight: '600' },
  labelMd: { fontSize: 12, lineHeight: 16, letterSpacing: 0.5, fontWeight: '600' },
  labelSm: { fontSize: 11, lineHeight: 16, letterSpacing: 0.6, fontWeight: '600' },
} as const;

export function buildMaterialRoles(
  mode: ThemeMode,
  brand: SemanticColors,
  chrome: ThemeChromeTokens,
): MaterialRoles {
  const bg = toRgb(brand.background);
  const paper = toRgb(brand.surface);
  const text = toRgb(brand.textPrimary);
  const muted = toRgb(brand.textSecondary);
  const accent = toRgb(brand.accent);
  const coral = toRgb(brand.accentSecondary);
  const danger = toRgb(chrome.statusDanger);
  const success = toRgb(chrome.statusSuccess);
  const warning = toRgb(chrome.statusWarning);

  if (mode === 'dark') {
    // Dark: containers lift *towards* light with a faint primary tint (M3 tonal elevation).
    const lift = (t: number): string => css(mixRgb(mixRgb(bg, text, t), accent, t * 0.4));
    return {
      primary: brand.accent,
      onPrimary: css(mixRgb(bg, accent, 0.06)),
      primaryContainer: css(mixRgb(bg, accent, 0.3)),
      onPrimaryContainer: css(mixRgb(text, accent, 0.22)),
      secondaryContainer: css(mixRgb(mixRgb(bg, muted, 0.16), accent, 0.14)),
      onSecondaryContainer: brand.textPrimary,
      tertiary: brand.accentSecondary,
      onTertiary: css(mixRgb(bg, coral, 0.06)),
      tertiaryContainer: css(mixRgb(bg, coral, 0.26)),
      onTertiaryContainer: css(mixRgb(text, coral, 0.2)),
      error: chrome.statusDanger,
      onError: css(mixRgb(bg, danger, 0.06)),
      errorContainer: css(mixRgb(bg, danger, 0.22)),
      onErrorContainer: css(mixRgb(text, danger, 0.2)),
      success: chrome.statusSuccess,
      successContainer: css(mixRgb(bg, success, 0.2)),
      onSuccessContainer: css(mixRgb(text, success, 0.25)),
      warning: chrome.statusWarning,
      warningContainer: css(mixRgb(bg, warning, 0.2)),
      onWarningContainer: css(mixRgb(text, warning, 0.25)),
      surface: brand.background,
      surfaceContainerLowest: css(mixRgb(bg, BLACK, 0.35)),
      surfaceContainerLow: lift(0.035),
      surfaceContainer: lift(0.055),
      surfaceContainerHigh: lift(0.085),
      surfaceContainerHighest: lift(0.115),
      onSurface: brand.textPrimary,
      onSurfaceVariant: brand.textSecondary,
      outline: css(mixRgb(bg, muted, 0.55)),
      outlineVariant: lift(0.15),
      inverseSurface: brand.textPrimary,
      inverseOnSurface: brand.background,
      scrim: chrome.backdropScrim,
      shadow: css(BLACK),
      ripple: css(text, 0.12),
      rippleOnPrimary: css(bg, 0.16),
    };
  }

  // Light: containers step *darker* from a near-white base with a faint primary tint.
  const shade = (t: number): string => css(mixRgb(mixRgb(WHITE, text, t), accent, t * 0.5));
  return {
    primary: brand.accent,
    onPrimary: css(WHITE),
    primaryContainer: css(mixRgb(WHITE, accent, 0.16)),
    onPrimaryContainer: css(mixRgb(text, accent, 0.45)),
    secondaryContainer: css(mixRgb(mixRgb(WHITE, text, 0.06), accent, 0.12)),
    onSecondaryContainer: brand.textPrimary,
    tertiary: brand.accentSecondary,
    onTertiary: css(WHITE),
    tertiaryContainer: css(mixRgb(WHITE, coral, 0.16)),
    onTertiaryContainer: css(mixRgb(text, coral, 0.4)),
    error: chrome.statusDanger,
    onError: css(WHITE),
    errorContainer: css(mixRgb(WHITE, danger, 0.14)),
    onErrorContainer: css(mixRgb(text, danger, 0.5)),
    success: chrome.statusSuccess,
    successContainer: css(mixRgb(WHITE, success, 0.14)),
    onSuccessContainer: css(mixRgb(text, success, 0.55)),
    warning: chrome.statusWarning,
    warningContainer: css(mixRgb(WHITE, warning, 0.14)),
    onWarningContainer: css(mixRgb(text, warning, 0.55)),
    surface: shade(0.012),
    surfaceContainerLowest: css(paper),
    surfaceContainerLow: shade(0.03),
    surfaceContainer: shade(0.05),
    surfaceContainerHigh: shade(0.075),
    surfaceContainerHighest: shade(0.1),
    onSurface: brand.textPrimary,
    onSurfaceVariant: brand.textSecondary,
    outline: css(mixRgb(WHITE, muted, 0.8)),
    outlineVariant: shade(0.15),
    inverseSurface: css(mixRgb(text, accent, 0.06)),
    inverseOnSurface: css(mixRgb(WHITE, text, 0.04)),
    scrim: chrome.backdropScrim,
    shadow: css(text),
    ripple: css(text, 0.1),
    rippleOnPrimary: css(WHITE, 0.2),
  };
}
