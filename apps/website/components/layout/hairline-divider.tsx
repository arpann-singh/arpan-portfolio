'use client';

import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';

export interface HairlineDividerProps {
  /** Renders subtle `+` architectural registration marks at both ends when true. */
  marks?: boolean | undefined;
  label?: string | undefined;
  /** Section index (e.g. "01") */
  index?: string | undefined;
  /** Section eyebrow label */
  eyebrow?: string | null | undefined;
  /** Visual variant: 'architectural' (crisp, prominent Swiss borders with ticks), 'technical' (with coordinate marks), or 'minimal' */
  variant?: 'architectural' | 'technical' | 'minimal' | undefined;
  /** Optional architectural coordinate hint on the far right */
  coordinates?: string | undefined;
  /** Enable scroll-linked progress laser fill */
  withScrollProgress?: boolean | undefined;
  /** Enable calibrated drafting ruler notches */
  withRulerTicks?: boolean | undefined;
  className?: string | undefined;
}

export function HairlineDivider({
  marks = true,
  label,
  index,
  eyebrow,
  coordinates,
  withScrollProgress = true,
  withRulerTicks = true,
  className,
}: HairlineDividerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [mousePos, setMousePos] = useState<{ x: number; active: boolean }>({ x: 0, active: false });
  const [liveTimeString, setLiveTimeString] = useState('19:07 IST');

  const displayLabel =
    label ||
    (index
      ? `SEC // ${index}${eyebrow ? ` · ${eyebrow}` : ''}`
      : eyebrow
      ? `SEC · ${eyebrow}`
      : undefined);

  // IntersectionObserver for center-outward stroke drawing animation
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Real-time live studio telemetry clock (Bhilai / IST)
  useEffect(() => {
    const updateTime = () => {
      try {
        const now = new Date();
        const timePart = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }).format(now);
        setLiveTimeString(`${timePart} IST`);
      } catch {
        setLiveTimeString('19:07 IST');
      }
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Scroll-linked progress laser tracker
  useEffect(() => {
    if (!withScrollProgress) return;

    const handleScroll = () => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const windowHeight = window.innerHeight;

      // Calculate progress of section traversal: 0 when entering bottom, 1 when exiting top
      const progress = Math.min(1, Math.max(0, (windowHeight - rect.top) / (windowHeight + 400)));
      setScrollProgress(progress);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [withScrollProgress]);

  // Magnetic proximity illumination
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePos({ x: e.clientX - rect.left, active: true });
  };

  const handleMouseLeave = () => {
    setMousePos((prev) => ({ ...prev, active: false }));
  };

  if (!marks && !displayLabel) {
    return (
      <div
        role="separator"
        className={cn(
          'relative w-full my-6 flex items-center justify-between pointer-events-none select-none',
          className
        )}
      >
        <span className="h-px w-full bg-hairline/80 dark:bg-white/20" />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      role="separator"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={cn(
        'group/divider relative flex items-center gap-2 sm:gap-4 w-full select-none text-ink-muted my-6 sm:my-10 transition-all duration-700 ease-out',
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-30 translate-y-2',
        className
      )}
    >
      {/* Magnetic Proximity Glow Halo */}
      {mousePos.active && (
        <div
          className="pointer-events-none absolute -inset-y-4 -inset-x-2 transition-opacity duration-150"
          style={{
            background: `radial-gradient(120px circle at ${mousePos.x}px 50%, color-mix(in oklab, var(--studio-color-accent) 30%, transparent), transparent 70%)`,
          }}
        />
      )}

      {/* Left Registration Mark / Corner Bracket */}
      {marks ? (
        <div
          className={cn(
            'flex items-center gap-1.5 shrink-0 text-ink/70 dark:text-neutral-400 font-mono text-[11px] font-semibold transition-transform duration-500 ease-spring',
            isVisible ? 'scale-100' : 'scale-50'
          )}
        >
          <span aria-hidden="true" className="leading-none text-accent font-bold">
            +
          </span>
          <span className="hidden xl:inline text-[9px] tracking-widest text-ink-muted/60 dark:text-neutral-500 uppercase">
            [SYS // {index || '01'}]
          </span>
        </div>
      ) : null}

      {/* Primary Left Hairline with Calibrated Swiss Ruler Notches */}
      <div className="relative h-px flex-1 bg-hairline/90 dark:bg-white/20 overflow-visible transition-colors">
        {/* Animated Stroke Drawing from Center Outwards */}
        <div
          className={cn(
            'absolute inset-0 bg-hairline origin-center transition-transform duration-1000 ease-out',
            isVisible ? 'scale-x-100' : 'scale-x-0'
          )}
        />

        {/* Scroll Progress Laser Track */}
        {withScrollProgress && (
          <div
            className="absolute top-0 left-0 h-[2px] -translate-y-1/2 bg-gradient-to-r from-transparent via-accent to-accent-coral shadow-[0_0_8px_var(--studio-color-accent)] transition-all duration-100 ease-linear pointer-events-none"
            style={{ width: `${Math.round(scrollProgress * 100)}%` }}
          />
        )}

        {/* Calibrated Ruler / Tick Notches (|···|···|) */}
        {withRulerTicks && (
          <div className="absolute inset-x-0 -top-1.5 flex justify-between pointer-events-none opacity-40 group-hover/divider:opacity-80 transition-opacity">
            {[...Array(12)].map((_, i) => (
              <span
                key={i}
                className={cn(
                  'w-px bg-hairline dark:bg-white/40 block',
                  i % 3 === 0 ? 'h-3 -top-0.5' : 'h-1.5'
                )}
              />
            ))}
          </div>
        )}
      </div>

      {/* Technical Center Section Pill Badge with Pulse Beacon */}
      {displayLabel ? (
        <div
          className={cn(
            'shrink-0 flex items-center gap-2 px-3.5 py-1 rounded-full border border-hairline/90 dark:border-white/15 bg-surface/90 dark:bg-neutral-900/90 shadow-xs backdrop-blur-md transition-all duration-500 ease-spring',
            isVisible ? 'scale-100' : 'scale-75'
          )}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" aria-hidden="true" />
          <span className="studio-type-mono text-[10px] sm:text-[11px] font-semibold tracking-[0.18em] uppercase text-ink dark:text-neutral-200">
            {displayLabel}
          </span>
        </div>
      ) : null}

      {/* Primary Right Hairline with Calibrated Swiss Ruler Notches */}
      <div className="relative h-px flex-1 bg-hairline/90 dark:bg-white/20 overflow-visible transition-colors">
        <div
          className={cn(
            'absolute inset-0 bg-hairline origin-center transition-transform duration-1000 ease-out',
            isVisible ? 'scale-x-100' : 'scale-x-0'
          )}
        />

        {withScrollProgress && (
          <div
            className="absolute top-0 right-0 h-[2px] -translate-y-1/2 bg-gradient-to-l from-transparent via-accent to-accent-coral shadow-[0_0_8px_var(--studio-color-accent)] transition-all duration-100 ease-linear pointer-events-none"
            style={{ width: `${Math.round(scrollProgress * 100)}%` }}
          />
        )}

        {withRulerTicks && (
          <div className="absolute inset-x-0 -top-1.5 flex justify-between pointer-events-none opacity-40 group-hover/divider:opacity-80 transition-opacity">
            {[...Array(12)].map((_, i) => (
              <span
                key={i}
                className={cn(
                  'w-px bg-hairline dark:bg-white/40 block',
                  i % 3 === 0 ? 'h-3 -top-0.5' : 'h-1.5'
                )}
              />
            ))}
          </div>
        )}
      </div>

      {/* Right Studio Telemetry Coordinates & Registration Cross */}
      {marks ? (
        <div
          className={cn(
            'flex items-center gap-2 shrink-0 text-ink/70 dark:text-neutral-400 font-mono text-[11px] font-semibold transition-transform duration-500 ease-spring',
            isVisible ? 'scale-100' : 'scale-50'
          )}
        >
          {/* Live Studio Telemetry Coordinates (Bhilai HQ + Real-Time Clock) */}
          <span className="hidden md:inline text-[9px] tracking-wider text-ink-muted/70 dark:text-neutral-400 uppercase font-mono">
            {coordinates || `[ 21.19° N // 81.38° E · BHILAI · ${liveTimeString} ]`}
          </span>
          <span aria-hidden="true" className="leading-none text-accent font-bold">
            +
          </span>
        </div>
      ) : null}
    </div>
  );
}
