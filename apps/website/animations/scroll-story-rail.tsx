'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useMotionSettings } from '@/hooks/use-motion-settings';
import { cn } from '@/lib/cn';

let scrollTriggerRegistered = false;
function ensureScrollTrigger() {
  if (!scrollTriggerRegistered && typeof window !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);
    scrollTriggerRegistered = true;
  }
}

export interface ScrollStoryRailProps {
  children: readonly ReactNode[];
  className?: string | undefined;
}

/**
 * Pinned horizontal storytelling showcase powered by GSAP `ScrollTrigger` on wide desktop
 * viewports (`>=1024px`) when motion is enabled. Degrades to a natural vertical/grid stack
 * on mobile, tablet and `prefers-reduced-motion` without hijacking global page scrolling.
 */
export function ScrollStoryRail({ children, className }: ScrollStoryRailProps) {
  const { reducedMotion } = useMotionSettings();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);

  const shouldPin = !reducedMotion && children.length >= 2;

  useEffect(() => {
    if (!shouldPin || !wrapperRef.current || !trackRef.current) {
      return;
    }

    ensureScrollTrigger();
    const mm = gsap.matchMedia();

    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const wrapper = wrapperRef.current;
      const track = trackRef.current;
      if (!wrapper || !track) {
        return;
      }

      const getDistance = () => Math.max(0, track.scrollWidth - wrapper.clientWidth);

      const tween = gsap.to(track, {
        x: () => -getDistance(),
        ease: 'none',
        scrollTrigger: {
          trigger: wrapper,
          start: 'top top+=96',
          end: () => `+=${getDistance()}`,
          pin: true,
          scrub: 0.5,
          invalidateOnRefresh: true,
          anticipatePin: 1,
        },
      });

      return () => {
        tween.scrollTrigger?.kill();
        tween.kill();
      };
    });

    return () => {
      mm.revert();
    };
  }, [shouldPin, children.length]);

  return (
    <div ref={wrapperRef} className={cn('overflow-hidden', className)}>
      <div
        ref={trackRef}
        className={cn(
          'grid grid-cols-1 md:grid-cols-2 gap-6',
          shouldPin && 'lg:flex lg:flex-nowrap lg:gap-8 lg:will-change-transform',
        )}
      >
        {children.map((child, idx) => (
          <div
            key={idx}
            className={cn('min-w-0', shouldPin && 'lg:w-[min(640px,54vw)] lg:shrink-0')}
          >
            {child}
          </div>
        ))}
      </div>
    </div>
  );
}
