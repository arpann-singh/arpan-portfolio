import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { fetchVisitorSessionSummary } from '@/lib/user-profile';

export const dynamic = 'force-dynamic';

/**
 * Lightweight endpoint returning the current visitor's Spotify & YouTube login state
 * so the header & UI can show either a Profile chip or a Login button.
 */
export async function GET() {
  try {
    const cookieStore = await cookies();
    const summary = await fetchVisitorSessionSummary(cookieStore);
    return NextResponse.json(summary, {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    return NextResponse.json(
      {
        spotify: null,
        youtube: null,
        spotifyOAuthConfigured: false,
        youtubeOAuthConfigured: false,
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
