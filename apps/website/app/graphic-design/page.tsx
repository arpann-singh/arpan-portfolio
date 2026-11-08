import type { Metadata } from 'next';
import { GraphicDesignView } from '@/features/graphic-design/graphic-design-view';
import { getGraphicDesignData } from '@/lib/portfolio-data';
import { buildPageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const { shell } = await getGraphicDesignData();
  return buildPageMetadata({
    path: '/graphic-design',
    title: 'Graphic Design',
    description:
      'Posters, event branding, visual identities, logos, experimental typography, and campaign compositions.',
    defaults: shell.settings.seo,
  });
}

export default async function GraphicDesignPage() {
  const { artworks } = await getGraphicDesignData();
  return <GraphicDesignView artworks={artworks} />;
}
