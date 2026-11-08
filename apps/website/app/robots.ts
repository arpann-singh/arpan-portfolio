import type { MetadataRoute } from 'next';
import { getCanonicalSiteUrl } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getCanonicalSiteUrl();

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/design-system'],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
