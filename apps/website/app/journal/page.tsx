import type { Metadata } from 'next';
import { JournalListView } from '@/features/journal/journal-list-view';
import { getJournalListData } from '@/lib/portfolio-data';
import { buildPageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const { shell } = await getJournalListData();
  return buildPageMetadata({
    path: '/journal',
    title: 'Journal',
    description:
      'Essays, design systems notes, motion studies, and technical reflections from the studio.',
    defaults: shell.settings.seo,
  });
}

export default async function JournalPage() {
  const { posts } = await getJournalListData();
  return <JournalListView posts={posts} />;
}
