import type { Metadata } from 'next';
import { getPreviewSession } from '@/lib/portfolio-data';
import { loadSiteShell } from '@/lib/site-defaults';
import { MusicUniverseView } from '@/features/music/music-universe-view';

export const metadata: Metadata = {
  title: 'My Music Universe · Sonic Identity & Listening Analytics',
  description:
    'Interactive sonic telemetry, top 10 artists, top 10 tracks, most-played vinyl albums, favourite genres, listening personality archetype, temporal taste evolution, and shareable music personality card generator.',
};

export default async function MusicUniversePage() {
  const preview = await getPreviewSession();
  const shell = await loadSiteShell(preview.previewToken);

  return <MusicUniverseView shell={shell} />;
}
