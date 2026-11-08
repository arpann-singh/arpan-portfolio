import { cookies, draftMode } from 'next/headers';
import { NextResponse } from 'next/server';
import { PREVIEW_COOKIE_NAME } from '@/lib/webhooks';

/** Disables Next.js Draft Mode, clears the preview token cookie, and returns to `/`. */
export async function GET(request: Request) {
  const dm = await draftMode();
  dm.disable();

  const jar = await cookies();
  jar.delete(PREVIEW_COOKIE_NAME);

  const url = new URL(request.url);
  return NextResponse.redirect(new URL('/', url.origin));
}
