import type { Metadata } from 'next';
import { SelectedWorksView } from '@/features/work/selected-works-view';
import { getSelectedWorksData } from '@/lib/portfolio-data';
import { buildPageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const { shell } = await getSelectedWorksData();
  return buildPageMetadata({
    path: '/work',
    title: 'Selected Works',
    description:
      'Selected UI/UX product case studies, brand identities, graphic design systems, and creative engineering projects.',
    defaults: shell.settings.seo,
  });
}

export default async function SelectedWorksPage() {
  const { projects, categories } = await getSelectedWorksData();
  return <SelectedWorksView projects={projects} categories={categories} />;
}
