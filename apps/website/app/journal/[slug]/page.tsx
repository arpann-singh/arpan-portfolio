import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ReadingProgress } from '@/components/ui/reading-progress';
import { JournalPostView } from '@/features/journal/journal-post-view';
import { getJournalPostData } from '@/lib/portfolio-data';
import { buildArticleJsonLd, buildPageMetadata, serializeJsonLd } from '@/lib/seo';

interface JournalPostPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: JournalPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { shell, post } = await getJournalPostData(slug);

  if (!post) {
    return buildPageMetadata({
      path: `/journal/${slug}`,
      title: 'Entry Not Found',
      description: shell.settings.seo.description,
      defaults: shell.settings.seo,
      overrides: { title: null, description: null, ogImage: null, noIndex: true },
    });
  }

  return buildPageMetadata({
    path: `/journal/${post.slug}`,
    title: post.title,
    description: post.excerpt,
    defaults: shell.settings.seo,
    overrides: post.seo,
    fallbackImage: post.coverImage,
    type: 'article',
    publishedTime: post.publishedAt,
    modifiedTime: post.updatedAt,
  });
}

export default async function JournalPostPage({ params }: JournalPostPageProps) {
  const { slug } = await params;
  const { shell, post } = await getJournalPostData(slug);

  if (!post) {
    notFound();
  }

  const jsonLd = buildArticleJsonLd(post, shell.settings.seo);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <ReadingProgress />
      <JournalPostView post={post} />
    </>
  );
}
