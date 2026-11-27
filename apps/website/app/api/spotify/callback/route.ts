import fs from 'node:fs';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { exchangeSpotifyAuthCode } from '@/lib/spotify';
import { verifySignedOAuthState } from '@/lib/oauth-state';

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function saveRefreshTokenToEnvLocal(refreshToken: string): boolean {
  if (process.env.NODE_ENV === 'production') return false;
  try {
    const envPath = path.join(process.cwd(), '.env.local');
    const existing = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
    const line = `SPOTIFY_REFRESH_TOKEN=${refreshToken}`;
    const updated = /^SPOTIFY_REFRESH_TOKEN=.*$/m.test(existing)
      ? existing.replace(/^SPOTIFY_REFRESH_TOKEN=.*$/m, line)
      : `${existing.trimEnd()}\n${line}\n`;
    fs.writeFileSync(envPath, updated, 'utf8');
    process.env.SPOTIFY_REFRESH_TOKEN = refreshToken;
    return true;
  } catch {
    return false;
  }
}

/**
 * Spotify OAuth callback supporting both:
 * - `mode=player`: sets an httpOnly browser cookie for Spotify Web Playback SDK full tracks and redirects to `next`.
 * - `mode=setup` (dev only): saves `SPOTIFY_REFRESH_TOKEN` to `.env.local` and displays setup instructions.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const error = searchParams.get('error');
  const code = searchParams.get('code');
  const returnedState = searchParams.get('state');
  const expectedCookieState = request.cookies.get('spotify_oauth_state')?.value;

  const secret = process.env.SPOTIFY_CLIENT_SECRET?.trim() || '';
  const verifiedSignedState = verifySignedOAuthState(returnedState, secret);
  const cookieStateMatches = Boolean(
    returnedState && expectedCookieState && returnedState === expectedCookieState,
  );
  const isStateValid = Boolean(verifiedSignedState || cookieStateMatches);

  const cookieMode = request.cookies.get('spotify_oauth_mode')?.value;
  const mode: 'player' | 'setup' =
    verifiedSignedState?.mode === 'player' ||
    cookieMode === 'player' ||
    process.env.NODE_ENV === 'production'
      ? 'player'
      : 'setup';

  const rawNext = verifiedSignedState?.next ?? request.cookies.get('spotify_oauth_next')?.value;
  const nextPath =
    rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/music';

  if (mode === 'setup' && process.env.NODE_ENV === 'production') {
    return NextResponse.json(
      { error: 'Spotify OAuth setup callback is disabled in production.' },
      { status: 403 },
    );
  }

  if (error) {
    if (mode === 'player') {
      const sep = nextPath.includes('?') ? '&' : '?';
      return NextResponse.redirect(`${origin}${nextPath}${sep}spotify_player=denied`);
    }
    return new NextResponse(
      `<h1>Spotify Authorization Cancelled</h1><p>${escapeHtml(error)}</p>`,
      { status: 400, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
    );
  }

  if (!code || !isStateValid) {
    if (mode === 'player') {
      return NextResponse.redirect(`${origin}/profile?spotify_player=expired`);
    }
    return new NextResponse(
      `<h1>Invalid or expired OAuth state</h1><p>Please restart from <a href="/api/spotify/login?mode=${mode}">/api/spotify/login?mode=${mode}</a>.</p>`,
      { status: 400, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
    );
  }

  const result = await exchangeSpotifyAuthCode(code, origin);

  if (result.error || !result.refreshToken) {
    if (mode === 'player') {
      return NextResponse.redirect(`${origin}/profile?spotify_player=error`);
    }
    return new NextResponse(
      `<h1>Token Exchange Failed</h1><p>${escapeHtml(result.error || 'No refresh token returned')}</p>`,
      { status: 500, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
    );
  }

  // Always update local dev .env.local so both localhost and 127.0.0.1 have the latest streaming scopes
  const savedLocally = saveRefreshTokenToEnvLocal(result.refreshToken);

  if (mode === 'player') {
    const separator = nextPath.includes('?') ? '&' : '?';
    const response = NextResponse.redirect(`${origin}${nextPath}${separator}spotify_player=connected`);
    response.cookies.set('spotify_player_refresh', result.refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 30,
      path: '/',
    });
    response.cookies.delete('spotify_player_logged_out');
    response.cookies.delete('spotify_oauth_state');
    response.cookies.delete('spotify_oauth_mode');
    response.cookies.delete('spotify_oauth_next');
    return response;
  }

  const envLine = `SPOTIFY_REFRESH_TOKEN=${result.refreshToken}`;
  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8" /><title>Spotify Connected!</title></head>
<body style="font-family:system-ui,sans-serif;background:#111113;color:#f4f1ec;padding:40px;max-width:760px;margin:auto;line-height:1.6">
  <h1 style="margin-top:0;color:#34d399">Spotify Connected!</h1>
  <p>${savedLocally ? 'Automatically saved <code>SPOTIFY_REFRESH_TOKEN</code> to <code>apps/website/.env.local</code>!' : 'Paste this line into <code>apps/website/.env.local</code>:'}</p>
  <pre style="background:#1c1c20;padding:16px;border-radius:12px;overflow-x:auto;border:1px solid #333;user-select:all">${escapeHtml(envLine)}</pre>
  <p style="margin-top:24px"><a href="${escapeHtml(origin)}/music" style="display:inline-block;background:#10b981;color:#052e16;font-weight:700;padding:12px 20px;border-radius:999px;text-decoration:none">Open My Music Universe (/music) →</a></p>
  <p style="color:#a1a1aa;font-size:14px">For production on Vercel, also add <code>SPOTIFY_CLIENT_ID</code>, <code>SPOTIFY_CLIENT_SECRET</code>, and <code>SPOTIFY_REFRESH_TOKEN</code> in Vercel Project Settings → Environment Variables.</p>
</body>
</html>`;

  const response = new NextResponse(html, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
  response.cookies.set('spotify_player_refresh', result.refreshToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 30,
    path: '/',
  });
  response.cookies.delete('spotify_oauth_state');
  response.cookies.delete('spotify_oauth_mode');
  response.cookies.delete('spotify_oauth_next');
  return response;
}
