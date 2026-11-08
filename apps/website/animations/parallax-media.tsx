'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useMotionSettings } from '@/hooks/use-motion-settings';
import { cn } from '@/lib/cn';

let registered = false;
function ensureScrollTrigger() {
  if (!registered && typeof window !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);
    registered = true;
  }
}

export interface ParallaxMediaProps {
  children: ReactNode;
  className?: string | undefined;
}

/**
 * Subtle layered GPU parallax (`yPercent` + restrained scale settle) driven by GSAP
 * `ScrollTrigger` when CMS `parallax` is enabled and `prefers-reduced-motion` is off.
 */
export function ParallaxMedia({ children, className }: ParallaxMediaProps) {
  const { parallaxEnabled, parallaxFactor, reducedMotion } = useMotionSettings();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);

  const active = parallaxEnabled && !reducedMotion && parallaxFactor > 0;

  useEffect(() => {
    if (!active || !containerRef.current || !innerRef.current) {
      return;
    }

    ensureScrollTrigger();
    const travelPercent = Math.round(parallaxFactor * 60);

    const ctx = gsap.context(() => {
      gsap.fromTo(
        innerRef.current,
        { yPercent: -travelPercent, scale: 1.04 },
        {
          yPercent: travelPercent,
          scale: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: containerRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.6,
          },
        },
      );
    }, containerRef);

    return () => {
      ctx.revert();
    };
  }, [active, parallaxFactor]);

  return (
    <div ref={containerRef} className={cn('overflow-hidden rounded-studio-md', className)}>
      <div ref={innerRef} className={cn(active && 'will-change-transform')}>
        {children}
      </div>
    </div>
  );
}
