import { DEFAULT_DESIGN_TOKENS } from '@studio/design-tokens';
import type {
  DesignTokensContent,
  ImageRef,
  NavigationContent,
  ProfileContent,
  PublicSiteBundle,
  WebsiteSettingsContent,
} from '@studio/shared-types';
import {
  DEFAULT_NAVIGATION_DRAFT,
  DEFAULT_PROFILE_DRAFT,
  DEFAULT_WEBSITE_SETTINGS_DRAFT,
} from '@studio/validation';
import { CACHE_TAGS, createPublicApiClient } from '@/lib/contracts';

export const DEFAULT_STUDIO_PORTRAIT: ImageRef = {
  mediaId: 'creator-portrait',
  url: '/images/creator-portrait.jpg',
  thumbUrl: '/images/creator-portrait.jpg',
  width: 884,
  height: 884,
  alt: 'Arpann Singh — Creator Portrait',
  blurDataUrl: null,
};

export interface ResolvedSiteShell {
  profile: ProfileContent;
  settings: WebsiteSettingsContent;
  navigation: NavigationContent;
  designTokens: DesignTokensContent;
}

export function resolveSiteShell(bundle: PublicSiteBundle | null | undefined): ResolvedSiteShell {
  const rawProfile = bundle?.profile ?? DEFAULT_PROFILE_DRAFT;
  return {
    profile: {
      ...rawProfile,
      displayName: rawProfile.displayName.trim() || 'ARPANN SINGH',
      roleTitle: rawProfile.roleTitle.trim() || 'Art Director · Creative Technologist',
      shortBio:
        rawProfile.shortBio.trim() ||
        'Interdisciplinary graphic designer, creative technologist, and brand architect crafting spatial, editorial, and interactive systems.',
      introduction:
        rawProfile.introduction.trim() ||
        'Operating at the intersection of Swiss typography, real-time creative computing, and tactile brand identity.',
      location: rawProfile.location || 'Bhilai, Chhattisgarh',
      philosophy:
        rawProfile.philosophy ||
        'Design is the synthesis of mathematical rigor and visceral aesthetic expression.',
      portrait: rawProfile.portrait ?? DEFAULT_STUDIO_PORTRAIT,
    },
    settings: bundle?.settings ?? DEFAULT_WEBSITE_SETTINGS_DRAFT,
    navigation: bundle?.navigation ?? DEFAULT_NAVIGATION_DRAFT,
    designTokens: bundle?.designTokens ?? DEFAULT_DESIGN_TOKENS,
  };
}

/**
 * Loads the published site shell from the Cloud Functions API when `PORTFOLIO_API_BASE_URL`
 * is configured, degrading cleanly to built-in Studio defaults whenever the backend is
 * unconfigured or unreachable so the public website remains independently resilient.
 */
export async function loadSiteShell(previewToken?: string | null): Promise<ResolvedSiteShell> {
  const apiBaseUrl = process.env.PORTFOLIO_API_BASE_URL?.trim();
  if (!apiBaseUrl) {
    return resolveSiteShell(null);
  }

  try {
    const client = createPublicApiClient({
      baseUrl: apiBaseUrl,
      previewToken,
      decorateRequestInit: ({ cacheTags }) =>
        Boolean(previewToken) || process.env.NODE_ENV !== 'test'
          ? { cache: 'no-store' }
          : ({
              next: {
                tags: cacheTags ? [...cacheTags] : [CACHE_TAGS.siteBundle],
                revalidate: 3600,
              },
            } as RequestInit),
    });
    const bundle = await client.getSiteBundle();
    return resolveSiteShell(bundle);
  } catch {
    return resolveSiteShell(null);
  }
}
