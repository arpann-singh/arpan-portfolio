import { describe, expect, it } from 'vitest';
import { DEFAULT_PROFILE_DRAFT, DEFAULT_WEBSITE_SETTINGS_DRAFT } from '@studio/validation';
import { buildPageMetadata, buildPersonJsonLd, serializeJsonLd } from '../lib/seo.js';
import {
  createSignedPreviewToken,
  signHmacSha256Hex,
  verifyHmacSha256Signature,
  verifySignedPreviewToken,
} from '../lib/webhooks.js';

describe('@studio/website webhooks, preview tokens & SEO', () => {
  const secret = 'super-secret-studio-signing-key-2026';

  it('signs and timing-safe verifies HMAC-SHA256 revalidation payloads', () => {
    const body = JSON.stringify({ tags: ['site-bundle', 'collection:projects'] });
    const sig = signHmacSha256Hex(secret, body);

    expect(verifyHmacSha256Signature(secret, body, sig)).toBe(true);
    expect(verifyHmacSha256Signature(secret, body, `sha256=${sig}`)).toBe(true);
    expect(verifyHmacSha256Signature(secret, `${body} `, sig)).toBe(false);
    expect(verifyHmacSha256Signature('wrong-secret-with-valid-length', body, sig)).toBe(false);
    expect(verifyHmacSha256Signature('short', body, sig)).toBe(false);
    expect(verifyHmacSha256Signature(secret, body, 'not-hex')).toBe(false);
  });

  it('creates and validates expiring signed draft preview tokens', () => {
    const now = 1_750_000_000_000;
    const token = createSignedPreviewToken(secret, {
      actorId: 'user_clerk_owner_01',
      exp: now + 15 * 60_000,
    });

    const verified = verifySignedPreviewToken(secret, token, now);
    expect(verified).toEqual({
      scope: 'draft-preview',
      actorId: 'user_clerk_owner_01',
      exp: now + 15 * 60_000,
    });

    // Reject expired preview tokens
    expect(verifySignedPreviewToken(secret, token, now + 16 * 60_000)).toBeNull();

    // Reject tampered payload or signature
    const [encoded, sig] = token.split('.');
    expect(verifySignedPreviewToken(secret, `${encoded}x.${sig}`, now)).toBeNull();
    expect(verifySignedPreviewToken('another-long-secret-key-0000', token, now)).toBeNull();
  });

  it('builds canonical OpenGraph metadata and escapes `<` in JSON-LD payloads', () => {
    const meta = buildPageMetadata({
      path: '/work/kinetic-type',
      title: 'Kinetic Type',
      description: 'Experimental typography system.',
      defaults: DEFAULT_WEBSITE_SETTINGS_DRAFT.seo,
      overrides: {
        title: 'Kinetic Type — Case Study',
        description: null,
        ogImage: null,
        noIndex: true,
      },
    });

    expect(meta.title).toBe('Kinetic Type — Case Study');
    expect(meta.description).toBe('Experimental typography system.');
    expect(meta.robots).toEqual({ index: false, follow: false });

    const jsonLd = buildPersonJsonLd(
      {
        ...DEFAULT_PROFILE_DRAFT,
        displayName: 'Studio </script><script>alert(1)</script>',
      },
      DEFAULT_WEBSITE_SETTINGS_DRAFT.seo,
    );
    const serialized = serializeJsonLd(jsonLd);
    expect(serialized).not.toContain('</script>');
    expect(serialized).toContain('\\u003c/script>');
  });
});
