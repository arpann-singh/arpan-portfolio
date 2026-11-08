import { describe, expect, it } from 'vitest';
import {
  PortfolioApiError,
  REVALIDATION_SIGNATURE_HEADER,
  createAdminApiClient,
  createPublicApiClient,
} from '@studio/api-client';
import { DEFAULT_DESIGN_TOKENS } from '@studio/design-tokens';
import { createEmptyContentDraft } from '@studio/validation';
import type { ImageRef } from '@studio/shared-types';
import {
  Errors,
  HttpWebsiteCacheRevalidator,
  ImgbbMediaStorageAdapter,
  InMemoryRepositoryAdapter,
  PortfolioService,
  RepositoryAdminAuthorizer,
  createFirebaseHttpsBridge,
  createPortfolioHttpHandler,
  provisionAdminRecord,
  seedStudioWorkspace,
  verifyHmacSha256Signature,
  type ClerkTokenVerifierPort,
  type VerifiedClerkIdentity,
} from '../src/index.js';

const TEST_PREVIEW_SECRET = 'preview_secret_for_automated_tests_1234567890';
const TEST_REVALIDATION_SECRET = 'revalidation_secret_for_automated_tests_12345';
const TEST_IP_SALT = 'contact_ip_salt_for_automated_tests_123456789';
const TEST_WEBSITE_URL = 'https://studio.example.com';
const API_BASE_URL = 'https://api.studio.local';

/** Minimal valid 1x1 transparent PNG (67 bytes). */
const TINY_PNG_BYTES = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

class FakeClerkTokenVerifier implements ClerkTokenVerifierPort {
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

function createTestHarness() {
  let clockMs = Date.parse('2026-06-01T10:00:00.000Z');
  const now = () => {
    clockMs += 1000;
    return new Date(clockMs);
  };

  const repo = new InMemoryRepositoryAdapter();
  const tokenVerifier = new FakeClerkTokenVerifier();
  tokenVerifier.register('tok_owner', 'user_owner');
  tokenVerifier.register('tok_editor', 'user_editor');
  tokenVerifier.register('tok_inactive', 'user_inactive');
  tokenVerifier.register('tok_stranger', 'user_stranger');

  let imgbbCounter = 0;
  const imgbbCalls: { name: string | null }[] = [];
  const mediaStorage = new ImgbbMediaStorageAdapter({
    apiKey: 'imgbb_test_secret_key_123456',
    endpointUrl: 'https://imgbb.mock.local/1/upload',
    fetchImpl: async (_input, init) => {
      imgbbCounter += 1;
      const body = init?.body as FormData;
      imgbbCalls.push({ name: (body.get('name') as string | null) ?? null });
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            id: `imgbb_${imgbbCounter}`,
            url: `https://i.ibb.co/mock${imgbbCounter}/full.png`,
            display_url: `https://i.ibb.co/mock${imgbbCounter}/display.png`,
            thumb: { url: `https://i.ibb.co/mock${imgbbCounter}/thumb.png` },
            medium: { url: `https://i.ibb.co/mock${imgbbCounter}/medium.png` },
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

  const revalidatedBatches: string[][] = [];
  const revalidator = new HttpWebsiteCacheRevalidator({
    websiteUrl: TEST_WEBSITE_URL,
    revalidationSecret: TEST_REVALIDATION_SECRET,
    fetchImpl: async (_input, init) => {
      const rawBody = String(init?.body ?? '');
      const headers = new Headers(init?.headers);
      const sig = headers.get(REVALIDATION_SIGNATURE_HEADER);
      const valid = verifyHmacSha256Signature(TEST_REVALIDATION_SECRET, rawBody, sig);
      if (!valid) {
        return new Response('Bad signature', { status: 401 });
      }
      const parsed = JSON.parse(rawBody) as { tags: string[] };
      revalidatedBatches.push(parsed.tags);
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    },
  });

  const service = new PortfolioService({
    repo,
    mediaStorage,
    revalidator,
    config: {
      previewSecret: TEST_PREVIEW_SECRET,
      contactIpSalt: TEST_IP_SALT,
      websiteUrl: TEST_WEBSITE_URL,
      now,
    },
  });

  const adminAuthorizer = new RepositoryAdminAuthorizer(repo);
  const handler = createPortfolioHttpHandler({
    service,
    tokenVerifier,
    adminAuthorizer,
    allowedOrigins: [TEST_WEBSITE_URL],
  });

  const fetchImpl: typeof fetch = async (input, init) => {
    const req =
      input instanceof Request
        ? new Request(input, init)
        : new Request(typeof input === 'string' ? input : input.toString(), init);
    return handler(req);
  };

  function adminClientFor(token: string | null) {
    return createAdminApiClient({
      baseUrl: API_BASE_URL,
      getToken: async () => token,
      fetchImpl,
    });
  }

  function publicClient(previewToken?: string | null, clientIp = '203.0.113.10') {
    return createPublicApiClient({
      baseUrl: API_BASE_URL,
      previewToken,
      defaultHeaders: { 'x-forwarded-for': clientIp, 'user-agent': 'Vitest/1.0' },
      fetchImpl,
    });
  }

  async function seedDefaultAdmins() {
    await provisionAdminRecord(repo, {
      clerkUserId: 'user_owner',
      email: 'owner@studio.example.com',
      displayName: 'Studio Owner',
      role: 'owner',
      active: true,
    });
    await provisionAdminRecord(repo, {
      clerkUserId: 'user_editor',
      email: 'editor@studio.example.com',
      displayName: 'Studio Editor',
      role: 'editor',
      active: true,
    });
    await provisionAdminRecord(repo, {
      clerkUserId: 'user_inactive',
      email: 'revoked@studio.example.com',
      displayName: 'Revoked Admin',
      role: 'owner',
      active: false,
    });
  }

  return {
    repo,
    handler,
    fetchImpl,
    adminClientFor,
    publicClient,
    seedDefaultAdmins,
    imgbbCalls,
    revalidatedBatches,
    currentEpochMs: () => clockMs,
  };
}

function makeSampleImage(mediaId = 'media_sample'): ImageRef {
  return {
    mediaId,
    url: 'https://i.ibb.co/sample/full.png',
    thumbUrl: 'https://i.ibb.co/sample/thumb.png',
    width: 1600,
    height: 1200,
    alt: 'Editorial monograph layout spread',
    blurDataUrl: null,
  };
}

describe('Phase 4 — Firebase & Clerk Backend Architecture', () => {
  it('enforces Clerk authentication, server-controlled admin allowlist, and owner vs editor RBAC', async () => {
    const h = createTestHarness();
    await h.seedDefaultAdmins();

    // 1. Missing bearer token -> 401
    await expect(h.adminClientFor(null).getSession()).rejects.toMatchObject({
      status: 401,
      code: 'unauthenticated',
    });

    // 2. Invalid bearer token -> 401
    await expect(h.adminClientFor('tok_forged').getSession()).rejects.toMatchObject({
      status: 401,
      code: 'unauthenticated',
    });

    // 3. Valid Clerk user NOT in `admins/{clerkUserId}` allowlist -> 403
    await expect(h.adminClientFor('tok_stranger').getSession()).rejects.toMatchObject({
      status: 403,
      code: 'forbidden',
    });

    // 4. Deactivated admin (`active: false`) -> 403
    await expect(h.adminClientFor('tok_inactive').getSession()).rejects.toMatchObject({
      status: 403,
      code: 'forbidden',
    });

    // 5. Editor can read design_tokens and edit profile, but CANNOT mutate design_tokens, website_settings, or navigation
    const editor = h.adminClientFor('tok_editor');
    const editorSession = await editor.getSession();
    expect(editorSession.admin.role).toBe('editor');

    const tokensDoc = await editor.singleton('design_tokens').get();
    expect(tokensDoc.id).toBe('global');

    await expect(
      editor.singleton('design_tokens').updateDraft({
        draft: DEFAULT_DESIGN_TOKENS,
        expectedUpdatedAt: tokensDoc.updatedAt,
      }),
    ).rejects.toMatchObject({ status: 403, code: 'forbidden' });

    const settingsDoc = await editor.singleton('website_settings').get();
    await expect(
      editor.singleton('website_settings').publish({
        expectedUpdatedAt: settingsDoc.updatedAt,
        note: 'Attempted by editor',
      }),
    ).rejects.toMatchObject({ status: 403, code: 'forbidden' });

    const navDoc = await editor.singleton('navigation').get();
    await expect(
      editor.singleton('navigation').updateDraft({
        draft: navDoc.draft,
        expectedUpdatedAt: navDoc.updatedAt,
      }),
    ).rejects.toMatchObject({ status: 403, code: 'forbidden' });

    // Editor CAN update profile draft
    const profileDoc = await editor.singleton('profile').get();
    const updatedProfile = await editor.singleton('profile').updateDraft({
      draft: {
        ...profileDoc.draft,
        displayName: 'Studio Principal',
        shortBio: 'Design & Creative Engineering',
        introduction: 'Crafting minimal editorial interfaces and interactive web systems.',
      },
      expectedUpdatedAt: profileDoc.updatedAt,
    });
    expect(updatedProfile.draft.displayName).toBe('Studio Principal');

    // 6. Owner CAN update and publish design_tokens
    const owner = h.adminClientFor('tok_owner');
    const ownerTokens = await owner.singleton('design_tokens').get();
    const publishedTokens = await owner.singleton('design_tokens').publish({
      expectedUpdatedAt: ownerTokens.updatedAt,
      note: 'Publish studio palette',
    });
    expect(publishedTokens.document.publishedRevision).toBe(1);
    expect(publishedTokens.revalidated).toBe(true);
  });

  it('seeds canonical categories and non-fabricated singletons idempotently', async () => {
    const h = createTestHarness();
    await h.seedDefaultAdmins();

    const firstRun = await seedStudioWorkspace(h.repo, 'user_owner');
    expect(firstRun.seededSingletons).toEqual([
      'profile',
      'website_settings',
      'design_tokens',
      'navigation',
    ]);
    expect(firstRun.seededCategories).toHaveLength(8);

    const secondRun = await seedStudioWorkspace(h.repo, 'user_owner');
    expect(secondRun.seededSingletons).toHaveLength(0);
    expect(secondRun.skippedSingletons).toHaveLength(4);
    expect(secondRun.seededCategories).toHaveLength(0);
    expect(secondRun.skippedCategories).toHaveLength(8);

    const pub = h.publicClient();
    const bundle = await pub.getSiteBundle();
    const categories = await pub.listProjectCategories();
    expect(categories).toHaveLength(8);
    expect(bundle.settings?.hero.headline).toBe('DESIGNING IDEAS INTO DIGITAL EXPERIENCES.');
    expect(bundle.designTokens?.basePreset).toBe('studio');
    // Profile remains null publicly until real identity details are entered and published!
    expect(bundle.profile).toBeNull();

    const projects = await pub.listProjects();
    expect(projects.items).toHaveLength(0);
    expect(await pub.listExperience()).toHaveLength(0);
    expect(await pub.listEducation()).toHaveLength(0);
  });

  it('isolates unpublished drafts, serves signed preview tokens, validates publish gates, and tracks revisions', async () => {
    const h = createTestHarness();
    await h.seedDefaultAdmins();
    const owner = h.adminClientFor('tok_owner');
    const pub = h.publicClient();

    // 1. Create an incomplete draft project
    const baseDraft = createEmptyContentDraft('projects');
    const created = await owner.collection('projects').create({
      draft: {
        ...baseDraft,
        slug: 'kinetic-type-atlas',
        title: 'Kinetic Type Atlas',
        summary: '',
      },
    });
    expect(created.status).toBe('draft');

    // Public API must never leak drafts
    expect((await pub.listProjects()).items).toHaveLength(0);
    await expect(pub.getProjectBySlug('kinetic-type-atlas')).rejects.toMatchObject({
      status: 404,
      code: 'not_found',
    });

    // 2. Signed preview token allows Draft Mode website client to preview the unpublished draft
    const previewLink = await owner.createPreviewLink({
      path: '/work/kinetic-type-atlas',
    });
    expect(previewLink.url).toContain(`${TEST_WEBSITE_URL}/api/preview?`);
    const previewToken = new URL(previewLink.url).searchParams.get('token');
    expect(previewToken).toBeTruthy();

    const previewClient = h.publicClient(previewToken);
    const previewDetail = await previewClient.getProjectBySlug('kinetic-type-atlas');
    expect(previewDetail.project.title).toBe('Kinetic Type Atlas');

    // 3. Publishing incomplete project fails publish-stage Zod validation (missing summary & coverImage)
    await expect(
      owner.collection('projects').publish(created.id, {
        expectedUpdatedAt: created.updatedAt,
        note: 'Premature publish',
      }),
    ).rejects.toMatchObject({ status: 400, code: 'validation_failed' });

    // 4. Complete the project and publish revision 1
    const readyDoc = await owner.collection('projects').updateDraft(created.id, {
      draft: {
        ...created.draft,
        summary: 'Interactive variable-font specimen and WebGL glyph inspector.',
        coverImage: makeSampleImage(),
        featured: true,
        year: 2026,
        role: 'Design & Creative Direction',
        tools: ['Figma', 'Next.js', 'Three.js'],
      },
      expectedUpdatedAt: created.updatedAt,
    });

    const pubResult = await owner.collection('projects').publish(created.id, {
      expectedUpdatedAt: readyDoc.updatedAt,
      note: 'Initial public launch',
    });
    expect(pubResult.document.status).toBe('published');
    expect(pubResult.document.publishedRevision).toBe(1);
    expect(pubResult.revalidated).toBe(true);
    expect(h.revalidatedBatches.at(-1)).toEqual(
      expect.arrayContaining(['collection:projects', 'item:projects:kinetic-type-atlas']),
    );

    // Public API now serves revision 1
    const listed = await pub.listProjects({ featured: true });
    expect(listed.items).toHaveLength(1);
    expect(listed.items[0]?.title).toBe('Kinetic Type Atlas');

    // 5. Subsequent draft edit stays isolated from public readers until re-published
    const v2Draft = await owner.collection('projects').updateDraft(created.id, {
      draft: {
        ...pubResult.document.draft,
        title: 'Kinetic Type Atlas — WIP v2',
      },
      expectedUpdatedAt: pubResult.document.updatedAt,
    });
    expect(v2Draft.hasUnpublishedChanges).toBe(true);
    expect((await pub.getProjectBySlug('kinetic-type-atlas')).project.title).toBe(
      'Kinetic Type Atlas',
    );
    expect((await previewClient.getProjectBySlug('kinetic-type-atlas')).project.title).toBe(
      'Kinetic Type Atlas — WIP v2',
    );

    // 6. Revert draft back to revision 1
    const revisions = await owner.collection('projects').listRevisions(created.id);
    expect(revisions).toHaveLength(1);
    const reverted = await owner.collection('projects').revertToRevision(created.id, {
      revision: 1,
    });
    expect(reverted.draft.title).toBe('Kinetic Type Atlas');
    expect(reverted.hasUnpublishedChanges).toBe(false);

    // 7. Unpublish & archive immediately hide item from public readers
    const unpublished = await owner.collection('projects').unpublish(created.id);
    expect(unpublished.status).toBe('draft');
    expect((await pub.listProjects()).items).toHaveLength(0);

    const archived = await owner.collection('projects').archive(created.id);
    expect(archived.status).toBe('archived');
    const restored = await owner.collection('projects').restore(created.id);
    expect(restored.status).toBe('draft');
  });

  it('enforces optimistic concurrency, unique slugs, and atomic collection reordering', async () => {
    const h = createTestHarness();
    await h.seedDefaultAdmins();
    const owner = h.adminClientFor('tok_owner');
    const pub = h.publicClient();

    const makeProject = async (slug: string, title: string) => {
      const base = createEmptyContentDraft('projects');
      const doc = await owner.collection('projects').create({
        draft: {
          ...base,
          slug,
          title,
          summary: `${title} summary`,
          coverImage: makeSampleImage(`media_${slug}`),
        },
      });
      await owner.collection('projects').publish(doc.id, {
        expectedUpdatedAt: doc.updatedAt,
        note: null,
      });
      return doc;
    };

    const p1 = await makeProject('monolith-identity', 'Monolith Identity');
    const p2 = await makeProject('solstice-editorial', 'Solstice Editorial');

    // Duplicate slug rejected with 409 conflict
    await expect(
      owner.collection('projects').create({
        draft: {
          ...createEmptyContentDraft('projects'),
          slug: 'monolith-identity',
          title: 'Duplicate Slug Attempt',
        },
      }),
    ).rejects.toMatchObject({ status: 409, code: 'conflict' });

    // Stale expectedUpdatedAt rejected with 409 conflict
    await expect(
      owner.collection('projects').updateDraft(p1.id, {
        draft: { ...p1.draft, subtitle: 'Stale write' },
        expectedUpdatedAt: '1999-01-01T00:00:00.000Z',
      }),
    ).rejects.toMatchObject({ status: 409, code: 'conflict' });

    // Atomic reorder reverses public project order
    const beforeOrder = (await pub.listProjects()).items.map((i) => i.id);
    expect(beforeOrder).toEqual([p1.id, p2.id]);

    const reorderRes = await owner.collection('projects').reorder({
      orderedIds: [p2.id, p1.id],
    });
    expect(reorderRes.updated).toBe(2);

    const afterOrder = (await pub.listProjects()).items.map((i) => i.id);
    expect(afterOrder).toEqual([p2.id, p1.id]);
  });

  it('blocks publishing WCAG-inaccessible design token palettes', async () => {
    const h = createTestHarness();
    await h.seedDefaultAdmins();
    const owner = h.adminClientFor('tok_owner');

    const initial = await owner.singleton('design_tokens').get();
    const lowContrastDraft = structuredClone(DEFAULT_DESIGN_TOKENS);
    lowContrastDraft.colors.dark.background = '#777777';
    lowContrastDraft.colors.dark.textPrimary = '#888888';

    const savedDraft = await owner.singleton('design_tokens').updateDraft({
      draft: lowContrastDraft,
      expectedUpdatedAt: initial.updatedAt,
    });
    expect(savedDraft.hasUnpublishedChanges).toBe(true);

    await expect(
      owner.singleton('design_tokens').publish({
        expectedUpdatedAt: savedDraft.updatedAt,
        note: 'Broken contrast',
      }),
    ).rejects.toMatchObject({ status: 400, code: 'validation_failed' });
  });

  it('verifies image magic bytes, uploads via ImgBB, strips delete_url, guards in-use deletion, and propagates media replacement', async () => {
    const h = createTestHarness();
    await h.seedDefaultAdmins();
    const owner = h.adminClientFor('tok_owner');

    // 1. Capabilities report honest ImgBB remote-delete semantics
    const caps = await owner.media.getCapabilities();
    expect(caps).toEqual({
      provider: 'imgbb',
      maxUploadBytes: 10 * 1024 * 1024,
      supportsRemoteDelete: false,
    });

    // 2. Spoofed non-image bytes are rejected with 415 before calling ImgBB
    const spoofForm = new FormData();
    spoofForm.set(
      'file',
      new Blob(['<html>not an image</html>'], { type: 'image/png' }),
      'bad.png',
    );
    spoofForm.set(
      'meta',
      JSON.stringify({
        alt: 'Fake image',
        caption: null,
        category: 'project',
        tags: [],
        replaceMediaId: null,
      }),
    );
    await expect(owner.media.upload(spoofForm)).rejects.toMatchObject({
      status: 415,
      code: 'unsupported_media_type',
    });
    expect(h.imgbbCalls).toHaveLength(0);

    // 3. Valid PNG binary uploads cleanly and strips `providerDeleteUrl`
    const validForm = new FormData();
    validForm.set('file', new Blob([TINY_PNG_BYTES], { type: 'image/png' }), 'hero-poster.png');
    validForm.set(
      'meta',
      JSON.stringify({
        alt: 'Swiss grid poster composition',
        caption: 'Exhibition print',
        category: 'project',
        tags: ['poster', 'print'],
        replaceMediaId: null,
      }),
    );
    const asset1 = await owner.media.upload(validForm);
    expect(asset1.provider).toBe('imgbb');
    expect(asset1.mimeType).toBe('image/png');
    expect('providerDeleteUrl' in (asset1 as unknown as Record<string, unknown>)).toBe(false);

    // 4. Referencing asset1 in a project tracks usage and prevents accidental deletion
    const project = await owner.collection('projects').create({
      draft: {
        ...createEmptyContentDraft('projects'),
        slug: 'swiss-poster-archive',
        title: 'Swiss Poster Archive',
        summary: 'Editorial poster archive',
        coverImage: {
          mediaId: asset1.id,
          url: asset1.url,
          thumbUrl: asset1.thumbUrl,
          width: asset1.width,
          height: asset1.height,
          alt: asset1.alt,
          blurDataUrl: null,
        },
      },
    });

    const mediaList = await owner.media.list({ category: 'project' });
    const trackedAsset1 = mediaList.items.find((m) => m.id === asset1.id);
    expect(trackedAsset1?.usage).toHaveLength(1);
    expect(trackedAsset1?.usage[0]?.documentId).toBe(project.id);

    await expect(owner.media.remove(asset1.id)).rejects.toMatchObject({
      status: 409,
      code: 'conflict',
    });

    // 5. Replacing asset1 via `replaceMediaId` re-points the project's coverImage and frees asset1 for deletion
    const replaceForm = new FormData();
    replaceForm.set(
      'file',
      new Blob([TINY_PNG_BYTES], { type: 'image/png' }),
      'hero-poster-v2.png',
    );
    replaceForm.set(
      'meta',
      JSON.stringify({
        alt: 'Updated Swiss grid poster composition',
        caption: 'Second edition',
        category: 'project',
        tags: ['poster'],
        replaceMediaId: asset1.id,
      }),
    );
    const asset2 = await owner.media.upload(replaceForm);
    expect(asset2.id).not.toBe(asset1.id);

    const refreshedProject = await owner.collection('projects').get(project.id);
    expect(refreshedProject.draft.coverImage?.mediaId).toBe(asset2.id);
    expect(refreshedProject.draft.coverImage?.url).toBe(asset2.url);

    const deletion = await owner.media.remove(asset1.id);
    expect(deletion).toEqual({ deleted: true, id: asset1.id, remoteDeleted: false });
  });

  it('protects the contact endpoint with spam quarantine, IP rate limiting, metadata scrubbing, and Firebase HTTPS bridge compatibility', async () => {
    const h = createTestHarness();
    await h.seedDefaultAdmins();
    const owner = h.adminClientFor('tok_owner');
    const pub = h.publicClient(null, '198.51.100.42');

    // 1. Valid human submission
    const res1 = await pub.submitContact({
      name: 'Clara Vance',
      email: 'clara@agency.example.com',
      subject: 'Brand & Web Collaboration',
      message: 'We would love to commission an interactive identity and website this autumn.',
      inquiryType: 'web',
      website: '',
      formStartedAt: h.currentEpochMs() - 8_000,
    });
    expect(res1.received).toBe(true);

    // 2. Honeypot-triggered bot submission is silently quarantined as `spam`
    await pub.submitContact({
      name: 'Spam Bot',
      email: 'bot@spam.example.com',
      subject: 'Buy links',
      message: 'Automated spam payload filling hidden website field.',
      inquiryType: 'other',
      website: 'https://spam-link.example.com',
      formStartedAt: h.currentEpochMs() - 10_000,
    });

    // 3. Too-fast submission (<1500ms) is rejected with 400
    await expect(
      pub.submitContact({
        name: 'Instant Script',
        email: 'fast@script.example.com',
        subject: null,
        message: 'Submitted instantaneously without human fill time.',
        inquiryType: null,
        website: '',
        formStartedAt: h.currentEpochMs() - 200,
      }),
    ).rejects.toBeInstanceOf(PortfolioApiError);

    // Admin inbox excludes spam by default and scrubs `ipHash` + `userAgent`
    const inbox = await owner.contactMessages.list();
    expect(inbox.items).toHaveLength(1);
    const firstMsg = inbox.items[0]!;
    expect(firstMsg.email).toBe('clara@agency.example.com');
    expect('ipHash' in (firstMsg as unknown as Record<string, unknown>)).toBe(false);
    expect('userAgent' in (firstMsg as unknown as Record<string, unknown>)).toBe(false);

    const dashboard = await owner.getDashboard();
    expect(dashboard.contactMessages.unread).toBe(1);

    // Mark as read
    const markedRead = await owner.contactMessages.updateStatus(firstMsg.id, { status: 'read' });
    expect(markedRead.status).toBe('read');
    expect((await owner.getDashboard()).contactMessages.unread).toBe(0);

    // 4. Exhaust remaining IP rate-limit budget (5 per 15-min window; 3 already consumed above)
    for (let i = 0; i < 2; i += 1) {
      await pub.submitContact({
        name: `Followup ${i}`,
        email: 'clara@agency.example.com',
        subject: null,
        message: 'Additional project brief context and timeline notes.',
        inquiryType: 'ui-ux',
        website: '',
        formStartedAt: h.currentEpochMs() - 6_000,
      });
    }

    await expect(
      pub.submitContact({
        name: 'Sixth Request',
        email: 'clara@agency.example.com',
        subject: null,
        message: 'This sixth submission within the window must be rate limited.',
        inquiryType: 'ui-ux',
        website: '',
        formStartedAt: h.currentEpochMs() - 6_000,
      }),
    ).rejects.toMatchObject({ status: 429, code: 'rate_limited' });

    // 5. Verify Firebase Cloud Functions v2 `(req, res)` bridge round-trip
    const bridge = createFirebaseHttpsBridge(() => h.handler);
    let capturedStatus = 0;
    const capturedHeaders: Record<string, string> = {};
    let capturedBody = '';

    await bridge(
      {
        method: 'GET',
        protocol: 'https',
        originalUrl: '/api/health',
        url: '/api/health',
        headers: { host: 'us-central1-studio.cloudfunctions.net' },
      } as never,
      {
        headersSent: false,
        status(code: number) {
          capturedStatus = code;
          return this;
        },
        setHeader(k: string, v: string) {
          capturedHeaders[k.toLowerCase()] = v;
          return this;
        },
        send(buf: Buffer) {
          capturedBody = buf.toString('utf8');
          return this;
        },
        end() {
          return this;
        },
      } as never,
    );

    expect(capturedStatus).toBe(200);
    expect(JSON.parse(capturedBody)).toEqual({ ok: true, data: { status: 'ok' } });
  });
});
