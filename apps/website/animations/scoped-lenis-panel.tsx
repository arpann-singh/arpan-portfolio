'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import Lenis from 'lenis';
import { useMotionSettings } from '@/hooks/use-motion-settings';
import { cn } from '@/lib/cn';

export interface ScopedLenisStripProps {
  children: ReactNode;
  ariaLabel: string;
  className?: string | undefined;
}

/**
 * Scoped horizontal Lenis strip used ONLY inside explicit carousel galleries on
 * non-reduced-motion desktop pointers — never hijacking global document scrolling.
 */
export function ScopedLenisStrip({ children, ariaLabel, className }: ScopedLenisStripProps) {
  const { reducedMotion, customCursorEnabled } = useMotionSettings();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (reducedMotion || !customCursorEnabled || !wrapperRef.current || !contentRef.current) {
      return;
    }

    const instance = new Lenis({
      wrapper: wrapperRef.current,
      content: contentRef.current,
      orientation: 'horizontal',
      gestureOrientation: 'horizontal',
      smoothWheel: true,
      lerp: 0.12,
    });

    let rafId = 0;
    const raf = (time: number) => {
      instance.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      instance.destroy();
    };
  }, [reducedMotion, customCursorEnabled]);

  return (
    <div
      ref={wrapperRef}
      role="region"
      aria-label={ariaLabel}
      tabIndex={0}
      className={cn('overflow-x-auto pb-4 focus:outline-none', className)}
    >
      <div ref={contentRef} className="inline-flex gap-5 min-w-full">
        {children}
      </div>
    </div>
  );
}
