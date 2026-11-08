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
  className,
}: ProjectCardProps) {
  const indexLabel = String(indexNumber).padStart(2, '0');

  return (
    <article className={cn('group relative flex flex-col gap-4', className)}>
      <Link
        href={`/work/${project.slug}`}
        data-cursor-label="VIEW CASE"
        className="block space-y-4 focus:outline-none"
      >
        <ArtworkFrame
          image={project.coverImage}
          hoverImage={project.hoverImage}
          aspect={aspect}
          priority={priority}
          placeholderLabel={project.title}
          sizes="(min-width: 1024px) 55vw, 100vw"
        />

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
