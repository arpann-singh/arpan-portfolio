import { NextRequest, NextResponse } from 'next/server';

const SPOTIFY_TOKEN_ENDPOINT = 'https://accounts.spotify.com/api/token';

/**
 * Mints a short-lived Spotify access token for the browser Web Playback SDK.
 * Uses the visitor's own `httpOnly` `spotify_player_refresh` cookie (or in local
 * development falls back to `SPOTIFY_REFRESH_TOKEN` if it was authorized with `streaming`).
 */
export async function GET(request: NextRequest) {
  const clientId = process.env.SPOTIFY_CLIENT_ID?.trim();
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET?.trim();
  const explicitlyLoggedOut = request.cookies.get('spotify_player_logged_out')?.value === '1';
  const cookieRefresh = request.cookies.get('spotify_player_refresh')?.value?.trim();
  const devFallbackRefresh =
    !explicitlyLoggedOut && process.env.NODE_ENV !== 'production'
      ? process.env.SPOTIFY_REFRESH_TOKEN?.trim()
      : undefined;
  const refreshToken = cookieRefresh || devFallbackRefresh;

  if (!clientId || !clientSecret || !refreshToken) {
    return NextResponse.json(
      { connected: false, hasStreamingScope: false, accessToken: null },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  try {
    const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    const response = await fetch(SPOTIFY_TOKEN_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basic}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      return NextResponse.json(
        { connected: false, hasStreamingScope: false, accessToken: null },
        { status: 200, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    const data = (await response.json()) as {
      access_token?: string;
      scope?: string;
      expires_in?: number;
    };

    const scopes = (data.scope ?? '').split(/\s+/).filter(Boolean);
    const hasStreamingScope = scopes.includes('streaming');

    if (!data.access_token || !hasStreamingScope) {
      return NextResponse.json(
        {
          connected: false,
          hasStreamingScope: false,
          needsReauth: true,
          accessToken: null,
        },
        { status: 200, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    return NextResponse.json(
      {
        connected: true,
        hasStreamingScope: true,
        accessToken: data.access_token,
        expiresIn: data.expires_in ?? 3600,
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return NextResponse.json(
      { connected: false, hasStreamingScope: false, accessToken: null },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json(
    { disconnected: true },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
  response.cookies.delete('spotify_player_refresh');
  response.cookies.set('spotify_player_logged_out', '1', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 30,
    path: '/',
  });
  return response;
}
