import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PortfolioApiError, createAdminApiClient, createPublicApiClient } from '@studio/api-client';
import {
  DEFAULT_DESIGN_TOKENS,
  THEME_PRESETS,
  serializeDesignTokensStylesheet,
} from '@studio/design-tokens';
import type { ApiResponse, ImageRef } from '@studio/shared-types';
import {
  checkContentPublishReadiness,
  checkSingletonPublishReadiness,
  createDefaultBlock,
  moveItemInArray,
  slugifyTitle,
} from '../../admin/services/cms-helpers.js';
import { Errors } from '../../../backend/functions/src/errors.js';
import { createPortfolioHttpHandler } from '../../../backend/functions/src/http/router.js';
import { ImgbbMediaStorageAdapter } from '../../../backend/functions/src/media/imgbb-adapter.js';
import {
  provisionAdminRecord,
  seedStudioWorkspace,
} from '../../../backend/functions/src/operations/admin-provisioning.js';
import { InMemoryRepositoryAdapter } from '../../../backend/functions/src/persistence/memory-adapter.js';
import type {
  ClerkTokenVerifierPort,
  VerifiedClerkIdentity,
} from '../../../backend/functions/src/ports.js';
import { RepositoryAdminAuthorizer } from '../../../backend/functions/src/security/clerk-auth.js';
import { hashClientIp } from '../../../backend/functions/src/security/crypto.js';
import { PortfolioService } from '../../../backend/functions/src/services/portfolio-service.js';
import { HttpWebsiteCacheRevalidator } from '../../../backend/functions/src/webhooks/revalidator.js';

const nextRuntimeMocks = vi.hoisted(() => {
  interface CachedFetchEntry {
    status: number;
    headers: [string, string][];
    body: string;
    tags: string[];
  }

  const cacheStore = new Map<string, CachedFetchEntry>();
  const revalidatedTags: string[] = [];
  const cookieJar = new Map<string, { value: string; options?: Record<string, unknown> }>();
  let draftModeActive = false;

  return {
    cacheStore,
    revalidatedTags,
    cookieJar,
    isDraftModeActive: () => draftModeActive,
    setDraftModeActive: (value: boolean) => {
      draftModeActive = value;
    },
    evictTag: (tag: string) => {
      revalidatedTags.push(tag);
      for (const [key, entry] of cacheStore.entries()) {
        if (entry.tags.includes(tag)) {
          cacheStore.delete(key);
        }
      }
    },
    reset: () => {
      cacheStore.clear();
      revalidatedTags.length = 0;
      cookieJar.clear();
      draftModeActive = false;
    },
  };
});

vi.mock('next/cache', () => ({
  revalidateTag: (tag: string) => {
    nextRuntimeMocks.evictTag(tag);
  },
}));

vi.mock('next/headers', () => ({
  draftMode: async () => ({
    get isEnabled() {
      return nextRuntimeMocks.isDraftModeActive();
    },
    enable: () => {
      nextRuntimeMocks.setDraftModeActive(true);
    },
    disable: () => {
      nextRuntimeMocks.setDraftModeActive(false);
    },
  }),
  cookies: async () => ({
    get: (name: string) => {
      const hit = nextRuntimeMocks.cookieJar.get(name);
      return hit ? { name, value: hit.value } : undefined;
    },
    set: (name: string, value: string, options?: Record<string, unknown>) => {
      nextRuntimeMocks.cookieJar.set(name, { value, ...(options ? { options } : {}) });
    },
    delete: (name: string) => {
      nextRuntimeMocks.cookieJar.delete(name);
    },
  }),
}));

import { POST as postContact } from '../app/api/contact/route.js';
import { GET as getPreviewExit } from '../app/api/preview/exit/route.js';
import { GET as getPreview } from '../app/api/preview/route.js';
import { POST as postRevalidate } from '../app/api/revalidate/route.js';
import {
  getGraphicDesignData,
  getHomepageData,
  getProjectDetailData,
  getSelectedWorksData,
  getSitemapEntriesData,
} from '../lib/portfolio-data.js';
import { loadSiteShell } from '../lib/site-defaults.js';
import { PREVIEW_COOKIE_NAME } from '../lib/webhooks.js';

const TEST_WEBSITE_URL = 'https://studio.example.com';
const TEST_API_BASE_URL = 'https://api.studio.local';
const TEST_PREVIEW_SECRET = 'e2e_preview_secret_key_for_studio_ecosystem_2026';
const TEST_REVALIDATION_SECRET = 'e2e_revalidation_secret_key_for_ecosystem_2026';
const TEST_CONTACT_IP_SALT = 'e2e_contact_ip_salt_for_studio_ecosystem_2026';

/** Valid 1x1 transparent PNG (67 bytes) passing binary magic-byte inspection. */
const TINY_PNG_BYTES = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

class FakeClerkVerifier implements ClerkTokenVerifierPort {
  private readonly tokens = new Map<string, VerifiedClerkIdentity>();

  public register(token: string, clerkUserId: string): void {
    this.tokens.set(token, {
      userId: clerkUserId,
      email: `${clerkUserId}@test.local`,
      provider: 'clerk',
      clerkUserId,
      sessionId: `sess_${clerkUserId}`,
      authorizedParty: TEST_WEBSITE_URL,
    });
  }

  public async verifyBearerToken(token: string): Promise<VerifiedClerkIdentity> {
    const identity = this.tokens.get(token);
    if (!identity) {
      throw Errors.unauthenticated('Invalid or expired Clerk session token.');
    }
    return identity;
  }
}

interface NextRequestInit extends RequestInit {
  next?: {
    tags?: string[];
    revalidate?: number;
  };
}

function createEcosystemHarness() {
  let clockMs = Date.now();
  const now = () => {
    clockMs += 50;
    return new Date(clockMs);
  };

  const repo = new InMemoryRepositoryAdapter();
  const tokenVerifier = new FakeClerkVerifier();
  tokenVerifier.register('tok_owner', 'user_owner_01');
  tokenVerifier.register('tok_editor', 'user_editor_01');
  tokenVerifier.register('tok_stranger', 'user_unlisted_99');

  let imgbbCounter = 0;
  const mediaStorage = new ImgbbMediaStorageAdapter({
    apiKey: 'imgbb_e2e_test_secret_key_999',
    endpointUrl: 'https://imgbb.mock.local/1/upload',
    fetchImpl: async () => {
      imgbbCounter += 1;
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            id: `imgbb_asset_${imgbbCounter}`,
            url: `https://i.ibb.co/e2e${imgbbCounter}/artwork-${imgbbCounter}.png`,
            display_url: `https://i.ibb.co/e2e${imgbbCounter}/display-${imgbbCounter}.png`,
            thumb: { url: `https://i.ibb.co/e2e${imgbbCounter}/thumb-${imgbbCounter}.png` },
            medium: { url: `https://i.ibb.co/e2e${imgbbCounter}/medium-${imgbbCounter}.png` },
            delete_url: `https://ibb.co/delete/secret_${imgbbCounter}`,
            width: 1600,
            height: 1200,
            size: TINY_PNG_BYTES.byteLength,
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    },
  });

  // Wire Cloud Functions' HttpWebsiteCacheRevalidator directly into Next.js `POST /api/revalidate`!
  const revalidator = new HttpWebsiteCacheRevalidator({
    websiteUrl: TEST_WEBSITE_URL,
    revalidationSecret: TEST_REVALIDATION_SECRET,
    fetchImpl: async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      const req = new Request(url, init);
      return postRevalidate(req);
    },
  });

  const service = new PortfolioService({
    repo,
    mediaStorage,
    revalidator,
    config: {
      previewSecret: TEST_PREVIEW_SECRET,
      contactIpSalt: TEST_CONTACT_IP_SALT,
      websiteUrl: TEST_WEBSITE_URL,
      now,
    },
  });

  const apiHandler = createPortfolioHttpHandler({
    service,
    tokenVerifier,
    adminAuthorizer: new RepositoryAdminAuthorizer(repo),
    allowedOrigins: [TEST_WEBSITE_URL],
  });

  let backendFetchHits = 0;

  // Unified fetch router simulating Next.js Data Cache + Cloud Functions HTTP gateway + Website Route Handlers
  const ecosystemFetch: typeof fetch = async (input, rawInit) => {
    const init = rawInit as NextRequestInit | undefined;
    const req =
      input instanceof Request
        ? new Request(input, init)
        : new Request(typeof input === 'string' ? input : input.toString(), init);
    const url = new URL(req.url);

    if (url.origin === TEST_API_BASE_URL) {
      const method = req.method.toUpperCase();
      const isNoStore = init?.cache === 'no-store';
      const tags = init?.next?.tags ?? [];
      const previewHeader = req.headers.get('x-studio-preview-token') ?? '';
      const cacheKey = `${method}:${url.pathname}${url.search}:preview=${previewHeader}`;

      if (method === 'GET' && !isNoStore && tags.length > 0) {
        const cached = nextRuntimeMocks.cacheStore.get(cacheKey);
        if (cached) {
          return new Response(cached.body, {
            status: cached.status,
            headers: cached.headers,
          });
        }
      }

      backendFetchHits += 1;
      const liveResponse = await apiHandler(req);

      if (method === 'GET' && liveResponse.ok && !isNoStore && tags.length > 0) {
        const bodyText = await liveResponse.text();
        const headerEntries = Array.from(liveResponse.headers.entries());
        nextRuntimeMocks.cacheStore.set(cacheKey, {
          status: liveResponse.status,
          headers: headerEntries,
          body: bodyText,
          tags: [...tags],
        });
        return new Response(bodyText, {
          status: liveResponse.status,
          headers: headerEntries,
        });
      }

      return liveResponse;
    }

    if (url.origin === TEST_WEBSITE_URL) {
      if (url.pathname === '/api/revalidate' && req.method === 'POST') {
        return postRevalidate(req);
      }
      if (url.pathname === '/api/preview' && req.method === 'GET') {
        return getPreview(req);
      }
      if (url.pathname === '/api/preview/exit' && req.method === 'GET') {
        return getPreviewExit(req);
      }
      if (url.pathname === '/api/contact' && req.method === 'POST') {
        return postContact(req);
      }
    }

    throw new Error(`Unexpected outbound fetch in E2E harness: ${req.method} ${req.url}`);
  };

  function adminClient(token: string | null) {
    return createAdminApiClient({
      baseUrl: TEST_API_BASE_URL,
      getToken: async () => token,
      fetchImpl: ecosystemFetch,
    });
  }

  function publicClient(previewToken?: string | null) {
    return createPublicApiClient({
      baseUrl: TEST_API_BASE_URL,
      previewToken,
      fetchImpl: ecosystemFetch,
    });
  }

  async function uploadPngViaCms(
    client: ReturnType<typeof createAdminApiClient>,
    options: {
      filename: string;
      alt: string;
      category?: 'project' | 'graphic-design' | 'photography' | 'general';
      replaceMediaId?: string | null;
    },
  ) {
    const formData = new FormData();
    formData.append('file', new Blob([TINY_PNG_BYTES], { type: 'image/png' }), options.filename);
    formData.append(
      'meta',
      JSON.stringify({
        alt: options.alt,
        caption: null,
        category: options.category ?? 'project',
        tags: ['e2e'],
        replaceMediaId: options.replaceMediaId ?? null,
      }),
    );
    return client.media.upload(formData);
  }

  return {
    repo,
    now,
    ecosystemFetch,
    adminClient,
    publicClient,
    uploadPngViaCms,
    getBackendFetchHits: () => backendFetchHits,
  };
}

describe('Phase 6 — End-to-End Portfolio & Admin CMS Ecosystem Integration', () => {
  const originalFetch = globalThis.fetch;
  const savedEnv = {
    PORTFOLIO_API_BASE_URL: process.env.PORTFOLIO_API_BASE_URL,
    PREVIEW_SECRET: process.env.PREVIEW_SECRET,
    REVALIDATION_SECRET: process.env.REVALIDATION_SECRET,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  };

  beforeEach(() => {
    nextRuntimeMocks.reset();
    process.env.PORTFOLIO_API_BASE_URL = TEST_API_BASE_URL;
    process.env.PREVIEW_SECRET = TEST_PREVIEW_SECRET;
    process.env.REVALIDATION_SECRET = TEST_REVALIDATION_SECRET;
    process.env.NEXT_PUBLIC_SITE_URL = TEST_WEBSITE_URL;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    nextRuntimeMocks.reset();
    for (const [key, val] of Object.entries(savedEnv)) {
      if (val === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = val;
      }
    }
  });

  it('connects seeded studio state, Clerk RBAC, Android CMS draft -> preview -> publish -> HMAC cache eviction -> live Next.js reads', async () => {
    const harness = createEcosystemHarness();
    globalThis.fetch = harness.ecosystemFetch;

    await provisionAdminRecord(
      harness.repo,
      {
        clerkUserId: 'user_owner_01',
        email: 'owner@studio.example.com',
        displayName: 'Studio Owner',
        role: 'owner',
        active: true,
      },
      harness.now(),
    );
    await provisionAdminRecord(
      harness.repo,
      {
        clerkUserId: 'user_editor_01',
        email: 'editor@studio.example.com',
        displayName: 'Studio Editor',
        role: 'editor',
        active: true,
      },
      harness.now(),
    );
    const seedResult = await seedStudioWorkspace(harness.repo, 'user_owner_01', harness.now());
    expect(seedResult.seededCategories).toHaveLength(8);

    const ownerCms = harness.adminClient('tok_owner');
    const editorCms = harness.adminClient('tok_editor');
    const strangerCms = harness.adminClient('tok_stranger');

    // 1. RBAC verification across Admin CMS -> Cloud Functions
    await expect(strangerCms.getSession()).rejects.toMatchObject({
      status: 403,
      code: 'forbidden',
    });

    const editorSession = await editorCms.getSession();
    expect(editorSession.admin.role).toBe('editor');

    const tokensSingleton = await editorCms.singleton('design_tokens').get();
    await expect(
      editorCms.singleton('design_tokens').updateDraft({
        draft: tokensSingleton.draft,
        expectedUpdatedAt: tokensSingleton.updatedAt,
      }),
    ).rejects.toMatchObject({
      status: 403,
      code: 'forbidden',
    });

    // 2. Prime Next.js Server Component Data Cache before any project exists
    const initialWorks = await getSelectedWorksData();
    expect(initialWorks.projects).toHaveLength(0);
    expect(initialWorks.categories).toHaveLength(8);

    const hitsAfterPrime = harness.getBackendFetchHits();
    const cachedWorks = await getSelectedWorksData();
    expect(cachedWorks.projects).toHaveLength(0);
    // Proves Next.js tag cache served `getSelectedWorksData()` without hitting Cloud Functions again
    expect(harness.getBackendFetchHits()).toBe(hitsAfterPrime);

    // 3. Create project draft & upload cover media from Android CMS (`editor` role)
    const uploadedCover = await harness.uploadPngViaCms(editorCms, {
      filename: 'kinetic-atlas-cover.png',
      alt: 'Kinetic typography grid specimen in warm ivory on obsidian background',
      category: 'project',
    });
    const coverRef: ImageRef = {
      mediaId: uploadedCover.id,
      url: uploadedCover.url,
      thumbUrl: uploadedCover.thumbUrl,
      width: uploadedCover.width,
      height: uploadedCover.height,
      alt: uploadedCover.alt,
      blurDataUrl: null,
    };

    const projectTitle = 'Kinetic Typography Atlas';
    const projectSlug = slugifyTitle(projectTitle);
    expect(projectSlug).toBe('kinetic-typography-atlas');

    const headingBlock = createDefaultBlock('heading');
    if (headingBlock.type === 'heading') {
      headingBlock.text = 'Motion Grammar & Modular Grid';
      headingBlock.eyebrow = '01 / Architecture';
    }
    const paragraphBlock = createDefaultBlock('paragraph');
    if (paragraphBlock.type === 'paragraph') {
      paragraphBlock.text =
        'Variable display type scales choreographed to scroll velocity and pointer proximity.';
      paragraphBlock.variant = 'lead';
    }

    const createdProject = await editorCms.collection('projects').create({
      draft: {
        slug: projectSlug,
        title: projectTitle,
        subtitle: 'Interactive editorial type specimen & spatial layout system',
        summary:
          'An exploration of Swiss modular grids paired with kinetic variable typography and tactile WebGL depth.',
        categoryId: 'cat-creative-development',
        tags: ['typography', 'webgl', 'editorial'],
        coverImage: coverRef,
        hoverImage: null,
        gallery: [coverRef],
        year: 2026,
        duration: '8 weeks',
        role: 'Design & Creative Development',
        tools: ['Next.js', 'TypeScript', 'GSAP', 'Three.js'],
        client: null,
        links: [
          {
            id: 'lnk-specimen',
            label: 'Live Specimen',
            url: 'https://studio.example.com/specimen',
          },
        ],
        featured: true,
        layout: 'editorial',
        accent: 'purple',
        sections: [
          {
            id: 'sec-problem',
            kind: 'problem',
            title: 'Design Inquiry',
            blocks: [headingBlock, paragraphBlock],
          },
        ],
        nextProjectId: null,
        seo: { title: null, description: null, ogImage: null, noIndex: false },
      },
    });

    // Verify client-side publish readiness check matches backend schema
    const readiness = checkContentPublishReadiness('projects', createdProject.draft);
    expect(readiness).toEqual({ ready: true, issues: [] });

    // Unpublished draft MUST NOT appear on public website
    const publicBeforePublish = await getProjectDetailData(projectSlug);
    expect(publicBeforePublish.detail).toBeNull();

    // 4. Mint signed mobile preview link & activate Next.js Draft Mode via `GET /api/preview`
    const previewLink = await editorCms.createPreviewLink({
      path: `/work/${projectSlug}`,
    });
    expect(previewLink.url).toContain(`${TEST_WEBSITE_URL}/api/preview?token=`);

    const previewResponse = await getPreview(new Request(previewLink.url));
    expect(previewResponse.status).toBe(307);
    expect(previewResponse.headers.get('location')).toBe(`${TEST_WEBSITE_URL}/work/${projectSlug}`);
    expect(nextRuntimeMocks.isDraftModeActive()).toBe(true);
    expect(nextRuntimeMocks.cookieJar.get(PREVIEW_COOKIE_NAME)?.value).toBeTruthy();

    // Server Component loader now reads unpublished draft seamlessly in Draft Mode
    const draftPreviewDetail = await getProjectDetailData(projectSlug);
    expect(draftPreviewDetail.detail?.project.title).toBe('Kinetic Typography Atlas');
    expect(draftPreviewDetail.detail?.project.sections).toHaveLength(1);
    expect(draftPreviewDetail.detail?.category?.slug).toBe('creative-development');

    // Exit Draft Mode via `GET /api/preview/exit` -> public isolation restored immediately
    const exitResponse = await getPreviewExit(new Request(`${TEST_WEBSITE_URL}/api/preview/exit`));
    expect(exitResponse.status).toBe(307);
    expect(nextRuntimeMocks.isDraftModeActive()).toBe(false);
    expect((await getProjectDetailData(projectSlug)).detail).toBeNull();

    // 5. Publish project -> Cloud Functions signs HMAC webhook -> `POST /api/revalidate` evicts Next.js cache!
    const publishResult = await editorCms.collection('projects').publish(createdProject.id, {
      expectedUpdatedAt: createdProject.updatedAt,
      note: 'Initial public launch of Kinetic Typography Atlas',
    });
    expect(publishResult.revalidated).toBe(true);
    expect(publishResult.revision).toBe(1);
    expect(nextRuntimeMocks.revalidatedTags).toEqual(
      expect.arrayContaining([
        'collection:projects',
        `item:projects:${projectSlug}`,
        'site:bundle',
      ]),
    );

    // Cached `getSelectedWorksData()` was evicted by `collection:projects` tag — fresh read now includes published project!
    const liveWorks = await getSelectedWorksData();
    expect(liveWorks.projects).toHaveLength(1);
    expect(liveWorks.projects[0]?.slug).toBe(projectSlug);

    const liveDetail = await getProjectDetailData(projectSlug);
    expect(liveDetail.detail?.project.title).toBe('Kinetic Typography Atlas');

    const homepage = await getHomepageData();
    expect(homepage.featuredProjects.map((p) => p.slug)).toContain(projectSlug);

    const sitemap = await getSitemapEntriesData();
    expect(sitemap.projects.map((p) => p.slug)).toContain(projectSlug);

    // 6. Edit draft after publishing -> public website stays pinned to Revision 1 while Draft Mode shows V2
    const updatedDraftDoc = await editorCms.collection('projects').updateDraft(createdProject.id, {
      draft: {
        ...publishResult.document.draft,
        title: 'Kinetic Typography Atlas — Work in Progress V2',
      },
      expectedUpdatedAt: publishResult.document.updatedAt,
    });
    expect(updatedDraftDoc.hasUnpublishedChanges).toBe(true);

    expect((await getProjectDetailData(projectSlug)).detail?.project.title).toBe(
      'Kinetic Typography Atlas',
    );

    const v2Preview = await editorCms.createPreviewLink({ path: `/work/${projectSlug}` });
    await getPreview(new Request(v2Preview.url));
    expect((await getProjectDetailData(projectSlug)).detail?.project.title).toBe(
      'Kinetic Typography Atlas — Work in Progress V2',
    );
    await getPreviewExit(new Request(`${TEST_WEBSITE_URL}/api/preview/exit`));

    // 7. Archive project -> HMAC revalidation evicts public cache -> removed from public website
    await ownerCms.collection('projects').archive(createdProject.id);
    expect((await getSelectedWorksData()).projects).toHaveLength(0);
    expect((await getProjectDetailData(projectSlug)).detail).toBeNull();
  });

  it('enforces media reference protection (`409 conflict`) and propagates `replaceMediaId` across CMS and live website', async () => {
    const harness = createEcosystemHarness();
    globalThis.fetch = harness.ecosystemFetch;

    await provisionAdminRecord(
      harness.repo,
      {
        clerkUserId: 'user_owner_01',
        email: 'owner@studio.example.com',
        displayName: 'Studio Owner',
        role: 'owner',
        active: true,
      },
      harness.now(),
    );

    const ownerCms = harness.adminClient('tok_owner');

    const assetV1 = await harness.uploadPngViaCms(ownerCms, {
      filename: 'poster-v1.png',
      alt: 'Default V1 alt text',
      category: 'graphic-design',
    });

    const customAlt = 'Exhibition poster for Monolith Type Foundry in custom duotone';
    const createdPoster = await ownerCms.collection('graphic_design').create({
      draft: {
        slug: 'monolith-type-poster',
        title: 'Monolith Type Foundry Poster',
        kind: 'poster',
        image: {
          mediaId: assetV1.id,
          url: assetV1.url,
          thumbUrl: assetV1.thumbUrl,
          width: assetV1.width,
          height: assetV1.height,
          alt: customAlt,
          blurDataUrl: null,
        },
        additionalImages: [],
        year: 2026,
        client: null,
        description: 'Screen-printed typographic poster composition.',
        tools: ['Illustrator', 'InDesign'],
        featured: true,
        projectId: null,
      },
    });

    const pubPoster = await ownerCms.collection('graphic_design').publish(createdPoster.id, {
      expectedUpdatedAt: createdPoster.updatedAt,
      note: 'Publish poster v1',
    });
    expect(pubPoster.revalidated).toBe(true);

    // Prime public graphic design cache
    const galleryV1 = await getGraphicDesignData();
    expect(galleryV1.artworks).toHaveLength(1);
    expect(galleryV1.artworks[0]?.image?.url).toBe(assetV1.url);

    // Referenced media asset cannot be deleted (`409 conflict`)
    const mediaListBefore = await ownerCms.media.list();
    const trackedV1 = mediaListBefore.items.find((m) => m.id === assetV1.id);
    expect(trackedV1?.usage).toEqual([
      { collection: 'graphic_design', documentId: createdPoster.id },
    ]);

    await expect(ownerCms.media.remove(assetV1.id)).rejects.toMatchObject({
      status: 409,
      code: 'conflict',
    });

    // Upload replacement V2 with `replaceMediaId: assetV1.id`
    const assetV2 = await harness.uploadPngViaCms(ownerCms, {
      filename: 'poster-v2-retouched.png',
      alt: 'Retouched V2 default alt',
      category: 'graphic-design',
      replaceMediaId: assetV1.id,
    });

    // Draft automatically received `assetV2` while preserving custom alt text
    const refreshedPoster = await ownerCms.collection('graphic_design').get(createdPoster.id);
    expect(refreshedPoster.hasUnpublishedChanges).toBe(true);
    expect(refreshedPoster.draft.image?.mediaId).toBe(assetV2.id);
    expect(refreshedPoster.draft.image?.url).toBe(assetV2.url);
    expect(refreshedPoster.draft.image?.alt).toBe(customAlt);

    // Publish updated poster -> HMAC revalidation updates live gallery & frees `assetV1` for deletion
    const pubPosterV2 = await ownerCms.collection('graphic_design').publish(createdPoster.id, {
      expectedUpdatedAt: refreshedPoster.updatedAt,
      note: 'Publish retouched poster v2',
    });
    expect(pubPosterV2.revalidated).toBe(true);

    const galleryV2 = await getGraphicDesignData();
    expect(galleryV2.artworks[0]?.image?.url).toBe(assetV2.url);
    expect(galleryV2.artworks[0]?.image?.alt).toBe(customAlt);

    const deleteOldResult = await ownerCms.media.remove(assetV1.id);
    expect(deleteOldResult.deleted).toBe(true);
  });

  it('propagates owner design token, homepage section ordering, and navigation updates into live website CSS & layout shell', async () => {
    const harness = createEcosystemHarness();
    globalThis.fetch = harness.ecosystemFetch;

    await provisionAdminRecord(
      harness.repo,
      {
        clerkUserId: 'user_owner_01',
        email: 'owner@studio.example.com',
        displayName: 'Studio Owner',
        role: 'owner',
        active: true,
      },
      harness.now(),
    );
    await seedStudioWorkspace(harness.repo, 'user_owner_01', harness.now());

    const ownerCms = harness.adminClient('tok_owner');

    // Prime `site:bundle` cache on website
    const initialShell = await loadSiteShell();
    expect(initialShell.designTokens.colors.dark.accent).toBe(
      DEFAULT_DESIGN_TOKENS.colors.dark.accent,
    );

    // 1. Low-contrast token candidate is caught by BOTH device readiness helper AND backend publish gate
    const currentTokens = await ownerCms.singleton('design_tokens').get();
    const lowContrastDraft = {
      ...currentTokens.draft,
      colors: {
        ...currentTokens.draft.colors,
        dark: {
          ...currentTokens.draft.colors.dark,
          background: '#111113',
          textPrimary: '#222225',
        },
      },
    };
    expect(checkSingletonPublishReadiness('design_tokens', lowContrastDraft).ready).toBe(false);

    const savedLowContrast = await ownerCms.singleton('design_tokens').updateDraft({
      draft: lowContrastDraft,
      expectedUpdatedAt: currentTokens.updatedAt,
    });
    await expect(
      ownerCms.singleton('design_tokens').publish({
        expectedUpdatedAt: savedLowContrast.updatedAt,
        note: 'Should fail contrast gate',
      }),
    ).rejects.toMatchObject({
      status: 400,
      code: 'validation_failed',
    });

    // 2. Apply curated preset + valid custom purple accents and publish
    const paperPreset = THEME_PRESETS.paper;
    const validCustomTokens = {
      ...DEFAULT_DESIGN_TOKENS,
      basePreset: 'paper' as const,
      colors: {
        dark: {
          ...paperPreset.colors.dark,
          accent: '#B39BFF',
        },
        light: {
          ...paperPreset.colors.light,
          accent: '#6B43C6',
        },
      },
    };
    expect(checkSingletonPublishReadiness('design_tokens', validCustomTokens).ready).toBe(true);

    const savedValidTokens = await ownerCms.singleton('design_tokens').updateDraft({
      draft: validCustomTokens,
      expectedUpdatedAt: savedLowContrast.updatedAt,
    });
    const publishedTokens = await ownerCms.singleton('design_tokens').publish({
      expectedUpdatedAt: savedValidTokens.updatedAt,
      note: 'Switch palette to custom violet',
    });
    expect(publishedTokens.revalidated).toBe(true);
    expect(nextRuntimeMocks.revalidatedTags).toContain('site:bundle');

    // Website `loadSiteShell()` + `serializeDesignTokensStylesheet()` immediately emit new `--studio-*` variables
    const updatedShell = await loadSiteShell();
    expect(updatedShell.designTokens.colors.dark.accent).toBe('#B39BFF');
    expect(updatedShell.designTokens.colors.light.accent).toBe('#6B43C6');

    const stylesheet = serializeDesignTokensStylesheet(updatedShell.designTokens);
    expect(stylesheet).toContain('--studio-color-bg:#141312');
    expect(stylesheet).toContain('--studio-color-accent:#B39BFF');
    expect(stylesheet).toContain('--studio-color-bg:#EFECE4');
    expect(stylesheet).toContain('--studio-color-accent:#6B43C6');

    // 3. Reorder homepage sections, adjust motion settings & reorder navigation items
    const currentSettings = await ownerCms.singleton('website_settings').get();
    const reorderedSections = moveItemInArray(currentSettings.draft.homeSections, 3, 1);
    const savedSettings = await ownerCms.singleton('website_settings').updateDraft({
      draft: {
        ...currentSettings.draft,
        homeSections: reorderedSections,
        animation: {
          ...currentSettings.draft.animation,
          intensity: 'subtle',
          threeDHero: false,
        },
      },
      expectedUpdatedAt: currentSettings.updatedAt,
    });
    const publishedSettings = await ownerCms.singleton('website_settings').publish({
      expectedUpdatedAt: savedSettings.updatedAt,
      note: 'Promote graphic design section & disable hero 3D',
    });
    expect(publishedSettings.revalidated).toBe(true);

    const currentNav = await ownerCms.singleton('navigation').get();
    const reorderedNavItems = moveItemInArray(currentNav.draft.items, 1, 0);
    const savedNav = await ownerCms.singleton('navigation').updateDraft({
      draft: {
        ...currentNav.draft,
        items: reorderedNavItems,
      },
      expectedUpdatedAt: currentNav.updatedAt,
    });
    await ownerCms.singleton('navigation').publish({
      expectedUpdatedAt: savedNav.updatedAt,
      note: 'Reorder primary navigation',
    });

    const homepageAfter = await getHomepageData();
    expect(homepageAfter.shell.settings.animation.intensity).toBe('subtle');
    expect(homepageAfter.shell.settings.animation.threeDHero).toBe(false);
    expect(homepageAfter.shell.settings.homeSections[1]?.id).toBe(reorderedSections[1]?.id);
    expect(homepageAfter.shell.navigation.items[0]?.id).toBe(reorderedNavItems[0]?.id);
  });

  it('forwards real visitor IP from website `/api/contact` to Cloud Functions and surfaces inquiries in Android CMS Inbox', async () => {
    const harness = createEcosystemHarness();
    globalThis.fetch = harness.ecosystemFetch;

    await provisionAdminRecord(
      harness.repo,
      {
        clerkUserId: 'user_editor_01',
        email: 'editor@studio.example.com',
        displayName: 'Studio Editor',
        role: 'editor',
        active: true,
      },
      harness.now(),
    );

    const editorCms = harness.adminClient('tok_editor');

    // 1. Instant bot submission (< 1.5s) is blocked right at the website edge
    const tooFastRes = await postContact(
      new Request(`${TEST_WEBSITE_URL}/api/contact`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '198.51.100.21',
        },
        body: JSON.stringify({
          name: 'Fast Bot',
          email: 'bot@example.com',
          subject: null,
          message: 'Automated message submitted instantaneously.',
          inquiryType: 'web',
          website: '',
          formStartedAt: Date.now() - 100,
        }),
      }),
    );
    expect(tooFastRes.status).toBe(400);

    // 2. Genuine visitor inquiry via website `POST /api/contact`
    const visitorIp = '198.51.100.77';
    const visitorUa = 'Mozilla/5.0 (Linux; Android 15) Chrome/136.0';
    const validStartedAt = Math.min(Date.now() - 8_000, harness.now().getTime() - 8_000);

    const contactRes = await postContact(
      new Request(`${TEST_WEBSITE_URL}/api/contact`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': `${visitorIp}, 10.0.0.1`,
          'user-agent': visitorUa,
        },
        body: JSON.stringify({
          name: 'Elena Rostova',
          email: 'elena@atelier.example.com',
          subject: 'Interactive Exhibition Identity',
          message:
            'We are curating an architectural exhibition in autumn and would love to discuss commissioning the digital experience.',
          inquiryType: 'creative-development',
          website: '',
          formStartedAt: validStartedAt,
        }),
      }),
    );

    expect(contactRes.status).toBe(200);
    const contactBody = (await contactRes.json()) as ApiResponse<{ received: true }>;
    expect(contactBody).toEqual({ ok: true, data: { received: true } });

    // Verify Cloud Functions hashed the forwarded visitor IP (`198.51.100.77`), NOT `127.0.0.1`
    const rawStoredRecords = await harness.repo.listContactRecords();
    expect(rawStoredRecords).toHaveLength(1);
    expect(rawStoredRecords[0]?.ipHash).toBe(hashClientIp(TEST_CONTACT_IP_SALT, visitorIp));
    expect(rawStoredRecords[0]?.userAgent).toBe(visitorUa);

    // 3. Android CMS Overview & Inbox triage workflow
    const dashboardBefore = await editorCms.getDashboard();
    expect(dashboardBefore.contactMessages).toEqual({ total: 1, unread: 1 });

    const inboxList = await editorCms.contactMessages.list();
    expect(inboxList.items).toHaveLength(1);
    const message = inboxList.items[0]!;
    expect(message.name).toBe('Elena Rostova');
    expect(message.inquiryType).toBe('creative-development');
    expect(message.status).toBe('new');
    // Server-only `ipHash` and `userAgent` are stripped before sending to mobile client
    expect('ipHash' in message).toBe(false);
    expect('userAgent' in message).toBe(false);

    const markedReplied = await editorCms.contactMessages.updateStatus(message.id, {
      status: 'replied',
    });
    expect(markedReplied.status).toBe('replied');

    const dashboardAfter = await editorCms.getDashboard();
    expect(dashboardAfter.contactMessages).toEqual({ total: 1, unread: 0 });
  });
});
