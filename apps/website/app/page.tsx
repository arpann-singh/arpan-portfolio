import type { Metadata } from 'next';
import { HomeView } from '@/features/home/home-view';
import { getHomepageData } from '@/lib/portfolio-data';
import { buildPageMetadata, buildPersonJsonLd, serializeJsonLd } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const { shell } = await getHomepageData();
  const title =
    shell.profile.displayName.trim().length > 0
      ? `${shell.profile.displayName} — ${shell.profile.roleTitle}`
      : shell.settings.seo.siteName;

  return buildPageMetadata({
    path: '/',
    title,
    description: shell.settings.seo.description,
    defaults: shell.settings.seo,
  });
}

export default async function HomePage() {
  const data = await getHomepageData();
  const personJsonLd = buildPersonJsonLd(data.shell.profile, data.shell.settings.seo);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(personJsonLd) }}
      />
      <HomeView data={data} />
    </>
  );
}
