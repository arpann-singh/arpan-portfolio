import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getYouTubeAuthorizeUrl, sanitizeNextPath } from '@/lib/user-profile';
import { createSignedOAuthState } from '@/lib/oauth-state';

/**
 * Initiates Google/YouTube OAuth 2.0 login for visitor profile & YouTube library access.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const nextPath = sanitizeNextPath(url.searchParams.get('next'), '/profile');

  const secret = process.env.GOOGLE_CLIENT_SECRET?.trim() || '';
  const state = secret
    ? createSignedOAuthState(secret, { next: nextPath })
    : crypto.randomBytes(16).toString('hex');
  const authorizeUrl = getYouTubeAuthorizeUrl(state, url.origin);

  if (!authorizeUrl) {
    const separator = nextPath.includes('?') ? '&' : '?';
    return NextResponse.redirect(`${url.origin}${nextPath}${separator}youtube=not_configured`);
  }

  const response = NextResponse.redirect(authorizeUrl);
  const cookieOpts = {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 900,
    path: '/',
  };
  response.cookies.set('youtube_oauth_state', state, cookieOpts);
  response.cookies.set('youtube_oauth_next', nextPath, cookieOpts);
  return response;
}
