import type { ThemeMode, ThemePreference } from '@studio/shared-types';

export const THEME_STORAGE_KEY = 'studio:theme-preference';

export function parseThemePreference(raw: string | null | undefined): ThemePreference {
  if (raw === 'light' || raw === 'dark' || raw === 'system') {
    return raw;
  }
  return 'system';
}

export function resolveThemeMode(
  preference: ThemePreference,
  systemPrefersDark: boolean,
): ThemeMode {
  if (preference === 'light' || preference === 'dark') {
    return preference;
  }
  return systemPrefersDark ? 'dark' : 'light';
}

/**
 * Synchronous inline bootstrap executed in `<head>` prior to first paint so visitors
 * never see a flash of the wrong colour theme. Contains zero dynamic user input.
 */
export function buildThemeInitScriptSource(): string {
  return `(function(){try{var k=${JSON.stringify(THEME_STORAGE_KEY)};var s=localStorage.getItem(k);var p=(s==="light"||s==="dark"||s==="system")?s:"system";var d=window.matchMedia("(prefers-color-scheme: dark)").matches;var m=p==="system"?(d?"dark":"light"):p;var r=document.documentElement;r.dataset.theme=m;r.style.colorScheme=m;}catch(_e){}})();`;
}
