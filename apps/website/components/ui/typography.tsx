import Link from 'next/link';
import type { ElementType, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { parseInlineMarkup, splitHeadlineEmphasis } from '@/lib/inline-markup';

export type HeadingVisualSize = 'hero' | 'h1' | 'h2' | 'h3' | 'h4';

const HEADING_SIZE_CLASSES: Record<HeadingVisualSize, string> = {
  hero: 'studio-type-hero font-bold',
  h1: 'studio-type-h1 font-bold',
  h2: 'studio-type-h2 font-semibold',
  h3: 'studio-type-h3 font-semibold',
  h4: 'studio-type-h4 font-medium',
};

export interface EyebrowProps {
  /** Optional 2-digit index such as `"01"` rendered in accent tone. */
  index?: string | null | undefined;
  children: ReactNode;
  withRule?: boolean | undefined;
  className?: string | undefined;
}

/** Monospace technical kicker (`01 — SELECTED WORKS`) anchoring Swiss grid hierarchy. */
export function Eyebrow({ index, children, withRule = false, className }: EyebrowProps) {
  return (
    <div
      className={cn(
        'inline-flex items-center gap-3 studio-type-mono uppercase text-ink-muted',
        className,
      )}
    >
      {index ? <span className="text-accent font-medium">{index}</span> : null}
      {index ? (
        <span aria-hidden="true" className="text-hairline">
          /
        </span>
      ) : null}
      <span>{children}</span>
      {withRule ? <span aria-hidden="true" className="h-px w-10 bg-hairline" /> : null}
    </div>
  );
}

export interface HeadingProps {
  as?: 'h1' | 'h2' | 'h3' | 'h4' | undefined;
  size?: HeadingVisualSize | undefined;
  children: ReactNode;
  className?: string | undefined;
  id?: string | undefined;
}

/**
 * Semantic heading decoupled from visual scale so every page maintains an accessible
 * `h1 -> h2 -> h3` outline regardless of typographic art direction.
 */
export function Heading({ as = 'h2', size, children, className, id }: HeadingProps) {
  const Tag: ElementType = as;
  const resolvedSize: HeadingVisualSize = size ?? as;
  return (
    <Tag
      id={id}
      className={cn('text-ink text-balance', HEADING_SIZE_CLASSES[resolvedSize], className)}
    >
      {children}
    </Tag>
  );
}

export interface DisplayHeadlineProps {
  as?: 'h1' | 'h2' | 'h3' | undefined;
  size?: 'hero' | 'h1' | 'h2' | undefined;
  headline: string;
  /** Optional phrase inside `headline` set in italic Instrument Serif. */
  emphasis?: string | null | undefined;
  className?: string | undefined;
}

/**
 * Expressive editorial display headline combining geometric sans (`Syne` / `Space Grotesk`)
 * with italic `Instrument Serif` emphasis on the designated focal phrase.
 */
export function DisplayHeadline({
  as = 'h1',
  size = 'hero',
  headline,
  emphasis,
  className,
}: DisplayHeadlineProps) {
  const segments = splitHeadlineEmphasis(headline, emphasis);
  const Tag: ElementType = as;

  return (
    <Tag className={cn('text-ink text-balance', HEADING_SIZE_CLASSES[size], className)}>
      {segments.map((segment, index) =>
        segment.emphasized ? (
          <em
            key={index}
            className="font-editorial italic font-normal text-accent tracking-normal pr-[0.04em]"
          >
            {segment.text}
          </em>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </Tag>
  );
}

export interface EditorialLeadProps {
  children: ReactNode;
  className?: string;
}

/** Expressive Instrument Serif lead paragraph for introductions, statements and pull quotes. */
export function EditorialLead({ children, className }: EditorialLeadProps) {
  return (
    <p className={cn('studio-type-lead text-ink max-w-[60ch] text-pretty', className)}>
      {children}
    </p>
  );
}

export interface FormattedTextProps {
  text: string;
  className?: string;
  variant?: 'body' | 'lead' | 'small';
}

/**
 * Renders CMS prose supporting `**bold**`, `_italic_` and `[label](https://...)`
 * without `dangerouslySetInnerHTML`. Multi-paragraph strings split cleanly on `\n\n`.
 */
export function FormattedText({ text, variant = 'body', className }: FormattedTextProps) {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((chunk) => chunk.trim())
    .filter((chunk) => chunk.length > 0);

  const variantClasses =
    variant === 'lead'
      ? 'studio-type-lead text-ink'
      : variant === 'small'
        ? 'studio-type-small text-ink-muted'
        : 'studio-type-body text-ink-muted';

  return (
    <div className={cn('space-y-4 max-w-[68ch] text-pretty', className)}>
      {paragraphs.map((paragraph, pIdx) => {
        const tokens = parseInlineMarkup(paragraph);
        return (
          <p key={pIdx} className={variantClasses}>
            {tokens.map((tok, tIdx) => {
              if (tok.kind === 'strong') {
                return (
                  <strong key={tIdx} className="font-semibold text-ink">
                    {tok.value}
                  </strong>
                );
              }
              if (tok.kind === 'em') {
                return (
                  <em key={tIdx} className="font-editorial italic text-ink text-[1.06em]">
                    {tok.value}
                  </em>
                );
              }
              if (tok.kind === 'link') {
                if (tok.external) {
                  return (
                    <a
                      key={tIdx}
                      href={tok.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-ink underline decoration-accent underline-offset-4 hover:text-accent transition-colors"
                    >
                      {tok.label}
                    </a>
                  );
                }
                return (
                  <Link
                    key={tIdx}
                    href={tok.href}
                    className="text-ink underline decoration-accent underline-offset-4 hover:text-accent transition-colors"
                  >
                    {tok.label}
                  </Link>
                );
              }
              return <span key={tIdx}>{tok.value}</span>;
            })}
          </p>
        );
      })}
    </div>
  );
}

export interface MonoMetaProps {
  label: string;
  value: ReactNode;
  className?: string;
}

/** Compact technical metadata pair (Role, Year, Location, Dimensions, EXIF). */
export function MonoMeta({ label, value, className }: MonoMetaProps) {
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <dt className="studio-type-mono uppercase text-ink-muted">{label}</dt>
      <dd className="studio-type-small text-ink font-medium">{value}</dd>
    </div>
  );
}
