import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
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
  const [preference, setPreferenceState] = useState<ThemePreference>('dark');

  useEffect(() => {
    let active = true;
    SecureStore.getItemAsync(THEME_STORAGE_KEY)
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
    const md = buildMaterialRoles(resolvedMode, brand, chrome);
    // Legacy semantic colours are re-pointed at M3 tonal surfaces so every screen
    // built on `colors.*` picks up the Material You look automatically.
    const colors: SemanticColors = {
      ...brand,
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
