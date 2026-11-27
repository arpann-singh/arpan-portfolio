import { NextResponse } from 'next/server';
import { fetchSpotifyMusicUniverseData } from '@/lib/spotify';

export const dynamic = 'force-dynamic';

/**
 * Returns fresh, uncached live Spotify listening stats for `/music` on-demand refresh.
 */
export async function GET() {
  try {
    const data = await fetchSpotifyMusicUniverseData({ fresh: true });
    if (!data) {
      return NextResponse.json(
        { connected: false, data: null },
        { status: 200, headers: { 'Cache-Control': 'no-store' } },
      );
    }
    return NextResponse.json(
      { connected: true, data },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return NextResponse.json(
      { connected: false, data: null },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
