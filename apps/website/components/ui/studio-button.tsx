'use client';

import Link from 'next/link';
import {
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { ButtonVariantId } from '@studio/shared-types';
import { useMotionSettings } from '@/hooks/use-motion-settings';
import { useTheme } from '@/hooks/use-theme';
import { cn } from '@/lib/cn';

export type ButtonSize = 'sm' | 'md' | 'lg';
export type ButtonTone = 'primary' | 'secondary' | 'ghost';

function resolveVariantClasses(
  tone: ButtonTone,
  cmsVariant: ButtonVariantId,
  size: ButtonSize,
): string {
  const sizeClasses: Record<ButtonSize, string> = {
    sm: 'min-h-11 sm:min-h-9 px-4 sm:px-3.5 py-2 sm:py-1.5 studio-type-mono uppercase gap-2 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
    md: 'min-h-11 px-5 py-2.5 studio-type-mono uppercase gap-2.5 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
    lg: 'min-h-12 px-7 py-3.5 studio-type-mono uppercase gap-3 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
  };

  if (tone === 'ghost') {
    return cn(
      sizeClasses[size],
      'rounded-studio-md text-ink-muted hover:text-ink hover:bg-surface-elevated',
    );
  }

  if (tone === 'secondary') {
    return cn(
      sizeClasses[size],
      'rounded-studio-md border border-hairline bg-surface text-ink hover:border-ink hover:bg-surface-elevated',
    );
  }

  // `primary` follows the CMS-configured buttonVariant (`solid` | `outline` | `underline`).
  if (cmsVariant === 'underline') {
    return cn(
      'min-h-11 py-2 px-0.5 studio-type-mono uppercase gap-2.5 border-b-2 border-ink text-ink hover:border-accent hover:text-accent rounded-none',
    );
  }

  if (cmsVariant === 'outline') {
    return cn(
      sizeClasses[size],
      'rounded-studio-pill border border-ink bg-transparent text-ink hover:bg-ink hover:text-canvas',
    );
  }

  return cn(
    sizeClasses[size],
    'rounded-studio-pill border border-ink bg-ink text-canvas hover:border-accent hover:bg-accent hover:text-canvas',
  );
}

function useRestrainedMagnetic(enabled: boolean) {
  const motion = useMotionSettings();
  const active = enabled && !motion.reducedMotion && motion.customCursorEnabled;
  const ref = useRef<HTMLElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (!active || !ref.current) {
      return;
    }
    const rect = ref.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const maxPullPx = 5;
    const dx = ((event.clientX - centerX) / (rect.width / 2)) * maxPullPx;
    const dy = ((event.clientY - centerY) / (rect.height / 2)) * maxPullPx;
    setOffset({
      x: Math.max(-maxPullPx, Math.min(maxPullPx, dx)),
      y: Math.max(-maxPullPx, Math.min(maxPullPx, dy)),
    });
  };

  const onPointerLeave = () => {
    if (offset.x !== 0 || offset.y !== 0) {
      setOffset({ x: 0, y: 0 });
    }
  };

  const style = active
    ? {
        transform: `translate3d(${offset.x.toFixed(2)}px, ${offset.y.toFixed(2)}px, 0)`,
        transition:
          offset.x === 0 && offset.y === 0
            ? 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), background-color 180ms ease, color 180ms ease, border-color 180ms ease'
            : 'background-color 180ms ease, color 180ms ease, border-color 180ms ease',
      }
    : undefined;

  return { ref, onPointerMove, onPointerLeave, style };
}

export interface StudioButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: ButtonTone;
  /** Optional explicit override of the CMS `buttonVariant` token. */
  variantOverride?: ButtonVariantId;
  size?: ButtonSize;
  magnetic?: boolean;
  withArrow?: boolean;
  children: ReactNode;
}

export function StudioButton({
  tone = 'primary',
  variantOverride,
  size = 'md',
  magnetic = false,
  withArrow = false,
  disabled,
  className,
  children,
  type = 'button',
  ...rest
}: StudioButtonProps) {
  const { tokens } = useTheme();
  const cmsVariant = variantOverride ?? tokens.buttonVariant;
  const mag = useRestrainedMagnetic(magnetic && !disabled);

  return (
    <button
      ref={(node) => {
        mag.ref.current = node;
      }}
      type={type}
      disabled={disabled}
      onPointerMove={mag.onPointerMove}
      onPointerLeave={mag.onPointerLeave}
      style={mag.style}
      className={cn(
        'group inline-flex items-center justify-center font-medium transition-colors select-none cursor-pointer disabled:opacity-45 disabled:pointer-events-none',
        resolveVariantClasses(tone, cmsVariant, size),
        className,
      )}
      {...rest}
    >
      <span>{children}</span>
      {withArrow ? (
        <ArrowUpRight
          aria-hidden="true"
          className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none"
        />
      ) : null}
    </button>
  );
}

export interface StudioLinkButtonProps {
  href: string;
  external?: boolean;
  tone?: ButtonTone;
  variantOverride?: ButtonVariantId;
  size?: ButtonSize;
  magnetic?: boolean;
  withArrow?: boolean;
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
}

export function StudioLinkButton({
  href,
  external = false,
  tone = 'primary',
  variantOverride,
  size = 'md',
  magnetic = false,
  withArrow = false,
  children,
  className,
  ariaLabel,
}: StudioLinkButtonProps) {
  const { tokens } = useTheme();
  const cmsVariant = variantOverride ?? tokens.buttonVariant;
  const mag = useRestrainedMagnetic(magnetic);
  const classes = cn(
    'group inline-flex items-center justify-center font-medium transition-colors select-none',
    resolveVariantClasses(tone, cmsVariant, size),
    className,
  );

  const content = (
    <>
      <span>{children}</span>
      {withArrow ? (
        <ArrowUpRight
          aria-hidden="true"
          className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none"
        />
      ) : null}
    </>
  );

  if (external) {
    return (
      <a
        ref={(node) => {
          mag.ref.current = node;
        }}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={ariaLabel}
        onPointerMove={mag.onPointerMove}
        onPointerLeave={mag.onPointerLeave}
        style={mag.style}
        className={classes}
      >
        {content}
      </a>
    );
  }

  return (
    <Link
      ref={(node) => {
        mag.ref.current = node;
      }}
      href={href}
      aria-label={ariaLabel}
      onPointerMove={mag.onPointerMove}
      onPointerLeave={mag.onPointerLeave}
      style={mag.style}
      className={classes}
    >
      {content}
    </Link>
  );
}
