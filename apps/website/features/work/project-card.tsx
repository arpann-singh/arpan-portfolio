import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { ProjectContent, PublishedItem } from '@studio/shared-types';
import { ArtworkFrame, TagChip, type FrameAspect } from '@/components/ui';
import { cn } from '@/lib/cn';

export interface ProjectCardProps {
  project: PublishedItem<ProjectContent>;
  categoryName?: string | null | undefined;
  indexNumber: number;
  aspect?: FrameAspect | undefined;
  priority?: boolean | undefined;
  featured?: boolean | undefined;
  className?: string | undefined;
}

/**
 * Editorial project showcase card with secondary hover-image crossfade, contextual
 * cursor badge (`VIEW CASE`), and structured discipline/year metadata.
 */
export function ProjectCard({
  project,
  categoryName,
  indexNumber,
  aspect = '16/10',
  priority = false,
  featured = false,
  className,
}: ProjectCardProps) {
  const indexLabel = String(indexNumber).padStart(2, '0');

  return (
    <article
      className={cn(
        'group relative flex h-full flex-col justify-between gap-4 rounded-2xl border border-hairline bg-surface-elevated/70 p-4 editorial-paper-interactive',
        className,
      )}
    >
      <Link
        href={`/work/${project.slug}`}
        data-cursor-label="VIEW CASE"
        className="block space-y-4 focus:outline-none"
      >
        <div className="relative">
          <ArtworkFrame
            image={project.coverImage}
            hoverImage={project.hoverImage}
            aspect={aspect}
            priority={priority}
            placeholderLabel={project.title}
            sizes="(min-width: 1024px) 55vw, 100vw"
          />
          {featured ? (
            <span
              className="pointer-events-none absolute top-3 left-3 rounded-full bg-surface/95 border border-accent/45 px-3 py-1 studio-type-mono text-[10px] font-semibold uppercase tracking-wider text-accent shadow-sm"
            >
              ★ Selected 2026
            </span>
          ) : null}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-surface/95 border border-hairline px-3 py-1 studio-type-mono text-[10px] uppercase tracking-wider text-accent opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 shadow-sm"
          >
            View Case Study ↗
          </span>
        </div>

        <div className="flex items-start justify-between gap-4 pt-1">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5 studio-type-mono uppercase text-ink-muted">
              <span className="text-accent font-medium">{indexLabel}</span>
              {categoryName ? (
                <>
                  <span aria-hidden="true">/</span>
                  <span>{categoryName}</span>
                </>
              ) : null}
              {project.year ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{project.year}</span>
                </>
              ) : null}
            </div>

            <h3 className="studio-type-h3 font-semibold text-ink group-hover:text-accent transition-colors text-balance">
              {project.title}
            </h3>

            {project.summary ? (
              <p className="studio-type-small text-ink-muted line-clamp-2 max-w-[56ch]">
                {project.summary}
              </p>
            ) : null}
          </div>

          <span
            aria-hidden="true"
            className="mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-studio-pill border border-hairline bg-surface text-ink transition-all duration-200 group-hover:border-ink group-hover:bg-ink group-hover:text-canvas"
          >
            <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none" />
          </span>
        </div>
      </Link>

      {project.tags.length > 0 || project.role ? (
        <div className="flex flex-wrap items-center gap-2">
          {project.role ? <TagChip accent={project.accent}>{project.role}</TagChip> : null}
          {project.tags.slice(0, 3).map((tag) => (
            <TagChip key={tag}>{tag}</TagChip>
          ))}
        </div>
      ) : null}
    </article>
  );
}
