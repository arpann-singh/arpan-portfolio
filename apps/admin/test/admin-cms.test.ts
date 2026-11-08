import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  checkContentPublishReadiness,
  checkSingletonPublishReadiness,
  classifyApiError,
  computeConstrainedDimensions,
  createDefaultBlock,
  formatByteSize,
  formatRelativeTimestamp,
  moveItemInArray,
  slugifyTitle,
  summarizeBlock,
} from '../services/cms-helpers';
import {
  CONTENT_BLOCK_TYPES,
  PortfolioApiError,
  createDefaultSingletonDraft,
  createEmptyContentDraft,
} from '../services/contracts';
import { resolveAdminEnv } from '../services/env';

function collectSourceFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) {
    return [];
  }
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(full));
    } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

describe('Android CMS environment & helpers', () => {
  it('resolves valid EXPO_PUBLIC_* environment configuration and reports missing keys safely', () => {
    const valid = resolveAdminEnv({
      EXPO_PUBLIC_APP_ENV: 'development',
      EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY: 'pk_test_example_key',
      EXPO_PUBLIC_API_BASE_URL: 'https://us-central1-studio.cloudfunctions.net/api',
      EXPO_PUBLIC_WEBSITE_URL: 'https://studio.example.com',
    });
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.env.EXPO_PUBLIC_APP_ENV).toBe('development');
    }

    const invalid = resolveAdminEnv({
      EXPO_PUBLIC_APP_ENV: 'development',
    });
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.problems.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('slugifies titles, reorders arrays immutably, and constrains upload dimensions to <= 3200px', () => {
    expect(slugifyTitle('  Kinetic Type — Atlas 2026! ')).toBe('kinetic-type-atlas-2026');
    expect(slugifyTitle('Édition Spéciale / N°04')).toBe('edition-speciale-n-04');

    const original = ['a', 'b', 'c', 'd'];
    expect(moveItemInArray(original, 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(moveItemInArray(original, -1, 2)).toEqual(['a', 'b', 'c', 'd']);
    expect(original).toEqual(['a', 'b', 'c', 'd']);

    expect(computeConstrainedDimensions(6000, 4000, 3200)).toEqual({
      width: 3200,
      height: 2133,
      resized: true,
    });
    expect(computeConstrainedDimensions(3000, 4500, 3200)).toEqual({
      width: 2133,
      height: 3200,
      resized: true,
    });
    expect(computeConstrainedDimensions(1920, 1080, 3200)).toEqual({
      width: 1920,
      height: 1080,
      resized: false,
    });
    expect(computeConstrainedDimensions(0, -10, 3200)).toEqual({
      width: 3200,
      height: 3200,
      resized: false,
    });

    expect(formatByteSize(512)).toBe('512 B');
    expect(formatByteSize(2048)).toBe('2.0 KB');
    expect(formatByteSize(2 * 1024 * 1024)).toBe('2.00 MB');

    const baseNow = Date.parse('2026-11-02T12:00:00.000Z');
    expect(formatRelativeTimestamp(null, baseNow)).toBe('Never');
    expect(formatRelativeTimestamp('2026-11-02T11:59:45.000Z', baseNow)).toBe('Just now');
    expect(formatRelativeTimestamp('2026-11-02T11:30:00.000Z', baseNow)).toBe('30m ago');
  });

  it('initializes and summarizes all 10 ContentBlock variants cleanly', () => {
    for (const blockType of CONTENT_BLOCK_TYPES) {
      const created = createDefaultBlock(blockType);
      expect(created.type).toBe(blockType);
      expect(created.id.startsWith(`${blockType}-`)).toBe(true);
      const summary = summarizeBlock(created);
      expect(summary.length).toBeGreaterThan(0);
    }
  });

  it('validates local publish readiness identically to backend schemas including WCAG contrast', () => {
    const emptyProject = createEmptyContentDraft('projects');
    const unready = checkContentPublishReadiness('projects', emptyProject);
    expect(unready.ready).toBe(false);
    expect(unready.issues.length).toBeGreaterThan(0);

    const readyProject = {
      ...emptyProject,
      slug: 'kinetic-atlas',
      title: 'Kinetic Atlas',
      summary: 'Interactive typographic system and spatial archive.',
      coverImage: {
        mediaId: 'med_01',
        url: 'https://i.ibb.co/example/cover.jpg',
        thumbUrl: null,
        width: 1600,
        height: 1000,
        alt: 'Kinetic Atlas cover frame',
        blurDataUrl: null,
      },
    };
    expect(checkContentPublishReadiness('projects', readyProject).ready).toBe(true);

    const validTokens = createDefaultSingletonDraft('design_tokens');
    expect(checkSingletonPublishReadiness('design_tokens', validTokens).ready).toBe(true);

    const lowContrastTokens = {
      ...validTokens,
      colors: {
        ...validTokens.colors,
        dark: {
          ...validTokens.colors.dark,
          background: '#111113',
          textPrimary: '#1A1A1D',
        },
      },
    };
    const contrastCheck = checkSingletonPublishReadiness('design_tokens', lowContrastTokens);
    expect(contrastCheck.ready).toBe(false);
  });

  it('classifies API conflict, forbidden, and validation errors for mobile alerts', () => {
    const conflictErr = new PortfolioApiError(409, {
      code: 'conflict',
      message: 'Expected updatedAt mismatch',
      requestId: 'req_1',
      details: null,
    });
    expect(classifyApiError(conflictErr).isConflict).toBe(true);

    const forbiddenErr = new PortfolioApiError(403, {
      code: 'forbidden',
      message: 'Owner role required',
      requestId: 'req_2',
      details: null,
    });
    expect(classifyApiError(forbiddenErr).isForbidden).toBe(true);

    const validationErr = new PortfolioApiError(400, {
      code: 'validation_failed',
      message: 'Invalid draft',
      requestId: 'req_3',
      details: [{ path: ['slug'], message: 'Invalid slug' }],
    });
    expect(classifyApiError(validationErr).issues).toHaveLength(1);
  });

  it('enforces zero hardcoded #RRGGBB hex colors and zero web-DOM imports across apps/admin', () => {
    const adminRoot = path.resolve(import.meta.dirname, '..');
    const dirs = ['app', 'components', 'hooks', 'services'];
    const files = dirs.flatMap((d) => collectSourceFiles(path.join(adminRoot, d)));
    expect(files.length).toBeGreaterThanOrEqual(25);

    const hexPattern = /#[0-9a-fA-F]{6}\b/g;
    const forbiddenWebImports = /from\s+['"](?:next\/|react-dom|lucide-react['"])/;

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      const rel = path.relative(adminRoot, file);
      expect(content.match(hexPattern) ?? [], `Hardcoded hex color in ${rel}`).toEqual([]);
      expect(forbiddenWebImports.test(content), `Web DOM import in ${rel}`).toBe(false);
    }
  });
});
