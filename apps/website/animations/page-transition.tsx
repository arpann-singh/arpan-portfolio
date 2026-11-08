'use client';

import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { useMotionSettings } from '@/hooks/use-motion-settings';

export interface PageTransitionShellProps {
  children: ReactNode;
}

/**
 * Route entrance choreography wired through `app/template.tsx` so every App Router
 * navigation honours the CMS `pageTransition` preset (`none`, `fade`, `curtain`, `clip-reveal`)
 * without intercepting links, breaking browser history or delaying click responsiveness.
 */
export function PageTransitionShell({ children }: PageTransitionShellProps) {
  const { pageTransition } = useMotionSettings();

  if (pageTransition.id === 'none' || pageTransition.durationSec === 0) {
    return <>{children}</>;
  }

  if (pageTransition.id === 'fade') {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: pageTransition.durationSec, ease: pageTransition.easing }}
      >
        {children}
      </motion.div>
    );
  }

  if (pageTransition.id === 'clip-reveal') {
    return (
      <motion.div
        initial={{ opacity: 0, clipPath: 'inset(0 0 8% 0)' }}
        animate={{ opacity: 1, clipPath: 'inset(0 0 0% 0)' }}
        transition={{ duration: pageTransition.durationSec, ease: pageTransition.easing }}
      >
        {children}
      </motion.div>
    );
  }

  // `curtain`: subtle non-blocking architectural wipe overlay + gentle content settle.
  return (
    <div className="relative">
      <motion.div
        aria-hidden="true"
        initial={{ scaleY: 1 }}
        animate={{ scaleY: 0 }}
        style={{ transformOrigin: 'top center' }}
        transition={{ duration: pageTransition.durationSec, ease: pageTransition.easing }}
        className="pointer-events-none fixed inset-0 z-30 bg-surface-elevated border-b border-hairline"
      />
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: pageTransition.durationSec * 0.85,
          ease: pageTransition.easing,
        }}
      >
        {children}
      </motion.div>
    </div>
  );
}
