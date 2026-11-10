import { cookies, draftMode } from 'next/headers';
import type {
  ArtworkContent,
  BlogPostContent,
  EducationContent,
  ExperienceContent,
  PhotoCollectionContent,
  PhotoContent,
  ProjectCategoryContent,
  ProjectContent,
  PublicProjectDetail,
  PublishedItem,
  SkillContent,
} from '@studio/shared-types';
import {
  CACHE_TAGS,
  PortfolioApiError,
  createPublicApiClient,
  type PublicApiClient,
} from '@/lib/contracts';
import { loadSiteShell, type ResolvedSiteShell } from '@/lib/site-defaults';
import { PREVIEW_COOKIE_NAME } from '@/lib/webhooks';
import {
  DEMO_ARTWORKS,
  DEMO_EDUCATION,
  DEMO_EXPERIENCE,
  DEMO_JOURNAL_POSTS,
  DEMO_PHOTO_COLLECTIONS,
  DEMO_PHOTOS,
  DEMO_PROJECT_CATEGORIES,
  DEMO_PROJECTS,
  DEMO_SKILLS,
} from '@/lib/demo-data';

export interface PreviewSessionState {
  enabled: boolean;
  previewToken: string | null;
}

export async function getPreviewSession(): Promise<PreviewSessionState> {
  try {
    const dm = await draftMode();
    if (!dm.isEnabled) {
      return { enabled: false, previewToken: null };
    }
    const jar = await cookies();
    const token = jar.get(PREVIEW_COOKIE_NAME)?.value ?? null;
    return { enabled: Boolean(token), previewToken: token };
  } catch {
    // During static prerender outside a request context, draftMode is inactive.
    return { enabled: false, previewToken: null };
  }
}

async function getConfiguredClient(): Promise<{
  client: PublicApiClient | null;
  preview: PreviewSessionState;
}> {
  const preview = await getPreviewSession();
  const baseUrl = process.env.PORTFOLIO_API_BASE_URL?.trim();
  if (!baseUrl) {
    return { client: null, preview };
  }

  const client = createPublicApiClient({
    baseUrl,
    previewToken: preview.previewToken,
    decorateRequestInit: ({ path, isPreview }) => {
      if (isPreview || process.env.NODE_ENV !== 'test') {
        return { cache: 'no-store' };
      }
      const tags: string[] = [CACHE_TAGS.siteBundle];
      if (path.includes('/projects')) tags.push(CACHE_TAGS.collection('projects'));
      if (path.includes('/project-categories')) {
        tags.push(CACHE_TAGS.collection('project_categories'));
      }
      if (path.includes('/graphic-design')) tags.push(CACHE_TAGS.collection('graphic_design'));
      if (path.includes('/photography')) tags.push(CACHE_TAGS.collection('photography'));
      if (path.includes('/photography-collections')) {
        tags.push(CACHE_TAGS.collection('photography_collections'));
      }
      if (path.includes('/blog-posts')) tags.push(CACHE_TAGS.collection('blog_posts'));
      if (path.includes('/skills')) tags.push(CACHE_TAGS.collection('skills'));
      if (path.includes('/experience')) tags.push(CACHE_TAGS.collection('experience'));
      if (path.includes('/education')) tags.push(CACHE_TAGS.collection('education'));
      return { next: { tags, revalidate: 3600 } } as RequestInit;
    },
  });

  return { client, preview };
}

async function safeRead<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch {
    return fallback;
  }
}

export interface HomepageData {
  shell: ResolvedSiteShell;
  featuredProjects: PublishedItem<ProjectContent>[];
  categories: PublishedItem<ProjectCategoryContent>[];
  artworks: PublishedItem<ArtworkContent>[];
  photos: PublishedItem<PhotoContent>[];
  skills: PublishedItem<SkillContent>[];
}

export async function getHomepageData(): Promise<HomepageData> {
  const { client, preview } = await getConfiguredClient();
  const shell = await loadSiteShell(preview.previewToken);

  if (!client) {
    const demoShell = {
      ...shell,
      profile: {
        ...shell.profile,
        displayName: shell.profile.displayName.trim() || 'ARPANN SINGH',
        roleTitle: shell.profile.roleTitle.trim() || 'Art Director · Creative Technologist',
        shortBio:
          shell.profile.shortBio.trim() ||
          'Interdisciplinary graphic designer, creative technologist, and brand architect crafting spatial, editorial, and interactive systems.',
        introduction:
          shell.profile.introduction.trim() ||
          'Operating at the intersection of Swiss typography, real-time creative computing, and tactile brand identity.',
        location: shell.profile.location || 'NEW DELHI / GLOBAL',
        philosophy:
          shell.profile.philosophy ||
          'Design is the synthesis of mathematical rigor and visceral aesthetic expression.',
      },
    };
    return {
      shell: demoShell,
      featuredProjects: DEMO_PROJECTS.slice(0, 6),
      categories: DEMO_PROJECT_CATEGORIES,
      artworks: DEMO_ARTWORKS,
      photos: DEMO_PHOTOS,
      skills: DEMO_SKILLS,
    };
  }

  const [projectsPage, categories, artworksPage, photosPage, skills] = await Promise.all([
    safeRead(() => client.listProjects({ limit: 12 }), { items: [], nextCursor: null }),
    safeRead(() => client.listProjectCategories(), []),
    safeRead(() => client.listGraphicDesign({ featured: true, limit: 6 }), {
      items: [],
      nextCursor: null,
    }),
    safeRead(() => client.listPhotography({ featured: true, limit: 6 }), {
      items: [],
      nextCursor: null,
    }),
    safeRead(() => client.listSkills(), []),
  ]);

  // Honour explicit featuredProjectIds order when configured; otherwise fall back to featured/sortOrder.
  const featuredIds = shell.settings.featuredProjectIds;
  let featuredProjects: PublishedItem<ProjectContent>[];
  if (featuredIds.length > 0) {
    const byId = new Map(projectsPage.items.map((p) => [p.id, p]));
    featuredProjects = featuredIds
      .map((id) => byId.get(id))
      .filter((item): item is PublishedItem<ProjectContent> => item !== undefined);
    if (featuredProjects.length === 0) {
      featuredProjects = projectsPage.items.slice(0, 6);
    }
  } else {
    const flagged = projectsPage.items.filter((p) => p.featured);
    featuredProjects = (flagged.length > 0 ? flagged : projectsPage.items).slice(0, 6);
  }

  return {
    shell,
    featuredProjects,
    categories,
    artworks: artworksPage.items,
    photos: photosPage.items,
    skills,
  };
}

export async function getSelectedWorksData(): Promise<{
  shell: ResolvedSiteShell;
  projects: PublishedItem<ProjectContent>[];
  categories: PublishedItem<ProjectCategoryContent>[];
}> {
  const { client, preview } = await getConfiguredClient();
  const shell = await loadSiteShell(preview.previewToken);
  if (!client) {
    return {
      shell,
      projects: DEMO_PROJECTS,
      categories: DEMO_PROJECT_CATEGORIES.filter((c) => c.visible),
    };
  }

  const [projectsPage, categories] = await Promise.all([
    safeRead(() => client.listProjects({ limit: 60 }), { items: [], nextCursor: null }),
    safeRead(() => client.listProjectCategories(), []),
  ]);

  return {
    shell,
    projects: projectsPage.items,
    categories: categories.filter((c) => c.visible),
  };
}

export async function getProjectDetailData(slug: string): Promise<{
  shell: ResolvedSiteShell;
  detail: PublicProjectDetail | null;
}> {
  const { client, preview } = await getConfiguredClient();
  const shell = await loadSiteShell(preview.previewToken);
  if (!client) {
    const foundIndex = DEMO_PROJECTS.findIndex((p) => p.slug === slug);
    if (foundIndex === -1) {
      return { shell, detail: null };
    }
    const current = DEMO_PROJECTS[foundIndex]!;
    const category = DEMO_PROJECT_CATEGORIES.find((c) => c.id === current.categoryId) ?? null;
    const nextItem =
      DEMO_PROJECTS.find((p) => p.id === current.nextProjectId) ??
      DEMO_PROJECTS[(foundIndex + 1) % DEMO_PROJECTS.length] ??
      null;
    const next = nextItem
      ? {
          id: nextItem.id,
          slug: nextItem.slug,
          title: nextItem.title,
          coverImage: nextItem.coverImage,
        }
      : null;
    return {
      shell,
      detail: {
        project: current,
        category,
        next,
      },
    };
  }

  try {
    const detail = await client.getProjectBySlug(slug);
    return { shell, detail };
  } catch (error) {
    if (error instanceof PortfolioApiError && error.status === 404) {
      return { shell, detail: null };
    }
    return { shell, detail: null };
  }
}

export async function getGraphicDesignData(): Promise<{
  shell: ResolvedSiteShell;
  artworks: PublishedItem<ArtworkContent>[];
}> {
  const { client, preview } = await getConfiguredClient();
  const shell = await loadSiteShell(preview.previewToken);
  if (!client) {
    return { shell, artworks: DEMO_ARTWORKS };
  }

  const page = await safeRead(() => client.listGraphicDesign({ limit: 80 }), {
    items: [],
    nextCursor: null,
  });

  return { shell, artworks: page.items };
}

export async function getPhotographyData(): Promise<{
  shell: ResolvedSiteShell;
  photos: PublishedItem<PhotoContent>[];
  collections: PublishedItem<PhotoCollectionContent>[];
}> {
  const { client, preview } = await getConfiguredClient();
  const shell = await loadSiteShell(preview.previewToken);
  if (!client) {
    return { shell, photos: DEMO_PHOTOS, collections: DEMO_PHOTO_COLLECTIONS };
  }

  const [photosPage, collections] = await Promise.all([
    safeRead(() => client.listPhotography({ limit: 80 }), { items: [], nextCursor: null }),
    safeRead(() => client.listPhotoCollections(), []),
  ]);

  return { shell, photos: photosPage.items, collections };
}

export async function getAboutData(): Promise<{
  shell: ResolvedSiteShell;
  skills: PublishedItem<SkillContent>[];
  experience: PublishedItem<ExperienceContent>[];
  education: PublishedItem<EducationContent>[];
  photos: PublishedItem<PhotoContent>[];
}> {
  const { client, preview } = await getConfiguredClient();
  const shell = await loadSiteShell(preview.previewToken);
  if (!client) {
    return {
      shell,
      skills: DEMO_SKILLS,
      experience: DEMO_EXPERIENCE,
      education: DEMO_EDUCATION,
      photos: DEMO_PHOTOS,
    };
  }

  const [skills, experience, education, photosPage] = await Promise.all([
    safeRead(() => client.listSkills(), []),
    safeRead(() => client.listExperience(), []),
    safeRead(() => client.listEducation(), []),
    safeRead(() => client.listPhotography({ featured: true, limit: 4 }), {
      items: [],
      nextCursor: null,
    }),
  ]);

  return { shell, skills, experience, education, photos: photosPage.items };
}

export async function getContactData(): Promise<{ shell: ResolvedSiteShell }> {
  const { preview } = await getConfiguredClient();
  const shell = await loadSiteShell(preview.previewToken);
  return { shell };
}

export async function getJournalListData(): Promise<{
  shell: ResolvedSiteShell;
  posts: PublishedItem<BlogPostContent>[];
}> {
  const { client, preview } = await getConfiguredClient();
  const shell = await loadSiteShell(preview.previewToken);
  if (!client) {
    return { shell, posts: DEMO_JOURNAL_POSTS };
  }

  const page = await safeRead(() => client.listBlogPosts({ limit: 48 }), {
    items: [],
    nextCursor: null,
  });

  return { shell, posts: page.items };
}

export async function getJournalPostData(slug: string): Promise<{
  shell: ResolvedSiteShell;
  post: PublishedItem<BlogPostContent> | null;
}> {
  const { client, preview } = await getConfiguredClient();
  const shell = await loadSiteShell(preview.previewToken);
  if (!client) {
    const post = DEMO_JOURNAL_POSTS.find((p) => p.slug === slug) ?? null;
    return { shell, post };
  }

  try {
    const post = await client.getBlogPostBySlug(slug);
    return { shell, post };
  } catch {
    return { shell, post: null };
  }
}

export async function getSitemapEntriesData(): Promise<{
  projects: PublishedItem<ProjectContent>[];
  posts: PublishedItem<BlogPostContent>[];
}> {
  const { client } = await getConfiguredClient();
  if (!client) {
    return { projects: DEMO_PROJECTS, posts: DEMO_JOURNAL_POSTS };
  }

  const [projectsPage, postsPage] = await Promise.all([
    safeRead(() => client.listProjects({ limit: 100 }), { items: [], nextCursor: null }),
    safeRead(() => client.listBlogPosts({ limit: 100 }), { items: [], nextCursor: null }),
  ]);

  return { projects: projectsPage.items, posts: postsPage.items };
}

export async function getCvData(): Promise<{
  shell: ResolvedSiteShell;
  projects: PublishedItem<ProjectContent>[];
  skills: PublishedItem<SkillContent>[];
  experience: PublishedItem<ExperienceContent>[];
  education: PublishedItem<EducationContent>[];
}> {
  const { client, preview } = await getConfiguredClient();
  const shell = await loadSiteShell(preview.previewToken);
  if (!client) {
    return {
      shell,
      projects: DEMO_PROJECTS,
      skills: DEMO_SKILLS,
      experience: DEMO_EXPERIENCE,
      education: DEMO_EDUCATION,
    };
  }

  const [projectsPage, skills, experience, education] = await Promise.all([
    safeRead(() => client.listProjects({ featured: true, limit: 12 }), { items: [], nextCursor: null }),
    safeRead(() => client.listSkills(), []),
    safeRead(() => client.listExperience(), []),
    safeRead(() => client.listEducation(), []),
  ]);

  return {
    shell,
    projects: projectsPage.items,
    skills,
    experience,
    education,
  };
}

