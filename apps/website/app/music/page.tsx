import type { Metadata } from 'next';
import { getPreviewSession } from '@/lib/portfolio-data';
import { loadSiteShell } from '@/lib/site-defaults';
import { fetchSpotifyMusicUniverseData } from '@/lib/spotify';
import { MusicUniverseView } from '@/features/music/music-universe-view';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'My Music Universe · Sonic Identity & Listening Analytics',
  description:
    'Interactive sonic telemetry, top 10 artists, top 10 tracks, most-played vinyl albums, favourite genres, listening personality archetype, temporal taste evolution, and shareable music personality card generator.',
};

export default async function MusicUniversePage() {
  const preview = await getPreviewSession();
  const [shell, spotifyData] = await Promise.all([
    loadSiteShell(preview.previewToken),
    fetchSpotifyMusicUniverseData(),
  ]);

  return <MusicUniverseView shell={shell} spotifyData={spotifyData} />;
}
