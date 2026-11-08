import type { Metadata } from 'next';
import { PhotographyView } from '@/features/photography/photography-view';
import { getPhotographyData } from '@/lib/portfolio-data';
import { buildPageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const { shell } = await getPhotographyData();
  return buildPageMetadata({
    path: '/photography',
    title: 'Photography',
    description:
      'Street, architectural, portrait, and observational photography series with full-resolution EXIF inspection.',
    defaults: shell.settings.seo,
  });
}

export default async function PhotographyPage() {
  const { photos, collections } = await getPhotographyData();
  return <PhotographyView photos={photos} collections={collections} />;
}
