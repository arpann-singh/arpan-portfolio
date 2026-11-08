'use client';

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import type { AnimationSettings } from '@studio/shared-types';
import { resolveMotionConfig, type ResolvedMotionConfig } from '@studio/design-tokens';

const MotionSettingsContext = createContext<ResolvedMotionConfig | null>(null);

function detectWebglSupport(): boolean {
  if (typeof document === 'undefined') {
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl'),
    );
  } catch {
    return false;
  }
}

export interface StudioMotionProviderProps {
  settings: AnimationSettings;
  children: ReactNode;
}

export function StudioMotionProvider({ settings, children }: StudioMotionProviderProps) {
  const [env, setEnv] = useState({
    prefersReducedMotion: false,
    isCoarsePointer: false,
    webglAvailable: false,
  });

  useEffect(() => {
    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coarseQuery = window.matchMedia('(pointer: coarse)');
    const webgl = detectWebglSupport();

    const sync = () => {
      setEnv({
        prefersReducedMotion: reducedQuery.matches,
        isCoarsePointer: coarseQuery.matches,
        webglAvailable: webgl,
      });
    };

    sync();
    reducedQuery.addEventListener('change', sync);
    coarseQuery.addEventListener('change', sync);
    return () => {
      reducedQuery.removeEventListener('change', sync);
      coarseQuery.removeEventListener('change', sync);
    };
  }, []);

  const resolved = useMemo(() => resolveMotionConfig(settings, env), [settings, env]);

  return (
    <MotionSettingsContext.Provider value={resolved}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </MotionSettingsContext.Provider>
  );
}

export function useMotionSettings(): ResolvedMotionConfig {
  const ctx = useContext(MotionSettingsContext);
  if (!ctx) {
    throw new Error('useMotionSettings must be used within <StudioMotionProvider>.');
  }
  return ctx;
}
