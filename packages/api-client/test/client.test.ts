import { createHash, createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  CACHE_TAGS,
  E2EE_HEADER_SIGNATURE,
  E2EE_HEADER_VERSION,
  PREVIEW_TOKEN_HEADER,
  PortfolioApiError,
  cacheTagsForCollectionPublish,
  createAdminApiClient,
  createPublicApiClient,
  decryptE2EEPayload,
  deriveChannelKey,
  encryptE2EEPayload,
  hmacSha256Hex,
  isE2EEEnvelope,
  sha256Hex,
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

  it('matches node:crypto SHA-256 and HMAC-SHA256 bit-for-bit and performs E2EE envelope encryption', async () => {
    const samples = [
      '',
      'https://arpan.page',
      'Arpan Singh — Full-Stack & Flutter Developer · सिस्टम सुरक्षा 🔒',
      'a'.repeat(500),
    ];

    for (const sample of samples) {
      expect(sha256Hex(sample)).toBe(createHash('sha256').update(sample, 'utf8').digest('hex'));
      expect(hmacSha256Hex('secret-key-2026', sample)).toBe(
        createHmac('sha256', 'secret-key-2026').update(sample, 'utf8').digest('hex'),
      );
    }

    const token = 'firebase_id_token_xyz';
    const channelKey = deriveChannelKey(token);
    const originalPayload = {
      draft: { title: 'Encrypted Case Study', slug: 'encrypted-study', featured: true },
      expectedUpdatedAt: '2026-11-10T10:00:00.000Z',
    };

    const envelope = encryptE2EEPayload(originalPayload, channelKey);
    expect(isE2EEEnvelope(envelope)).toBe(true);
    expect(JSON.stringify(envelope)).not.toContain('Encrypted Case Study');

    const decrypted = decryptE2EEPayload<typeof originalPayload>(envelope, channelKey);
    expect(decrypted).toEqual(originalPayload);

    // Reject tampered ciphertext
    expect(() =>
      decryptE2EEPayload({ ...envelope, tag: '0'.repeat(64) }, channelKey),
    ).toThrow(/authentication tag mismatch/);

    // Verify full E2EE transport round-trip
    let seenHeaders: Record<string, string> = {};
    let seenRawBody = '';

    const e2eeFetch: typeof fetch = async (_url, init) => {
      seenHeaders = (init?.headers ?? {}) as Record<string, string>;
      seenRawBody = String(init?.body ?? '');
      const incomingEnvelope = JSON.parse(seenRawBody);
      expect(isE2EEEnvelope(incomingEnvelope)).toBe(true);
      const unwrapped = decryptE2EEPayload<{ path: string }>(incomingEnvelope, channelKey);
      expect(unwrapped.path).toBe('/work');

      const encryptedResponse = encryptE2EEPayload(
        { url: 'https://arpan.page/work?preview=1', expiresAt: '2026-11-10T12:00:00.000Z' },
        channelKey,
      );
      return new Response(JSON.stringify({ ok: true, data: encryptedResponse }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    };

    const adminE2ee = createAdminApiClient({
      baseUrl: 'https://arpan.page/api',
      fetchImpl: e2eeFetch,
      getToken: async () => token,
      e2ee: true,
    });

    const link = await adminE2ee.createPreviewLink({ path: '/work' });
    expect(link.url).toBe('https://arpan.page/work?preview=1');
    expect(seenHeaders[E2EE_HEADER_VERSION]).toBe('v1-etm-sha256');
    expect(seenHeaders[E2EE_HEADER_SIGNATURE]).toMatch(/^[0-9a-f]{64}$/);
  });
});
