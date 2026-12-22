import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform, useColorScheme } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {
  ADMIN_NATIVE_TYPE_SCALE,
  RADIUS_SCALES,
  SPACE_PX,
  STUDIO_DARK_COLORS,
  STUDIO_LIGHT_COLORS,
  THEME_CHROME,
  type SemanticColors,
  type ThemeChromeTokens,
  type ThemeMode,
  type ThemePreference,
} from '@/services/contracts';
import { MD_SHAPE, MD_TYPE, buildMaterialRoles, type MaterialRoles } from '@/services/material-theme';

const THEME_STORAGE_KEY = 'studio.cms.theme_preference';

export interface CmsThemeValue {
  preference: ThemePreference;
  resolvedMode: ThemeMode;
  /** Legacy semantic colours (re-pointed at M3 surface tones). */
  colors: SemanticColors;
  /** Untouched studio brand palette. */
  brand: SemanticColors;
  chrome: ThemeChromeTokens;
  /** Material 3 tonal colour roles. */
  md: MaterialRoles;
  shape: typeof MD_SHAPE;
  type: typeof MD_TYPE;
  radius: typeof RADIUS_SCALES.round.px;
  space: typeof SPACE_PX;
  typeScale: typeof ADMIN_NATIVE_TYPE_SCALE;
  setPreference: (next: ThemePreference) => void;
}

const CmsThemeContext = createContext<CmsThemeValue | null>(null);

export function CmsThemeProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>('light');

  useEffect(() => {
    let active = true;
    const readPref = async () => {
      if (Platform.OS === 'web') {
        try {
          const ls = (
            globalThis as unknown as { localStorage?: { getItem: (k: string) => string | null } }
          ).localStorage;
          return ls?.getItem(THEME_STORAGE_KEY) ?? null;
        } catch {
          return null;
        }
      }
      return SecureStore.getItemAsync(THEME_STORAGE_KEY);
    };
    readPref()
      .then((stored) => {
        if (!active) {
          return;
        }
        if (stored === 'light' || stored === 'dark' || stored === 'system') {
          setPreferenceState(stored);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    if (Platform.OS === 'web') {
      try {
        const ls = (
          globalThis as unknown as { localStorage?: { setItem: (k: string, v: string) => void } }
        ).localStorage;
        ls?.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // ignore
      }
      return;
    }
    SecureStore.setItemAsync(THEME_STORAGE_KEY, next).catch(() => undefined);
  }, []);

  const resolvedMode: ThemeMode = useMemo(() => {
    if (preference === 'system') {
      return systemScheme === 'light' ? 'light' : 'dark';
    }
    return preference;
  }, [preference, systemScheme]);

  const value = useMemo<CmsThemeValue>(() => {
    const brand = resolvedMode === 'dark' ? STUDIO_DARK_COLORS : STUDIO_LIGHT_COLORS;
    const chrome = THEME_CHROME[resolvedMode];
    const baseMd = buildMaterialRoles(resolvedMode, brand, chrome);
    const md: MaterialRoles =
      resolvedMode === 'light'
        ? {
            ...baseMd,
            primary: 'rgb(194, 123, 118)',
            primaryContainer: 'rgba(194, 123, 118, 0.16)',
            onPrimaryContainer: 'rgb(122, 58, 54)',
            surface: 'rgb(230, 225, 216)',
            surfaceContainerLowest: 'rgb(250, 246, 238)',
            surfaceContainerLow: 'rgb(246, 240, 230)',
            surfaceContainer: 'rgb(243, 236, 225)',
            surfaceContainerHigh: 'rgb(250, 245, 236)',
            surfaceContainerHighest: 'rgb(238, 232, 221)',
            onSurface: 'rgb(20, 20, 20)',
            onSurfaceVariant: 'rgb(67, 64, 59)',
            outline: 'rgba(20, 20, 20, 0.28)',
            outlineVariant: 'rgba(20, 20, 20, 0.14)',
          }
        : {
            ...baseMd,
            primary: 'rgb(217, 147, 142)',
            primaryContainer: 'rgba(217, 147, 142, 0.16)',
            onPrimaryContainer: 'rgb(245, 214, 211)',
          };
    const colors: SemanticColors = {
      ...brand,
      accent: md.primary,
      background: md.surface,
      surface: md.surfaceContainerLow,
      surfaceElevated: md.surfaceContainerHigh,
      border: md.outlineVariant,
    };
    return {
      preference,
      resolvedMode,
      colors,
      brand,
      chrome,
      md,
      shape: MD_SHAPE,
      type: MD_TYPE,
      radius: RADIUS_SCALES.round.px,
      space: SPACE_PX,
      typeScale: ADMIN_NATIVE_TYPE_SCALE,
      setPreference,
    };
  }, [preference, resolvedMode, setPreference]);

  return <CmsThemeContext.Provider value={value}>{children}</CmsThemeContext.Provider>;
}

export function useCmsTheme(): CmsThemeValue {
  const ctx = useContext(CmsThemeContext);
  if (!ctx) {
    throw new Error('useCmsTheme must be used inside <CmsThemeProvider>.');
  }
  return ctx;
}
