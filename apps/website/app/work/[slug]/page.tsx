import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ReadingProgress } from '@/components/ui/reading-progress';
import { CaseStudyView } from '@/features/work/case-study-view';
import { getProjectDetailData } from '@/lib/portfolio-data';
import { buildPageMetadata, buildProjectJsonLd, serializeJsonLd } from '@/lib/seo';

interface ProjectPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { shell, detail } = await getProjectDetailData(slug);

  if (!detail) {
    return buildPageMetadata({
      path: `/work/${slug}`,
      title: 'Case Study Not Found',
      description: shell.settings.seo.description,
      defaults: shell.settings.seo,
      overrides: { title: null, description: null, ogImage: null, noIndex: true },
    });
  }

  return buildPageMetadata({
    path: `/work/${detail.project.slug}`,
    title: detail.project.title,
    description: detail.project.summary,
    defaults: shell.settings.seo,
    overrides: detail.project.seo,
    fallbackImage: detail.project.coverImage,
    type: 'article',
    publishedTime: detail.project.publishedAt,
    modifiedTime: detail.project.updatedAt,
  });
}

export default async function ProjectDetailPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const { shell, detail } = await getProjectDetailData(slug);

  if (!detail) {
    notFound();
  }

  const jsonLd = buildProjectJsonLd(detail.project, shell.settings.seo);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <ReadingProgress />
      <CaseStudyView detail={detail} />
    </>
  );
}
