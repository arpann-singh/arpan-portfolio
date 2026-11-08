import { describe, expect, it } from 'vitest';
import {
  CACHE_TAGS,
  PREVIEW_TOKEN_HEADER,
  PortfolioApiError,
  cacheTagsForCollectionPublish,
  createAdminApiClient,
  createPublicApiClient,
} from '../src/index.js';

describe('@studio/api-client', () => {
  it('injects Clerk bearer tokens and serialises query strings on admin requests', async () => {
    let capturedUrl = '';
    let capturedAuth: string | undefined;

    const fakeFetch: typeof fetch = async (input, init) => {
      capturedUrl = String(input);
      capturedAuth = (init?.headers as Record<string, string>)?.Authorization;
      return new Response(JSON.stringify({ ok: true, data: { items: [], nextCursor: null } }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    };

    const admin = createAdminApiClient({
      baseUrl: 'https://api.example.com/',
      fetchImpl: fakeFetch,
      getToken: async () => 'clerk_jwt_123',
    });

    const page = await admin.collection('graphic_design').list({ status: 'draft', limit: 12 });
    expect(page.items).toEqual([]);
    expect(capturedUrl).toBe('https://api.example.com/admin/graphic-design?status=draft&limit=12');
    expect(capturedAuth).toBe('Bearer clerk_jwt_123');
  });

  it('forwards preview tokens and Next.js cache-tag hooks on public reads', async () => {
    let seenTags: readonly string[] | undefined;
    let seenPreviewHeader: string | undefined;

    const fakeFetch: typeof fetch = async (_input, init) => {
      seenPreviewHeader = (init?.headers as Record<string, string>)?.[PREVIEW_TOKEN_HEADER];
      return new Response(
        JSON.stringify({
          ok: true,
          data: { profile: null, settings: null, navigation: null, designTokens: null },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    };

    const pub = createPublicApiClient({
      baseUrl: 'https://api.example.com',
      previewToken: 'signed_preview_tok',
      fetchImpl: fakeFetch,
      decorateRequestInit: ({ cacheTags }) => {
        seenTags = cacheTags;
        return {};
      },
    });

    await pub.getSiteBundle();
    expect(seenPreviewHeader).toBe('signed_preview_tok');
    expect(seenTags).toEqual([CACHE_TAGS.siteBundle]);
    expect(cacheTagsForCollectionPublish('projects', 'editorial-system')).toEqual([
      'collection:projects',
      'item:projects:editorial-system',
      'site:bundle',
    ]);
  });

  it('throws structured PortfolioApiError on server error envelopes', async () => {
    const fakeFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          ok: false,
          error: {
            code: 'forbidden',
            message: 'Account is not in the administrator allowlist',
            requestId: 'req_42',
            details: null,
          },
        }),
        { status: 403, headers: { 'content-type': 'application/json' } },
      );

    const admin = createAdminApiClient({
      baseUrl: 'https://api.example.com',
      fetchImpl: fakeFetch,
    });

    await expect(admin.getSession()).rejects.toMatchObject({
      name: 'PortfolioApiError',
      status: 403,
      code: 'forbidden',
      requestId: 'req_42',
    } satisfies Partial<PortfolioApiError>);
  });
});
