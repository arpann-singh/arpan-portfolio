import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { deriveChannelKey, encryptE2EEPayload } from '@studio/api-client';
import { isAuthenticatedVisualEditRequest, mintSignedBackendToken } from '../auth/route';

const BACKEND_BASE_URL =
  process.env.PORTFOLIO_API_BASE_URL ||
  'http://localhost:5001/portfolio-arpan/us-central1/api';

const SINGLETON_SEGMENTS: Record<string, string> = {
  profile: 'profile',
  settings: 'website-settings',
  website_settings: 'website-settings',
  designTokens: 'design-tokens',
  design_tokens: 'design-tokens',
  navigation: 'navigation',
};

function isPlainObject(item: any): boolean {
  return item && typeof item === 'object' && !Array.isArray(item);
}

function deepMerge(target: any, source: any): any {
  if (!isPlainObject(target) || !isPlainObject(source)) {
    return source !== undefined ? source : target;
  }
  const output = { ...target };
  for (const key of Object.keys(source)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      continue;
    }
    if (isPlainObject(source[key])) {
      if (!(key in output) || !isPlainObject(output[key])) {
        output[key] = {};
      }
      output[key] = deepMerge(output[key], source[key]);
    } else if (source[key] !== undefined) {
      output[key] = source[key];
    }
  }
  return output;
}

function setDeepProperty(obj: any, path: string[], value: any): void {
  let current = obj;
  for (let i = 0; i < path.length - 1; i++) {
    const key = path[i]!;
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      return;
    }
    if (!(key in current) || typeof current[key] !== 'object' || current[key] === null) {
      current[key] = {};
    }
    current = current[key];
  }
  const lastKey = path[path.length - 1]!;
  if (lastKey === '__proto__' || lastKey === 'constructor' || lastKey === 'prototype') {
    return;
  }
  current[lastKey] = value;
}

const IMAGE_REF_FIELDS = new Set([
  'profile.portrait',
  'settings.hero.artwork',
  'website_settings.hero.artwork',
  'hero.artwork',
  'settings.seo.ogImage',
  'website_settings.seo.ogImage',
  'seo.ogImage',
]);

function normalizeToImageRef(val: any, fallbackAlt = 'Studio Visual Asset'): any {
  if (val === null || val === '') return null;
  if (typeof val === 'string') {
    return {
      mediaId: `visual-${Date.now().toString(36)}`,
      url: val,
      thumbUrl: val,
      width: 1200,
      height: 1200,
      alt: fallbackAlt,
      blurDataUrl: null,
    };
  }
  if (typeof val === 'object' && typeof val.url === 'string') {
    return {
      mediaId: val.mediaId || val.id || `visual-${Date.now().toString(36)}`,
      url: val.url,
      thumbUrl: val.thumbUrl ?? val.displayUrl ?? val.url,
      width: typeof val.width === 'number' && val.width > 0 ? val.width : 1200,
      height: typeof val.height === 'number' && val.height > 0 ? val.height : 1200,
      alt: typeof val.alt === 'string' && val.alt.trim().length > 0 ? val.alt : fallbackAlt,
      blurDataUrl: val.blurDataUrl ?? null,
    };
  }
  return val;
}

export async function POST(req: NextRequest) {
  try {
    if (!isAuthenticatedVisualEditRequest(req)) {
      return NextResponse.json(
        { ok: false, error: 'Unauthorized. Authenticate with your Studio PIN first.' },
        { status: 401 },
      );
    }

    const body = await req.json();
    const { updates, action = 'publish' } = body as {
      updates: Record<string, any>;
      action?: 'draft' | 'publish';
    };

    if (!updates || typeof updates !== 'object') {
      return NextResponse.json({ ok: false, error: 'Invalid updates payload' }, { status: 400 });
    }

    const groupedUpdates: Record<string, Record<string, any>> = {};
    for (const [fieldPath, rawVal] of Object.entries(updates)) {
      const val = IMAGE_REF_FIELDS.has(fieldPath)
        ? normalizeToImageRef(
            rawVal,
            fieldPath === 'profile.portrait'
              ? 'Arpan Singh — Studio Portrait'
              : 'Portfolio Visual Asset',
          )
        : rawVal;
      const parts = fieldPath.split('.');
      let rootKey = parts[0]!;
      let subPath = parts.slice(1);

      if (rootKey === 'hero') {
        rootKey = 'settings';
        subPath = ['hero', ...subPath];
      } else if (rootKey === 'footer') {
        rootKey = 'settings';
        subPath = ['footer', ...subPath];
      } else if (rootKey === 'dom') {
        rootKey = 'settings';
        subPath = ['elementOverrides', fieldPath];
      } else if (rootKey === 'design_tokens') {
        rootKey = 'designTokens';
      } else if (rootKey === 'website_settings') {
        rootKey = 'settings';
      }

      if (!groupedUpdates[rootKey]) {
        groupedUpdates[rootKey] = {};
      }
      setDeepProperty(groupedUpdates[rootKey], subPath, val);
    }

    const savedKeys: string[] = [];
    const backendToken = mintSignedBackendToken();
    const channelKey = deriveChannelKey(backendToken);

    for (const [rootKey, diffs] of Object.entries(groupedUpdates)) {
      const segment = SINGLETON_SEGMENTS[rootKey];
      if (!segment) continue;

      const getRes = await fetch(`${BACKEND_BASE_URL}/admin/${segment}`, {
        headers: {
          Authorization: `Bearer ${backendToken}`,
        },
        cache: 'no-store',
      });

      if (!getRes.ok) {
        console.warn(`[visual-edit] Failed to get ${segment}: ${getRes.status}`);
        continue;
      }

      const currentJson = await getRes.json();
      const currentDraft = currentJson?.data?.draft ?? {};
      const expectedUpdatedAt = currentJson?.data?.updatedAt;

      const mergedDraft = deepMerge(currentDraft, diffs);

      const patchRes = await fetch(`${BACKEND_BASE_URL}/admin/${segment}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${backendToken}`,
        },
        body: JSON.stringify(
          encryptE2EEPayload(
            {
              draft: mergedDraft,
              expectedUpdatedAt,
            },
            channelKey,
          ),
        ),
      });

      if (!patchRes.ok) {
        const errText = await patchRes.text();
        console.error(`[visual-edit] Failed to patch ${segment}:`, errText);
        continue;
      }

      const patchJson = await patchRes.json();
      const nextExpectedUpdatedAt = patchJson?.data?.updatedAt ?? expectedUpdatedAt;

      if (action === 'publish') {
        const pubRes = await fetch(`${BACKEND_BASE_URL}/admin/${segment}/publish`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${backendToken}`,
          },
          body: JSON.stringify(
            encryptE2EEPayload(
              {
                expectedUpdatedAt: nextExpectedUpdatedAt,
                note: 'Visual studio live edit',
              },
              channelKey,
            ),
          ),
        });

        if (!pubRes.ok) {
          const pubErr = await pubRes.text();
          console.warn(`[visual-edit] Publish failed for ${segment}:`, pubErr);
        }
      }

      savedKeys.push(rootKey);
    }

    try {
      revalidatePath('/', 'layout');
    } catch {
      // ignore
    }

    return NextResponse.json({
      ok: true,
      message: `Successfully saved & published ${savedKeys.length} section(s) to Firestore!`,
      savedKeys,
    });
  } catch (err: any) {
    console.error('[visual-edit/save] Error:', err);
    return NextResponse.json({ ok: false, error: err.message || 'Save failed' }, { status: 500 });
  }
}
