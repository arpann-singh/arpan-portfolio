import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { CustomCursor } from '@/animations/custom-cursor';
import { StudioMotionProvider } from '@/animations/motion-provider';
import { AnimatedStudioGrid } from '@/components/ui';
import { StudioBootReveal } from '@/components/ui/studio-boot-reveal';
import { DraftModeBanner } from '@/components/navigation/draft-mode-banner';
import { SiteFooter } from '@/components/navigation/site-footer';
import { SiteHeader } from '@/components/navigation/site-header';
import { SkipToContent } from '@/components/navigation/skip-to-content';
import { ThemeInitScript } from '@/components/theme/theme-init-script';
import { ThemeProvider } from '@/components/theme/theme-provider';
import { ThemeStyleSheet } from '@/components/theme/theme-style-sheet';
import { STUDIO_FONT_CLASSES } from '@/lib/fonts';
import { getPreviewSession } from '@/lib/portfolio-data';
import { getCanonicalSiteUrl } from '@/lib/seo';
import { loadSiteShell } from '@/lib/site-defaults';
import { VisualInspectorOverlay } from '@/components/visual-editor/visual-inspector-overlay';
import { StudioCliProvider, StudioCliMode } from '@/components/cli';
import {
  GlobalMusicMiniPlayer,
  GlobalMusicPlayerProvider,
} from '@/components/music/global-music-player-context';
import '@/styles/globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const preview = await getPreviewSession();
  const { settings } = await loadSiteShell(preview.previewToken);
  const siteUrl = getCanonicalSiteUrl();

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: settings.seo.siteName,
      template: settings.seo.titleTemplate,
    },
    description: settings.seo.description,
    openGraph: {
      type: 'website',
      siteName: settings.seo.siteName,
      title: settings.seo.siteName,
      description: settings.seo.description,
      ...(settings.seo.ogImage ? { images: [{ url: settings.seo.ogImage.url }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      ...(settings.seo.xHandle ? { creator: settings.seo.xHandle } : {}),
    },
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const preview = await getPreviewSession();
  const { profile, settings, navigation, designTokens } = await loadSiteShell(preview.previewToken);
  const displaySiteName =
    profile.displayName.trim().length > 0 ? profile.displayName : settings.seo.siteName;

  return (
    <html lang="en" className={STUDIO_FONT_CLASSES} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://i.ibb.co" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://i.ibb.co" />
        <ThemeInitScript />
        <ThemeStyleSheet tokens={designTokens} />
      </head>
      <body className="flex min-h-dvh flex-col bg-canvas text-ink antialiased">
        <ThemeProvider tokens={designTokens}>
          <StudioCliProvider>
            <GlobalMusicPlayerProvider>
              <StudioMotionProvider settings={settings.animation}>
                <SkipToContent />
                <StudioBootReveal />
                <AnimatedStudioGrid />
                {preview.enabled ? <DraftModeBanner /> : null}
                <SiteHeader
                  siteName={displaySiteName}
                  navigation={navigation}
                  availability={profile.availability}
                />
                <main id="main-content" className="relative z-1 flex-1 pb-24 sm:pb-28">
                  {children}
                </main>
                <SiteFooter
                  footer={settings.footer}
                  navigation={navigation}
                  socialLinks={profile.socialLinks}
                  publicEmail={profile.publicEmail}
                  availability={profile.availability}
                />
                <CustomCursor />
                <VisualInspectorOverlay initialOverrides={settings.elementOverrides} />
                <StudioCliMode />
                <GlobalMusicMiniPlayer />
              </StudioMotionProvider>
            </GlobalMusicPlayerProvider>
          </StudioCliProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
