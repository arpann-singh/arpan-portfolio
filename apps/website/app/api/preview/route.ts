import { cookies, draftMode } from 'next/headers';
import { NextResponse } from 'next/server';
import { createPreviewRequestSchema } from '@studio/validation';
import { PREVIEW_COOKIE_NAME, verifySignedPreviewToken } from '@/lib/webhooks';

/**
 * Activates Next.js Draft Mode for a signed, short-lived CMS preview link and redirects
 * to the validated site-relative path.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get('token');
  const requestedPath = url.searchParams.get('path') ?? '/';

  const secret = process.env.PREVIEW_SECRET ?? '';
  const claims = verifySignedPreviewToken(secret, token);
  if (!claims || !token) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: 'forbidden',
          message: 'Invalid or expired preview token.',
          requestId: 'preview-gate',
          details: null,
        },
      },
      { status: 403 },
    );
  }

  const parsedPath = createPreviewRequestSchema.safeParse({ path: requestedPath });
  if (!parsedPath.success) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: 'validation_failed',
          message: 'Invalid preview target path.',
          requestId: 'preview-gate',
          details: null,
        },
      },
      { status: 400 },
    );
  }

  const dm = await draftMode();
  dm.enable();

  const maxAgeSeconds = Math.max(1, Math.floor((claims.exp - Date.now()) / 1000));
  const jar = await cookies();
  jar.set(PREVIEW_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: maxAgeSeconds,
  });

  return NextResponse.redirect(new URL(parsedPath.data.path, url.origin));
}
