import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getSpotifyAuthorizeUrl } from '@/lib/spotify';
import { createSignedOAuthState } from '@/lib/oauth-state';

/**
 * Starts Spotify OAuth.
 * - `?mode=player` enables full-length Spotify Web Playback SDK login (dev & prod).
 * - Default mode is the local-dev-only owner setup helper for obtaining `SPOTIFY_REFRESH_TOKEN`.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  if (url.hostname === 'localhost') {
    url.hostname = '127.0.0.1';
    return NextResponse.redirect(url.toString());
  }

  const { searchParams, origin } = url;
  const mode = searchParams.get('mode') === 'player' ? 'player' : 'setup';
  const rawNext = searchParams.get('next');
  const nextPath =
    rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/music';

  if (mode === 'setup' && process.env.NODE_ENV === 'production') {
    return NextResponse.json(
      { error: 'Spotify OAuth setup route is disabled in production.' },
      { status: 403 },
    );
  }

  const secret = process.env.SPOTIFY_CLIENT_SECRET?.trim() || '';
  const state = secret
    ? createSignedOAuthState(secret, { mode, next: nextPath })
    : crypto.randomBytes(16).toString('hex');
  const authorizeUrl = getSpotifyAuthorizeUrl(state, origin);

  if (!authorizeUrl) {
    const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8" /><title>Spotify Setup — Missing Client ID</title></head>
<body style="font-family:system-ui,sans-serif;background:#111113;color:#f4f1ec;padding:40px;max-width:720px;margin:auto;line-height:1.6">
  <h1 style="margin-top:0">Add your Spotify Client ID &amp; Secret first</h1>
  <p>Add these two lines to <code>apps/website/.env.local</code>, restart the dev server, and refresh this page:</p>
  <pre style="background:#1c1c20;padding:16px;border-radius:12px;overflow:auto">SPOTIFY_CLIENT_ID=your_client_id_here
SPOTIFY_CLIENT_SECRET=your_client_secret_here</pre>
</body>
</html>`;
    return new NextResponse(html, {
      status: 400,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }

  const response = NextResponse.redirect(authorizeUrl);
  const cookieOpts = {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 900,
    path: '/',
  };
  response.cookies.set('spotify_oauth_state', state, cookieOpts);
  response.cookies.set('spotify_oauth_mode', mode, cookieOpts);
  response.cookies.set('spotify_oauth_next', nextPath, cookieOpts);
  return response;
}
