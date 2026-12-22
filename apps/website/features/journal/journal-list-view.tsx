import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { BlogPostContent, PublishedItem } from '@studio/shared-types';
import { RevealBlock } from '@/animations/animated-text';
import { Container } from '@/components/layout/container';
import { EditorialGrid, GridCell } from '@/components/layout/editorial-grid';
import { HairlineDivider } from '@/components/layout/hairline-divider';
import {
  ArtworkFrame,
  DisplayHeadline,
  EditorialLead,
  EmptyState,
  Eyebrow,
  TagChip,
} from '@/components/ui';

export interface JournalListViewProps {
  posts: readonly PublishedItem<BlogPostContent>[];
}

export function JournalListView({ posts }: JournalListViewProps) {
  return (
    <div className="pb-16">
      <section className="pt-12 pb-10 md:pt-20 md:pb-14">
        <Container>
          <EditorialGrid className="items-end">
            <GridCell mobile={4} tablet={8} desktop={8} className="space-y-5">
              <Eyebrow index="06" withRule>
                Studio Journal
              </Eyebrow>
              <DisplayHeadline
                as="h1"
                size="h1"
                headline="NOTES ON DESIGN SYSTEMS, MOTION & VISUAL CRAFT."
                emphasis="VISUAL CRAFT."
              />
            </GridCell>
            <GridCell mobile={4} tablet={8} desktop={4} className="lg:pb-2">
              <EditorialLead className="text-ink-muted">
                Essays, process dispatches, and technical reflections published from the studio.
              </EditorialLead>
            </GridCell>
          </EditorialGrid>
        </Container>
      </section>

      <Container>
        <HairlineDivider marks />
      </Container>

      <section aria-label="Published journal entries" className="studio-section-spacing">
        <Container>
          {posts.length === 0 ? (
            <EmptyState
              code="06"
              eyebrow="Editorial Dispatches"
              title="Journal essays will appear here once published."
              description="Long-form notes on product architecture, typography, graphic identity, and creative engineering are authored and published through the CMS."
            />
          ) : (
            <div className="divide-y divide-hairline border-y border-hairline">
              {posts.map((post, idx) => (
                <RevealBlock key={post.id} delay={(idx % 3) * 0.05}>
                  <Link
                    href={`/journal/${post.slug}`}
                    data-cursor-label="READ"
                    className="group grid grid-cols-1 lg:grid-cols-12 gap-6 py-8 md:py-10 items-center"
                  >
                    <div className="lg:col-span-3 studio-type-mono uppercase text-ink-muted space-y-1">
                      <p className="text-accent font-semibold">
                        ISSUE #{String(idx + 1).padStart(2, '0')} · {post.publishedAt.slice(0, 10)}
                      </p>
                      <p className="text-[10px] tracking-widest">Studio Dispatch · 4 Min Read</p>
                      {post.tags.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 pt-2">
                          {post.tags.slice(0, 2).map((tag) => (
                            <TagChip key={tag}>{tag}</TagChip>
                          ))}
                        </div>
                      ) : null}
                    </div>

                    <div className="lg:col-span-6 space-y-2.5">
                      <h2 className="studio-type-h2 font-semibold text-ink group-hover:text-accent transition-colors text-balance">
                        {post.title}
                      </h2>
                      <p className="studio-type-body text-ink-muted max-w-[58ch]">{post.excerpt}</p>
                    </div>

                    <div className="lg:col-span-3 flex items-center justify-between lg:justify-end gap-4">
                      {post.coverImage ? (
                        <div className="w-36 shrink-0">
                          <ArtworkFrame image={post.coverImage} aspect="16/10" sizes="160px" />
                        </div>
                      ) : null}
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-studio-pill border border-hairline bg-surface text-ink group-hover:bg-ink group-hover:text-canvas transition-colors">
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                </RevealBlock>
              ))}
            </div>
          )}
        </Container>
      </section>
    </div>
  );
}
