import type {
  ArtworkContent,
  BlogPostContent,
  ContactSubmissionInput,
  DesignTokensContent,
  EducationContent,
  ExperienceContent,
  NavigationContent,
  Page,
  PhotoCollectionContent,
  PhotoContent,
  ProfileContent,
  ProjectCategoryContent,
  PublicListQuery,
  PublicProjectDetail,
  PublicSiteBundle,
  PublishedItem,
  SkillContent,
  WebsiteSettingsContent,
  ProjectContent,
} from '@studio/shared-types';
import { CACHE_TAGS, PREVIEW_TOKEN_HEADER } from './routes.js';
import { createHttpTransport, type TransportOptions } from './transport.js';

export interface PublicApiClientOptions extends Omit<TransportOptions, 'getToken'> {
  /**
   * Optional HMAC-signed preview token supplied by Next.js Draft Mode so server components
   * can render unpublished drafts through the exact same read paths.
   */
  previewToken?: string | null | undefined;
}

export function createPublicApiClient(options: PublicApiClientOptions) {
  const previewHeaders = options.previewToken
    ? { [PREVIEW_TOKEN_HEADER]: options.previewToken }
    : undefined;

  const request = createHttpTransport({
    ...options,
    defaultHeaders: {
      ...options.defaultHeaders,
      ...previewHeaders,
    },
  });

  return {
    getSiteBundle: (signal?: AbortSignal) =>
      request<PublicSiteBundle>('/public/site', {
        cacheTags: [CACHE_TAGS.siteBundle],
        ...(signal ? { signal } : {}),
      }),

    getProfile: (signal?: AbortSignal) =>
      request<ProfileContent | null>('/public/profile', {
        cacheTags: [CACHE_TAGS.singleton('profile')],
        ...(signal ? { signal } : {}),
      }),

    getSettings: (signal?: AbortSignal) =>
      request<WebsiteSettingsContent | null>('/public/settings', {
        cacheTags: [CACHE_TAGS.singleton('website_settings')],
        ...(signal ? { signal } : {}),
      }),

    getDesignTokens: (signal?: AbortSignal) =>
      request<DesignTokensContent | null>('/public/design-tokens', {
        cacheTags: [CACHE_TAGS.singleton('design_tokens')],
        ...(signal ? { signal } : {}),
      }),

    getNavigation: (signal?: AbortSignal) =>
      request<NavigationContent | null>('/public/navigation', {
        cacheTags: [CACHE_TAGS.singleton('navigation')],
        ...(signal ? { signal } : {}),
      }),

    listProjects: (query: PublicListQuery = {}, signal?: AbortSignal) =>
      request<Page<PublishedItem<ProjectContent>>>('/public/projects', {
        query: { ...query },
        cacheTags: [CACHE_TAGS.collection('projects')],
        ...(signal ? { signal } : {}),
      }),

    getProjectBySlug: (slug: string, signal?: AbortSignal) =>
      request<PublicProjectDetail>(`/public/projects/${encodeURIComponent(slug)}`, {
        cacheTags: [CACHE_TAGS.collection('projects'), CACHE_TAGS.itemSlug('projects', slug)],
        ...(signal ? { signal } : {}),
      }),

    listProjectCategories: (signal?: AbortSignal) =>
      request<PublishedItem<ProjectCategoryContent>[]>('/public/project-categories', {
        cacheTags: [CACHE_TAGS.collection('project_categories')],
        ...(signal ? { signal } : {}),
      }),

    listGraphicDesign: (query: PublicListQuery = {}, signal?: AbortSignal) =>
      request<Page<PublishedItem<ArtworkContent>>>('/public/graphic-design', {
        query: { ...query },
        cacheTags: [CACHE_TAGS.collection('graphic_design')],
        ...(signal ? { signal } : {}),
      }),

    getArtworkBySlug: (slug: string, signal?: AbortSignal) =>
      request<PublishedItem<ArtworkContent>>(`/public/graphic-design/${encodeURIComponent(slug)}`, {
        cacheTags: [
          CACHE_TAGS.collection('graphic_design'),
          CACHE_TAGS.itemSlug('graphic_design', slug),
        ],
        ...(signal ? { signal } : {}),
      }),

    listPhotography: (query: PublicListQuery = {}, signal?: AbortSignal) =>
      request<Page<PublishedItem<PhotoContent>>>('/public/photography', {
        query: { ...query },
        cacheTags: [CACHE_TAGS.collection('photography')],
        ...(signal ? { signal } : {}),
      }),

    listPhotoCollections: (signal?: AbortSignal) =>
      request<PublishedItem<PhotoCollectionContent>[]>('/public/photography-collections', {
        cacheTags: [CACHE_TAGS.collection('photography_collections')],
        ...(signal ? { signal } : {}),
      }),

    listBlogPosts: (query: PublicListQuery = {}, signal?: AbortSignal) =>
      request<Page<PublishedItem<BlogPostContent>>>('/public/blog-posts', {
        query: { ...query },
        cacheTags: [CACHE_TAGS.collection('blog_posts')],
        ...(signal ? { signal } : {}),
      }),

    getBlogPostBySlug: (slug: string, signal?: AbortSignal) =>
      request<PublishedItem<BlogPostContent>>(`/public/blog-posts/${encodeURIComponent(slug)}`, {
        cacheTags: [CACHE_TAGS.collection('blog_posts'), CACHE_TAGS.itemSlug('blog_posts', slug)],
        ...(signal ? { signal } : {}),
      }),

    listSkills: (signal?: AbortSignal) =>
      request<PublishedItem<SkillContent>[]>('/public/skills', {
        cacheTags: [CACHE_TAGS.collection('skills')],
        ...(signal ? { signal } : {}),
      }),

    listExperience: (signal?: AbortSignal) =>
      request<PublishedItem<ExperienceContent>[]>('/public/experience', {
        cacheTags: [CACHE_TAGS.collection('experience')],
        ...(signal ? { signal } : {}),
      }),

    listEducation: (signal?: AbortSignal) =>
      request<PublishedItem<EducationContent>[]>('/public/education', {
        cacheTags: [CACHE_TAGS.collection('education')],
        ...(signal ? { signal } : {}),
      }),

    submitContact: (payload: ContactSubmissionInput, signal?: AbortSignal) =>
      request<{ received: true; id: string }>('/public/contact', {
        method: 'POST',
        body: payload,
        ...(signal ? { signal } : {}),
      }),
  };
}

export type PublicApiClient = ReturnType<typeof createPublicApiClient>;
