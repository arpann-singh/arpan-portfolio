import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import type { BlogPostContent, PublishedItem } from '@studio/shared-types';
import { AnimatedHeadline } from '@/animations/animated-text';
import { ParallaxMedia } from '@/animations/parallax-media';
import { Container } from '@/components/layout/container';
import { HairlineDivider } from '@/components/layout/hairline-divider';
import { ArtworkFrame, EditorialLead, Eyebrow, TagChip } from '@/components/ui';
import { ContentBlockRenderer } from '@/features/work/content-block-renderer';

export interface JournalPostViewProps {
  post: PublishedItem<BlogPostContent>;
}

export function JournalPostView({ post }: JournalPostViewProps) {
  return (
    <article className="pb-20">
      <header className="pt-10 pb-10 md:pt-16 md:pb-14">
        <Container className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link
              href="/journal"
              className="inline-flex items-center gap-2 studio-type-mono uppercase text-ink-muted hover:text-ink transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Journal</span>
            </Link>
            <Eyebrow>{post.publishedAt.slice(0, 10)}</Eyebrow>
          </div>

          <div className="mx-auto max-w-4xl space-y-6">
            <AnimatedHeadline as="h1" size="h1" headline={post.title} />
            <EditorialLead className="text-ink-muted">{post.excerpt}</EditorialLead>

            {post.tags.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {post.tags.map((tag) => (
                  <TagChip key={tag}>{tag}</TagChip>
                ))}
              </div>
            ) : null}
          </div>

          {post.coverImage ? (
            <ParallaxMedia>
              <ArtworkFrame image={post.coverImage} aspect="16/9" priority sizes="100vw" />
            </ParallaxMedia>
          ) : null}
        </Container>
      </header>

      <Container>
        <HairlineDivider marks />
      </Container>

      <Container className="studio-section-spacing">
        <div className="mx-auto max-w-3xl">
          <ContentBlockRenderer blocks={post.body} />
        </div>
      </Container>
    </article>
  );
}
