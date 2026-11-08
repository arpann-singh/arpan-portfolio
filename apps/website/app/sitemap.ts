import type { MetadataRoute } from 'next';
import { SITE_ROUTES } from '@studio/shared-types';
import { getSitemapEntriesData } from '@/lib/portfolio-data';
import { getCanonicalSiteUrl } from '@/lib/seo';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getCanonicalSiteUrl();
  const { projects, posts } = await getSitemapEntriesData();

  const staticEntries: MetadataRoute.Sitemap = SITE_ROUTES.map((route) => ({
    url: `${siteUrl}${route === '/' ? '' : route}`,
    changeFrequency: route === '/' || route === '/work' ? 'weekly' : 'monthly',
    priority: route === '/' ? 1 : route === '/work' ? 0.9 : 0.75,
  }));

  const projectEntries: MetadataRoute.Sitemap = projects
    .filter((project) => !project.seo.noIndex)
    .map((project) => ({
      url: `${siteUrl}/work/${encodeURIComponent(project.slug)}`,
      lastModified: new Date(project.updatedAt),
      changeFrequency: 'monthly',
      priority: project.featured ? 0.85 : 0.7,
    }));

  const journalEntries: MetadataRoute.Sitemap = posts
    .filter((post) => !post.seo.noIndex)
    .map((post) => ({
      url: `${siteUrl}/journal/${encodeURIComponent(post.slug)}`,
      lastModified: new Date(post.updatedAt),
      changeFrequency: 'monthly',
      priority: 0.65,
    }));

  return [...staticEntries, ...projectEntries, ...journalEntries];
}
