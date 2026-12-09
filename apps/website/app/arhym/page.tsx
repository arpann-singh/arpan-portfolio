import type { Metadata } from 'next';
import { ArhymView } from '@/features/arhym/arhym-view';

export const metadata: Metadata = {
  title: 'Arhym — Your Sound, Your Rhythm',
  description:
    'Stream YouTube Music and Spotify’s catalog with lossless FLAC add-ons, a 15-band EQ, 13 home-screen widgets, and native Windows 11 taskbar lyrics.',
};

export default function ArhymPage() {
  return <ArhymView />;
}
