import { buildThemeInitScriptSource } from '@/lib/theme';

/**
 * Pre-paint script placed inside `<head>` so `html[data-theme]` resolves synchronously
 * from `localStorage` / `prefers-color-scheme` before first render.
 */
export function ThemeInitScript() {
  return (
    <script
      id="studio-theme-init"
      // Static, deterministic bootstrap string containing zero user-controlled input.
      dangerouslySetInnerHTML={{ __html: buildThemeInitScriptSource() }}
    />
  );
}
