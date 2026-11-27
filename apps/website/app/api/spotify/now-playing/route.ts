import { NextResponse } from 'next/server';
import { fetchSpotifyDefaultTrack, fetchSpotifyNowPlaying } from '@/lib/spotify';

export async function GET() {
  const configured = Boolean(
    process.env.SPOTIFY_CLIENT_ID &&
      process.env.SPOTIFY_CLIENT_SECRET &&
      process.env.SPOTIFY_REFRESH_TOKEN,
  );

  if (!configured) {
    return NextResponse.json(
      { connected: false, isPlaying: false, track: null, fallbackTrack: null },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
        },
      },
    );
  }

  try {
    const nowPlaying = await fetchSpotifyNowPlaying();
    const fallbackTrack = nowPlaying ? null : await fetchSpotifyDefaultTrack();

    return NextResponse.json(
      {
        connected: true,
        isPlaying: Boolean(nowPlaying?.isPlaying),
        track: nowPlaying,
        fallbackTrack,
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
        },
      },
    );
  } catch {
    return NextResponse.json(
      { connected: false, isPlaying: false, track: null, fallbackTrack: null },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
