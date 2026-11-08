import type { Metadata } from 'next';
import type {
  BlogPostContent,
  ImageRef,
  ProfileContent,
  ProjectContent,
  PublishedItem,
  SeoDefaults,
  SeoOverrides,
} from '@studio/shared-types';

export function getCanonicalSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

export interface PageMetadataInput {
  path: string;
  title: string;
  description: string;
  defaults: SeoDefaults;
  overrides?: SeoOverrides | undefined;
  fallbackImage?: ImageRef | null | undefined;
  type?: 'website' | 'article' | undefined;
  publishedTime?: string | undefined;
  modifiedTime?: string | undefined;
}

export function buildPageMetadata(input: PageMetadataInput): Metadata {
  const siteUrl = getCanonicalSiteUrl();
  const normalizedPath = input.path.startsWith('/') ? input.path : `/${input.path}`;
  const canonicalUrl = `${siteUrl}${normalizedPath === '/' ? '' : normalizedPath}`;

  const effectiveTitle = input.overrides?.title?.trim() || input.title;
  const effectiveDescription = input.overrides?.description?.trim() || input.description;
  const ogImage = input.overrides?.ogImage ?? input.fallbackImage ?? input.defaults.ogImage;
  const noIndex = Boolean(input.overrides?.noIndex);

  return {
    title: effectiveTitle,
    description: effectiveDescription,
    alternates: {
      canonical: canonicalUrl,
    },
    ...(noIndex
      ? {
          robots: {
            index: false,
            follow: false,
          },
        }
      : {}),
    openGraph: {
      type: input.type ?? 'website',
      url: canonicalUrl,
      siteName: input.defaults.siteName,
      title: effectiveTitle,
      description: effectiveDescription,
      ...(ogImage
        ? {
            images: [
              {
                url: ogImage.url,
                width: ogImage.width,
                height: ogImage.height,
                alt: ogImage.alt,
              },
            ],
          }
        : {}),
      ...(input.type === 'article' && input.publishedTime
        ? { publishedTime: input.publishedTime }
        : {}),
      ...(input.type === 'article' && input.modifiedTime
        ? { modifiedTime: input.modifiedTime }
        : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: effectiveTitle,
      description: effectiveDescription,
      ...(ogImage ? { images: [ogImage.url] } : {}),
      ...(input.defaults.xHandle ? { creator: input.defaults.xHandle } : {}),
    },
  };
}

/** Escapes `<` so JSON-LD payloads embedded in `<script>` tags cannot break out into HTML. */
export function serializeJsonLd(payload: Record<string, unknown>): string {
  return JSON.stringify(payload).replace(/</g, '\\u003c');
}

export function buildPersonJsonLd(
  profile: ProfileContent,
  defaults: SeoDefaults,
): Record<string, unknown> {
  const siteUrl = getCanonicalSiteUrl();
  const name = profile.displayName.trim() || defaults.siteName;
  const sameAs = profile.socialLinks.filter((s) => s.visible).map((s) => s.url);

  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name,
    jobTitle: profile.roleTitle,
    description: profile.shortBio.trim() || defaults.description,
    url: siteUrl,
    ...(profile.portrait ? { image: profile.portrait.url } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
}

export function buildProjectJsonLd(
  project: PublishedItem<ProjectContent>,
  defaults: SeoDefaults,
): Record<string, unknown> {
  const siteUrl = getCanonicalSiteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: project.title,
    headline: project.subtitle ?? project.title,
    description: project.summary,
    url: `${siteUrl}/work/${encodeURIComponent(project.slug)}`,
    datePublished: project.publishedAt,
    dateModified: project.updatedAt,
    keywords: project.tags.join(', '),
    ...(project.coverImage ? { image: project.coverImage.url } : {}),
    creator: {
      '@type': 'Organization',
      name: defaults.siteName,
    },
  };
}

export function buildArticleJsonLd(
  post: PublishedItem<BlogPostContent>,
  defaults: SeoDefaults,
): Record<string, unknown> {
  const siteUrl = getCanonicalSiteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt,
    url: `${siteUrl}/journal/${encodeURIComponent(post.slug)}`,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    ...(post.coverImage ? { image: post.coverImage.url } : {}),
    publisher: {
      '@type': 'Organization',
      name: defaults.siteName,
    },
  };
}
