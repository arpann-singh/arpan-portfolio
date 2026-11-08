import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseInlineMarkup, splitHeadlineEmphasis } from '../lib/inline-markup.js';
import { resolveSiteShell } from '../lib/site-defaults.js';
import {
  THEME_STORAGE_KEY,
  buildThemeInitScriptSource,
  parseThemePreference,
  resolveThemeMode,
} from '../lib/theme.js';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const websiteRoot = path.resolve(testDir, '..');

function collectTsxFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) {
    return [];
  }
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectTsxFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.tsx')) {
      results.push(full);
    }
  }
  return results;
}

describe('@studio/website design system', () => {
  it('resolves light, dark and system theme preferences deterministically', () => {
    expect(parseThemePreference('dark')).toBe('dark');
    expect(parseThemePreference('light')).toBe('light');
    expect(parseThemePreference('system')).toBe('system');
    expect(parseThemePreference('unexpected')).toBe('system');
    expect(parseThemePreference(null)).toBe('system');

    expect(resolveThemeMode('dark', false)).toBe('dark');
    expect(resolveThemeMode('light', true)).toBe('light');
    expect(resolveThemeMode('system', true)).toBe('dark');
    expect(resolveThemeMode('system', false)).toBe('light');

    const script = buildThemeInitScriptSource();
    expect(script).toContain(THEME_STORAGE_KEY);
    expect(script).toContain('prefers-color-scheme: dark');
  });

  it('splits display headlines cleanly around optional Instrument Serif emphasis phrases', () => {
    expect(
      splitHeadlineEmphasis('DESIGNING IDEAS INTO DIGITAL EXPERIENCES.', 'DIGITAL EXPERIENCES.'),
    ).toEqual([
      { text: 'DESIGNING IDEAS INTO ', emphasized: false },
      { text: 'DIGITAL EXPERIENCES.', emphasized: true },
    ]);

    expect(splitHeadlineEmphasis('THINK. DESIGN. CREATE.', 'DESIGN.')).toEqual([
      { text: 'THINK. ', emphasized: false },
      { text: 'DESIGN.', emphasized: true },
      { text: ' CREATE.', emphasized: false },
    ]);

    expect(splitHeadlineEmphasis('THINK. DESIGN. CREATE.', null)).toEqual([
      { text: 'THINK. DESIGN. CREATE.', emphasized: false },
    ]);
  });

  it('parses restricted inline markup while rejecting unsafe URI protocols and raw HTML', () => {
    const tokens = parseInlineMarkup(
      'Crafted with **precision**, _poetic restraint_, [internal route](/work) and [external](https://example.com).',
    );
    expect(tokens).toEqual([
      { kind: 'text', value: 'Crafted with ' },
      { kind: 'strong', value: 'precision' },
      { kind: 'text', value: ', ' },
      { kind: 'em', value: 'poetic restraint' },
      { kind: 'text', value: ', ' },
      { kind: 'link', label: 'internal route', href: '/work', external: false },
      { kind: 'text', value: ' and ' },
      { kind: 'link', label: 'external', href: 'https://example.com', external: true },
      { kind: 'text', value: '.' },
    ]);

    const unsafe = parseInlineMarkup(
      'Blocked [xss](javascript:alert(1)) and [proto](//evil.example.com) and <script>alert(1)</script>',
    );
    expect(unsafe.some((t) => t.kind === 'link')).toBe(false);
    expect(unsafe.map((t) => (t.kind === 'link' ? t.label : t.value)).join('')).toContain(
      '<script>alert(1)</script>',
    );
  });

  it('falls back to built-in Studio defaults when CMS singletons are not yet published', () => {
    const shell = resolveSiteShell(null);
    expect(shell.designTokens.colors.dark.background).toBe('#111113');
    expect(shell.designTokens.colors.light.background).toBe('#F4F1EC');
    expect(shell.navigation.items.length).toBeGreaterThan(0);
    expect(shell.settings.hero.headline).toContain('DESIGNING IDEAS');
  });

  it('enforces zero hardcoded hex colours across website components, animations and feature views', () => {
    const dirs = [
      path.join(websiteRoot, 'animations'),
      path.join(websiteRoot, 'components'),
      path.join(websiteRoot, 'features'),
      path.join(websiteRoot, 'app'),
    ];
    const files = dirs.flatMap(collectTsxFiles);
    expect(files.length).toBeGreaterThan(0);

    const hexLiteralPattern = /#[0-9a-fA-F]{3,8}\b/;
    for (const file of files) {
      const source = fs.readFileSync(file, 'utf8');
      expect(
        hexLiteralPattern.test(source),
        `Found hardcoded hex colour in ${path.relative(websiteRoot, file)}; use semantic --studio-* tokens instead.`,
      ).toBe(false);
    }
  });
});
