import type { Metadata } from 'next';
import { ArhymView } from '@/features/arhym/arhym-view';
import { getPreviewSession } from '@/lib/portfolio-data';
import { loadSiteShell } from '@/lib/site-defaults';

export const metadata: Metadata = {
  title: 'Arhym — Your Sound, Your Rhythm',
  description:
    'Stream YouTube Music and Spotify’s catalog with lossless FLAC add-ons, a 15-band EQ, 13 home-screen widgets, and native Windows 11 taskbar lyrics.',
};

export default async function ArhymPage() {
  const preview = await getPreviewSession();
  const { settings } = await loadSiteShell(preview.previewToken);
  return (
    <ArhymView
      androidUrl={settings.arhym?.androidUrl}
      windowsUrl={settings.arhym?.windowsUrl}
    />
  );
}
