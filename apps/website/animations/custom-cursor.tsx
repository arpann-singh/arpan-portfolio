'use client';

import { useEffect, useRef, useState } from 'react';
import { useMotionSettings } from '@/hooks/use-motion-settings';
import { cn } from '@/lib/cn';

/**
 * Fine-pointer desktop cursor follower driven by `requestAnimationFrame` + GPU `translate3d`.
 * Automatically unmounts on touch devices, when reduced motion is active, or when toggled
 * off in the CMS Animation Controls.
 *
 * Interactive cards/frames may set `data-cursor-label="VIEW"` to display contextual mono copy.
 */
export function CustomCursor() {
  const { customCursorEnabled, reducedMotion } = useMotionSettings();
  const enabled = customCursorEnabled && !reducedMotion;

  const cursorRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [activeLabel, setActiveLabel] = useState<string | null>(null);
  const [hoverInteractive, setHoverInteractive] = useState(false);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const target = { x: -100, y: -100 };
    const current = { x: -100, y: -100 };
    let rafId = 0;
    let initialized = false;

    const tick = () => {
      current.x += (target.x - current.x) * 0.24;
      current.y += (target.y - current.y) * 0.24;
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${current.x.toFixed(1)}px, ${current.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') {
        return;
      }
      target.x = event.clientX;
      target.y = event.clientY;
      if (!initialized) {
        current.x = event.clientX;
        current.y = event.clientY;
        initialized = true;
      }
      setVisible(true);
    };

    const onPointerOver = (event: PointerEvent) => {
      const el = event.target instanceof Element ? event.target : null;
      if (!el) {
        return;
      }
      const labeled = el.closest('[data-cursor-label]');
      const labelText = labeled?.getAttribute('data-cursor-label')?.trim() || null;
      setActiveLabel(labelText);

      const interactive = Boolean(
        labeled ||
        el.closest('a, button, [role="button"], [role="radio"], input, textarea, select'),
      );
      setHoverInteractive(interactive);
    };

    const onPointerLeaveWindow = () => {
      setVisible(false);
    };

    rafId = window.requestAnimationFrame(tick);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerover', onPointerOver, { passive: true });
    document.documentElement.addEventListener('mouseleave', onPointerLeaveWindow);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerover', onPointerOver);
      document.documentElement.removeEventListener('mouseleave', onPointerLeaveWindow);
    };
  }, [enabled]);

  if (!enabled) {
    return null;
  }

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className={cn(
        'pointer-events-none fixed top-0 left-0 z-[60] hidden lg:flex items-center justify-center transition-opacity duration-150 will-change-transform',
        visible ? 'opacity-100' : 'opacity-0',
      )}
    >
      <div
        className={cn(
          'flex items-center justify-center rounded-studio-pill border transition-all duration-200',
          activeLabel
            ? 'px-3 py-1.5 bg-ink text-canvas border-ink shadow-studio-elevated'
            : hoverInteractive
              ? 'h-8 w-8 border-accent bg-accent/15'
              : 'h-3 w-3 border-ink/70 bg-ink/30',
        )}
      >
        {activeLabel ? (
          <span className="studio-type-mono uppercase text-[10px] tracking-widest whitespace-nowrap">
            {activeLabel}
          </span>
        ) : null}
      </div>
    </div>
  );
}
