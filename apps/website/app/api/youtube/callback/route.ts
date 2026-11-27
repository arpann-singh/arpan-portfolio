import { NextRequest, NextResponse } from 'next/server';
import { exchangeYouTubeAuthCode, sanitizeNextPath } from '@/lib/user-profile';
import { verifySignedOAuthState } from '@/lib/oauth-state';

/**
 * Handles Google/YouTube OAuth 2.0 callback, stores httpOnly session cookies,
 * and redirects back to the visitor's profile page.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const error = searchParams.get('error');
  const code = searchParams.get('code');
  const returnedState = searchParams.get('state');
  const expectedCookieState = request.cookies.get('youtube_oauth_state')?.value;

  const secret = process.env.GOOGLE_CLIENT_SECRET?.trim() || '';
  const verifiedSignedState = verifySignedOAuthState(returnedState, secret);
  const cookieStateMatches = Boolean(
    returnedState && expectedCookieState && returnedState === expectedCookieState,
  );
  const isStateValid = Boolean(verifiedSignedState || cookieStateMatches);

  const nextPath = sanitizeNextPath(
    verifiedSignedState?.next ?? request.cookies.get('youtube_oauth_next')?.value,
    '/profile',
  );
  const sep = nextPath.includes('?') ? '&' : '?';

  if (error) {
    return NextResponse.redirect(`${origin}${nextPath}${sep}youtube=denied`);
  }

  if (!code || !isStateValid) {
    return NextResponse.redirect(`${origin}${nextPath}${sep}youtube=invalid_state`);
  }

  const result = await exchangeYouTubeAuthCode(code, origin);
  if (result.error || !result.accessToken) {
    return NextResponse.redirect(`${origin}${nextPath}${sep}youtube=error`);
  }

  const response = NextResponse.redirect(`${origin}${nextPath}${sep}youtube=connected`);
  const secure = process.env.NODE_ENV === 'production';

  response.cookies.set('youtube_access', result.accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    maxAge: Math.max(300, result.expiresIn - 60),
    path: '/',
  });

  if (result.refreshToken) {
    response.cookies.set('youtube_refresh', result.refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure,
      maxAge: 60 * 60 * 24 * 30,
      path: '/',
    });
  }

  response.cookies.delete('youtube_oauth_state');
  response.cookies.delete('youtube_oauth_next');
  return response;
}
