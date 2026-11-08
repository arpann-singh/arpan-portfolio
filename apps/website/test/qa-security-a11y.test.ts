import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  STUDIO_DARK_COLORS,
  STUDIO_LIGHT_COLORS,
  THEME_PRESETS,
  auditSemanticColors,
  getContrastRatio,
} from '@studio/design-tokens';
import { publishContentSchemas, createEmptyContentDraft } from '@studio/validation';
import nextConfig from '../next.config.js';
import { serializeJsonLd, buildPersonJsonLd } from '../lib/seo.js';
import { DEFAULT_PROFILE_DRAFT, DEFAULT_WEBSITE_SETTINGS_DRAFT } from '@studio/validation';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const monorepoRoot = path.resolve(currentDir, '../../..');

function collectFiles(dir: string, extensionRegex: RegExp): string[] {
  if (!fs.existsSync(dir)) {
    return [];
  }
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (
        entry.name === 'node_modules' ||
        entry.name === '.next' ||
        entry.name === 'dist' ||
        entry.name === 'lib' ||
        entry.name === '.git'
      ) {
        continue;
      }
      files.push(...collectFiles(full, extensionRegex));
    } else if (entry.isFile() && extensionRegex.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

describe('Phase 7 — Quality Assurance, Security & Accessibility Audit', () => {
  it('enforces strict secret isolation (zero client leaks of CLERK_SECRET_KEY, IMGBB_API_KEY, REVALIDATION_SECRET, PREVIEW_SECRET, CONTACT_IP_SALT)', () => {
    const clientSourceDirs = [
      path.join(monorepoRoot, 'apps/website/app'),
      path.join(monorepoRoot, 'apps/website/components'),
      path.join(monorepoRoot, 'apps/website/features'),
      path.join(monorepoRoot, 'apps/website/animations'),
      path.join(monorepoRoot, 'apps/website/hooks'),
      path.join(monorepoRoot, 'apps/admin/app'),
      path.join(monorepoRoot, 'apps/admin/components'),
      path.join(monorepoRoot, 'apps/admin/features'),
      path.join(monorepoRoot, 'apps/admin/hooks'),
      path.join(monorepoRoot, 'apps/admin/services'),
    ];

    const forbiddenClientTokens = [
      'NEXT_PUBLIC_CLERK_SECRET_KEY',
      'EXPO_PUBLIC_CLERK_SECRET_KEY',
      'NEXT_PUBLIC_IMGBB_API_KEY',
      'EXPO_PUBLIC_IMGBB_API_KEY',
      'NEXT_PUBLIC_REVALIDATION_SECRET',
      'EXPO_PUBLIC_REVALIDATION_SECRET',
      'NEXT_PUBLIC_PREVIEW_SECRET',
      'EXPO_PUBLIC_PREVIEW_SECRET',
      'NEXT_PUBLIC_CONTACT_IP_SALT',
      'EXPO_PUBLIC_CONTACT_IP_SALT',
      'CLERK_SECRET_KEY',
      'IMGBB_API_KEY',
      'CONTACT_IP_SALT',
    ];

    for (const dir of clientSourceDirs) {
      const files = collectFiles(dir, /\.(ts|tsx)$/);
      for (const file of files) {
        // Exclude server-only API routes in Next.js which legitimately verify signatures or hashes
        if (file.includes('app/api/')) {
          continue;
        }
        const content = fs.readFileSync(file, 'utf8');
        for (const forbidden of forbiddenClientTokens) {
          expect(
            content.includes(forbidden),
            `Found forbidden secret token "${forbidden}" in client file: ${path.relative(monorepoRoot, file)}`,
          ).toBe(false);
        }
      }
    }
  });

  it('validates robust defense-in-depth HTTP security headers in next.config.ts', async () => {
    const headersConfig = await nextConfig.headers?.();
    expect(headersConfig).toBeDefined();

    const globalHeaders = headersConfig?.find((h) => h.source === '/(.*)')?.headers;
    expect(globalHeaders).toBeDefined();

    const headerMap = new Map(globalHeaders?.map((h) => [h.key, h.value]));

    expect(headerMap.get('X-Content-Type-Options')).toBe('nosniff');
    expect(headerMap.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(headerMap.get('X-Frame-Options')).toBe('SAMEORIGIN');
    expect(headerMap.get('X-XSS-Protection')).toBe('0');

    const permPolicy = headerMap.get('Permissions-Policy');
    expect(permPolicy).toContain('camera=()');
    expect(permPolicy).toContain('microphone=()');
    expect(permPolicy).toContain('geolocation=()');

    const hsts = headerMap.get('Strict-Transport-Security');
    expect(hsts).toContain('max-age=63072000');
    expect(hsts).toContain('includeSubDomains');
    expect(hsts).toContain('preload');

    const csp = headerMap.get('Content-Security-Policy');
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain('https://www.youtube-nocookie.com');
    expect(csp).toContain('https://www.figma.com');
  });

  it('verifies WCAG 2.1 AA contrast compliance across all studio presets in both Dark and Light modes', () => {
    // 1. Master specification Studio Dark & Light
    const darkFindings = auditSemanticColors('dark', STUDIO_DARK_COLORS);
    expect(darkFindings.filter((f) => f.level === 'error')).toEqual([]);
    expect(
      getContrastRatio(STUDIO_DARK_COLORS.textPrimary, STUDIO_DARK_COLORS.background),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      getContrastRatio(STUDIO_DARK_COLORS.textSecondary, STUDIO_DARK_COLORS.background),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      getContrastRatio(STUDIO_DARK_COLORS.textPrimary, STUDIO_DARK_COLORS.surface),
    ).toBeGreaterThanOrEqual(4.5);

    const lightFindings = auditSemanticColors('light', STUDIO_LIGHT_COLORS);
    expect(lightFindings.filter((f) => f.level === 'error')).toEqual([]);
    expect(
      getContrastRatio(STUDIO_LIGHT_COLORS.textPrimary, STUDIO_LIGHT_COLORS.background),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      getContrastRatio(STUDIO_LIGHT_COLORS.textSecondary, STUDIO_LIGHT_COLORS.background),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      getContrastRatio(STUDIO_LIGHT_COLORS.textPrimary, STUDIO_LIGHT_COLORS.surface),
    ).toBeGreaterThanOrEqual(4.5);

    // 2. Curated companion presets (graphite, paper)
    for (const [presetId, preset] of Object.entries(THEME_PRESETS)) {
      const darkErrors = auditSemanticColors('dark', preset.colors.dark).filter(
        (f) => f.level === 'error',
      );
      expect(
        darkErrors,
        `Preset ${presetId} dark contrast failed: ${JSON.stringify(darkErrors)}`,
      ).toEqual([]);

      const lightErrors = auditSemanticColors('light', preset.colors.light).filter(
        (f) => f.level === 'error',
      );
      expect(
        lightErrors,
        `Preset ${presetId} light contrast failed: ${JSON.stringify(lightErrors)}`,
      ).toEqual([]);
    }
  });

  it('sanitizes and escapes JSON-LD script payloads to completely prevent HTML tag injection', () => {
    const maliciousPayload = {
      ...DEFAULT_PROFILE_DRAFT,
      displayName: '</script><script>alert("xss")</script><img src=x onerror=alert(1)>',
      bio: 'Editorial designer & creative engineer <a href="evil.com">click me</a>',
    };

    const jsonLd = buildPersonJsonLd(maliciousPayload, DEFAULT_WEBSITE_SETTINGS_DRAFT.seo);
    const serialized = serializeJsonLd(jsonLd);

    expect(serialized).not.toContain('<script>');
    expect(serialized).not.toContain('</script>');
    expect(serialized).toContain('\\u003cscript>alert(\\"xss\\")\\u003c/script>');
    expect(serialized).toContain('\\u003cimg src=x onerror=alert(1)>');
  });

  it('enforces accessible alt-text on all published media assets across content collections', () => {
    // 1. Projects require coverImage with non-empty alt text
    const projectDraft = {
      ...createEmptyContentDraft('projects'),
      slug: 'accessibility-audit',
      title: 'Accessibility Audit',
      summary: 'Comprehensive testing for inclusive UX.',
      coverImage: {
        mediaId: 'med_1',
        url: 'https://i.ibb.co/test/cover.png',
        thumbUrl: null,
        width: 1600,
        height: 900,
        alt: '   ', // blank alt text
        blurDataUrl: null,
      },
    };
    const projectResult = publishContentSchemas.projects.safeParse(projectDraft);
    expect(projectResult.success).toBe(false);

    // 2. Graphic design requires image with non-empty alt text
    const graphicDraft = {
      ...createEmptyContentDraft('graphic_design'),
      slug: 'poster-specimen',
      title: 'Poster Specimen',
      kind: 'poster' as const,
      image: {
        mediaId: 'med_2',
        url: 'https://i.ibb.co/test/poster.png',
        thumbUrl: null,
        width: 1200,
        height: 1800,
        alt: '', // empty alt text
        blurDataUrl: null,
      },
    };
    const graphicResult = publishContentSchemas.graphic_design.safeParse(graphicDraft);
    expect(graphicResult.success).toBe(false);

    // 3. Photography requires image with non-empty alt text
    const photoDraft = {
      ...createEmptyContentDraft('photography'),
      title: 'Architectural Shadow',
      image: {
        mediaId: 'med_3',
        url: 'https://i.ibb.co/test/photo.jpg',
        thumbUrl: null,
        width: 2000,
        height: 1333,
        alt: '', // empty alt text
        blurDataUrl: null,
      },
    };
    const photoResult = publishContentSchemas.photography.safeParse(photoDraft);
    expect(photoResult.success).toBe(false);
  });

  it('verifies SkipToContent target matches the primary landmark in RootLayout', () => {
    const layoutPath = path.join(monorepoRoot, 'apps/website/app/layout.tsx');
    const layoutContent = fs.readFileSync(layoutPath, 'utf8');

    expect(layoutContent).toContain('<SkipToContent />');
    expect(layoutContent).toContain('id="main-content"');
  });
});
