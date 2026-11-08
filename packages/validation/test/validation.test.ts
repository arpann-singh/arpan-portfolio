import { describe, expect, it } from 'vitest';
import { CONTENT_COLLECTIONS, SINGLETON_KEYS } from '@studio/shared-types';
import {
  contactSubmissionSchema,
  createDefaultSingletonDraft,
  createEmptyContentDraft,
  createPreviewRequestSchema,
  detectContactSpamReason,
  draftContentSchemas,
  draftSingletonSchemas,
  publishContentSchemas,
  publishSingletonSchemas,
} from '../src/index.js';

describe('@studio/validation', () => {
  it('accepts every empty collection template under draft validation', () => {
    for (const collection of CONTENT_COLLECTIONS) {
      const empty = createEmptyContentDraft(collection);
      const parsed = draftContentSchemas[collection].safeParse(empty);
      expect(parsed.success, `draft schema failed for ${collection}`).toBe(true);
    }
  });

  it('accepts every singleton default under draft validation, and blocks incomplete profile on publish', () => {
    for (const key of SINGLETON_KEYS) {
      const draft = createDefaultSingletonDraft(key);
      expect(draftSingletonSchemas[key].safeParse(draft).success).toBe(true);
    }
    expect(
      publishSingletonSchemas.profile.safeParse(createDefaultSingletonDraft('profile')).success,
    ).toBe(false);
    expect(
      publishSingletonSchemas.website_settings.safeParse(
        createDefaultSingletonDraft('website_settings'),
      ).success,
    ).toBe(true);
    expect(
      publishSingletonSchemas.design_tokens.safeParse(createDefaultSingletonDraft('design_tokens'))
        .success,
    ).toBe(true);
  });

  it('blocks publishing a project without a cover image or accessible alt text', () => {
    const draft = createEmptyContentDraft('projects');
    draft.slug = 'kinetic-type-study';
    draft.title = 'Kinetic Type Study';
    draft.summary = 'Editorial typography exploration.';

    expect(draftContentSchemas.projects.safeParse(draft).success).toBe(true);
    expect(publishContentSchemas.projects.safeParse(draft).success).toBe(false);

    draft.coverImage = {
      mediaId: 'med_1',
      url: 'https://i.ibb.co/example/cover.webp',
      thumbUrl: null,
      width: 1600,
      height: 1200,
      alt: '',
      blurDataUrl: null,
    };
    expect(publishContentSchemas.projects.safeParse(draft).success).toBe(false);

    draft.coverImage.alt = 'Poster composition showing kinetic serif letterforms';
    expect(publishContentSchemas.projects.safeParse(draft).success).toBe(true);
  });

  it('rejects design tokens that fail WCAG contrast on publish while allowing draft saves', () => {
    const tokens = createDefaultSingletonDraft('design_tokens');
    tokens.colors.light.textPrimary = '#D0CCC4';
    expect(draftSingletonSchemas.design_tokens.safeParse(tokens).success).toBe(true);
    const publishResult = publishSingletonSchemas.design_tokens.safeParse(tokens);
    expect(publishResult.success).toBe(false);
  });

  it('enforces embed provider hostname allowlists to prevent arbitrary iframe injection', () => {
    const post = createEmptyContentDraft('blog_posts');
    post.slug = 'motion-notes';
    post.title = 'Motion Notes';
    post.excerpt = 'Notes on choreography.';
    post.body = [
      {
        id: 'blk_1',
        type: 'embed',
        provider: 'figma',
        url: 'https://evil.example.com/prototype',
        title: 'Untrusted embed',
        aspectRatio: '16:9',
      },
    ];
    expect(draftContentSchemas.blog_posts.safeParse(post).success).toBe(false);

    post.body[0] = {
      id: 'blk_1',
      type: 'embed',
      provider: 'figma',
      url: 'https://www.figma.com/embed?embed_host=share&url=https://www.figma.com/proto/abc',
      title: 'Interactive prototype',
      aspectRatio: '16:9',
    };
    expect(publishContentSchemas.blog_posts.safeParse(post).success).toBe(true);
  });

  it('validates contact submissions, spam signals and open-redirect-safe preview paths', () => {
    const now = 1_700_000_010_000;
    const valid = contactSubmissionSchema.parse({
      name: ' Maya Lin ',
      email: 'maya@example.com',
      subject: null,
      message: 'Interested in collaborating on an upcoming exhibition identity.',
      inquiryType: 'branding',
      website: '',
      formStartedAt: now - 8_000,
    });
    expect(valid.name).toBe('Maya Lin');
    expect(detectContactSpamReason(valid, now)).toBeNull();
    expect(detectContactSpamReason({ ...valid, website: 'https://spam.biz' }, now)).toBe(
      'honeypot',
    );
    expect(detectContactSpamReason({ ...valid, formStartedAt: now - 500 }, now)).toBe(
      'submitted_too_fast',
    );

    expect(createPreviewRequestSchema.safeParse({ path: '//evil.com' }).success).toBe(false);
    expect(createPreviewRequestSchema.safeParse({ path: '/work/kinetic-type-study' }).success).toBe(
      true,
    );
  });
});
