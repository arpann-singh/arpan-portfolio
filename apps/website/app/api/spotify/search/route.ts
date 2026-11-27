import { NextRequest, NextResponse } from 'next/server';

const SPOTIFY_TOKEN_ENDPOINT = 'https://accounts.spotify.com/api/token';
const SPOTIFY_SEARCH_ENDPOINT = 'https://api.spotify.com/v1/search';

interface SpotifySearchTrackRaw {
  id: string;
  name: string;
  duration_ms: number;
  artists: Array<{ name: string }>;
  album: {
    name: string;
    images?: Array<{ url: string }>;
  };
  external_urls?: { spotify?: string };
}

function formatDurationMs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

async function getSearchAccessToken(request: NextRequest): Promise<string | null> {
  const clientId = process.env.SPOTIFY_CLIENT_ID?.trim();
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const userRefresh = request.cookies.get('spotify_player_refresh')?.value?.trim();
  const ownerRefresh = process.env.SPOTIFY_REFRESH_TOKEN?.trim();
  const refreshToken = userRefresh || ownerRefresh;

  try {
    const body = refreshToken
      ? new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refreshToken })
      : new URLSearchParams({ grant_type: 'client_credentials' });

    const res = await fetch(SPOTIFY_TOKEN_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basic}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as { access_token?: string };
    return data.access_token ?? null;
  } catch {
    return null;
  }
}

/**
 * Searches Spotify's catalog for tracks so logged-in Spotify users can search
 * and stream any song directly in the Spotify Web Playback SDK player.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q')?.trim() ?? '';

  if (!query || query.length > 140) {
    return NextResponse.json({ results: [] }, { status: 200 });
  }

  const accessToken = await getSearchAccessToken(request);
  if (!accessToken) {
    return NextResponse.json(
      { results: [], error: 'Spotify search is unavailable right now.' },
      { status: 503 },
    );
  }

  try {
    const params = new URLSearchParams({
      q: query,
      type: 'track',
      limit: '8',
    });

    const res = await fetch(`${SPOTIFY_SEARCH_ENDPOINT}?${params.toString()}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      return NextResponse.json({ results: [] }, { status: 200 });
    }

    const data = (await res.json()) as {
      tracks?: { items?: SpotifySearchTrackRaw[] };
    };

    const results = (data.tracks?.items ?? []).map((track) => ({
      id: `sp-search-${track.id}`,
      source: 'spotify' as const,
      title: track.name,
      artist: track.artists.map((a) => a.name).join(', '),
      album: track.album?.name ?? 'Single',
      duration: formatDurationMs(track.duration_ms),
      durationMs: track.duration_ms,
      imageUrl: track.album?.images?.[0]?.url,
      spotifyUrl: track.external_urls?.spotify ?? `https://open.spotify.com/track/${track.id}`,
    }));

    return NextResponse.json(
      { results },
      { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' } },
    );
  } catch {
    return NextResponse.json({ results: [] }, { status: 200 });
  }
}
