import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';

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
    if (!(key in current) || typeof current[key] !== 'object' || current[key] === null) {
      current[key] = {};
    }
    current = current[key];
  }
  current[path[path.length - 1]!] = value;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { updates, action = 'publish' } = body as {
      updates: Record<string, any>;
      action?: 'draft' | 'publish';
    };

    if (!updates || typeof updates !== 'object') {
      return NextResponse.json({ ok: false, error: 'Invalid updates payload' }, { status: 400 });
    }

    // Group updates by top-level singleton
    const groupedUpdates: Record<string, Record<string, any>> = {};
    for (const [fieldPath, val] of Object.entries(updates)) {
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

    for (const [rootKey, diffs] of Object.entries(groupedUpdates)) {
      const segment = SINGLETON_SEGMENTS[rootKey];
      if (!segment) continue;

      // 1. Fetch current draft & concurrency token from backend
      const getRes = await fetch(`${BACKEND_BASE_URL}/admin/${segment}`, {
        headers: {
          Authorization: 'Bearer demo-admin-token',
        },
      });

      if (!getRes.ok) {
        console.warn(`[visual-edit] Failed to get ${segment}: ${getRes.status}`);
        continue;
      }

      const currentJson = await getRes.json();
      const currentDraft = currentJson?.data?.draft ?? {};
      const expectedUpdatedAt = currentJson?.data?.updatedAt;

      // 2. Deep-merge diffs into draft so sibling properties are preserved
      const mergedDraft = deepMerge(currentDraft, diffs);

      // 3. Save updated draft with concurrency token
      const patchRes = await fetch(`${BACKEND_BASE_URL}/admin/${segment}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer demo-admin-token',
        },
        body: JSON.stringify({
          draft: mergedDraft,
          expectedUpdatedAt,
        }),
      });

      if (!patchRes.ok) {
        const errText = await patchRes.text();
        console.error(`[visual-edit] Failed to patch ${segment}:`, errText);
        continue;
      }

      const patchJson = await patchRes.json();
      const nextExpectedUpdatedAt = patchJson?.data?.updatedAt ?? expectedUpdatedAt;

      // 4. Publish if requested
      if (action === 'publish') {
        const pubRes = await fetch(`${BACKEND_BASE_URL}/admin/${segment}/publish`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer demo-admin-token',
          },
          body: JSON.stringify({
            expectedUpdatedAt: nextExpectedUpdatedAt,
            note: 'Visual studio live edit',
          }),
        });

        if (!pubRes.ok) {
          const pubErr = await pubRes.text();
          console.warn(`[visual-edit] Publish failed for ${segment}:`, pubErr);
        }
      }

      savedKeys.push(rootKey);
    }

    // Invalidate Next.js cache so page reflects changes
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
