import { describe, expect, it } from 'vitest';
import {
  DEFAULT_DESIGN_TOKENS,
  THEME_PRESETS,
  auditDesignTokensContrast,
  getContrastRatio,
  resolveMotionConfig,
  serializeDesignTokensStylesheet,
  toCssCustomProperties,
} from '../src/index.js';

describe('@studio/design-tokens', () => {
  it('computes exact WCAG 2.1 contrast ratios', () => {
    expect(getContrastRatio('#FFFFFF', '#000000')).toBe(21);
    expect(getContrastRatio('#111113', '#111113')).toBe(1);
    expect(getContrastRatio('#F4F1EC', '#111113')).toBeGreaterThan(15);
    expect(getContrastRatio('#171719', '#F4F1EC')).toBeGreaterThan(15);
  });

  it('ensures every built-in preset passes publishable contrast (zero error-level findings)', () => {
    for (const preset of Object.values(THEME_PRESETS)) {
      const findings = auditDesignTokensContrast(preset.colors);
      const errors = findings.filter((f) => f.level === 'error');
      expect(errors, `preset "${preset.id}" had contrast errors`).toEqual([]);
    }
  });

  it('flags low-contrast custom text pairings as publish-blocking errors', () => {
    const broken = structuredClone(DEFAULT_DESIGN_TOKENS.colors);
    broken.dark.textPrimary = '#2A2930';
    const errors = auditDesignTokensContrast(broken).filter((f) => f.level === 'error');
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((e) => e.mode === 'dark' && e.foreground === 'textPrimary')).toBe(true);
  });

  it('serialises semantic CSS variables and SSR dual-theme stylesheets', () => {
    const darkVars = toCssCustomProperties(DEFAULT_DESIGN_TOKENS, 'dark', {
      fontVariables: { Syne: 'var(--font-syne)' },
    });
    const lightVars = toCssCustomProperties(DEFAULT_DESIGN_TOKENS, 'light');
    expect(darkVars['--studio-color-bg']).toBe('#111113');
    expect(darkVars['--studio-font-display']).toContain('var(--font-syne)');
    expect(lightVars['--studio-color-bg']).toBe('#F4F1EC');
    expect(darkVars['--studio-text-hero']).toContain('clamp(');

    const sheet = serializeDesignTokensStylesheet(DEFAULT_DESIGN_TOKENS);
    expect(sheet).toContain('[data-theme="dark"]');
    expect(sheet).toContain('[data-theme="light"]');
    expect(sheet).toContain('@media (prefers-color-scheme: light)');
  });

  it('disables 3D, parallax and cursor motion when prefers-reduced-motion is active', () => {
    const resolved = resolveMotionConfig(
      {
        threeDHero: true,
        intensity: 'expressive',
        customCursor: true,
        pageTransition: 'curtain',
        heroAnimation: 'char-cascade',
        parallax: true,
        reducedMotionFallback: 'opacity-only',
      },
      { prefersReducedMotion: true, isCoarsePointer: false, webglAvailable: true },
    );
    expect(resolved.reducedMotion).toBe(true);
    expect(resolved.threeDHeroEnabled).toBe(false);
    expect(resolved.customCursorEnabled).toBe(false);
    expect(resolved.parallaxEnabled).toBe(false);
    expect(resolved.revealDistancePx).toBe(0);
    expect(resolved.pageTransition.id).toBe('fade');
  });
});
