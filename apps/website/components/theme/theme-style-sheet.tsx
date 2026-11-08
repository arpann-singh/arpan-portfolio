import type { DesignTokensContent } from '@studio/shared-types';
import { serializeDesignTokensStylesheet } from '@studio/design-tokens';
import { NEXT_FONT_VARIABLE_MAP } from '@/lib/fonts';

export interface ThemeStyleSheetProps {
  tokens: DesignTokensContent;
}

/**
 * Server Component rendering `--studio-*` CSS custom properties for both Dark and Light
 * modes directly into `<head>`. When an administrator publishes updated tokens in the CMS,
 * cache revalidation refreshes this tag on the server with zero client runtime overhead.
 */
export function ThemeStyleSheet({ tokens }: ThemeStyleSheetProps) {
  const css = serializeDesignTokensStylesheet(tokens, {
    fontVariables: NEXT_FONT_VARIABLE_MAP,
  });

  return <style id="studio-design-tokens">{css}</style>;
}
