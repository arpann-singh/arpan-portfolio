'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { DesignTokensContent, ThemeMode, ThemePreference } from '@studio/shared-types';
import { THEME_STORAGE_KEY, parseThemePreference, resolveThemeMode } from '@/lib/theme';

export interface ThemeContextValue {
  preference: ThemePreference;
  resolvedTheme: ThemeMode;
  tokens: DesignTokensContent;
  setPreference: (next: ThemePreference) => void;
  cycleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function applyDomTheme(mode: ThemeMode) {
  if (typeof document === 'undefined') {
    return;
  }
  const root = document.documentElement;
  root.dataset.theme = mode;
  root.style.colorScheme = mode;
}

export interface ThemeProviderProps {
  tokens: DesignTokensContent;
  children: ReactNode;
}

export function ThemeProvider({ tokens, children }: ThemeProviderProps) {
  const [preference, setPreferenceState] = useState<ThemePreference>('light');
  const [resolvedTheme, setResolvedTheme] = useState<ThemeMode>('light');

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const syncFromStorage = () => {
      let stored: string | null = null;
      try {
        stored = window.localStorage.getItem(THEME_STORAGE_KEY);
      } catch {
        stored = null;
      }
      const pref = stored ? parseThemePreference(stored) : 'light';
      const mode = resolveThemeMode(pref, media.matches);
      setPreferenceState(pref);
      setResolvedTheme(mode);
      applyDomTheme(mode);
    };

    syncFromStorage();

    const handleMediaChange = () => {
      setPreferenceState((currentPref) => {
        if (currentPref === 'system') {
          const nextMode = resolveThemeMode('system', media.matches);
          setResolvedTheme(nextMode);
          applyDomTheme(nextMode);
        }
        return currentPref;
      });
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY) {
        syncFromStorage();
      }
    };

    media.addEventListener('change', handleMediaChange);
    window.addEventListener('storage', handleStorage);
    return () => {
      media.removeEventListener('change', handleMediaChange);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const setPreference = useCallback((next: ThemePreference) => {
    const systemDark =
      typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const mode = resolveThemeMode(next, systemDark);
    setPreferenceState(next);
    setResolvedTheme(mode);
    applyDomTheme(mode);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage quota / private-mode errors gracefully.
    }
  }, []);

  const cycleTheme = useCallback(() => {
    const order: readonly ThemePreference[] = ['dark', 'light', 'system'];
    const currentIdx = order.indexOf(preference);
    const next = order[(currentIdx + 1) % order.length] ?? 'system';
    setPreference(next);
  }, [preference, setPreference]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      preference,
      resolvedTheme,
      tokens,
      setPreference,
      cycleTheme,
    }),
    [preference, resolvedTheme, tokens, setPreference, cycleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemeContext(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within <ThemeProvider>.');
  }
  return ctx;
}
