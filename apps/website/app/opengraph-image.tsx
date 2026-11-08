import { ImageResponse } from 'next/og';
import { STUDIO_DARK_COLORS } from '@studio/design-tokens';
import { loadSiteShell } from '@/lib/site-defaults';

export const alt = 'The Digital Creative Studio';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default async function OpenGraphImage() {
  const { profile, settings, designTokens } = await loadSiteShell();
  const palette = designTokens.colors.dark ?? STUDIO_DARK_COLORS;
  const studioTitle =
    profile.displayName.trim().length > 0 ? profile.displayName : settings.seo.siteName;

  return new ImageResponse(
    <div
      style={{
        height: '100%',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '64px',
        backgroundColor: palette.background,
        color: palette.textPrimary,
        border: `1px solid ${palette.border}`,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 20,
          letterSpacing: '0.16em',
          textTransform: 'uppercase',
          color: palette.textSecondary,
        }}
      >
        <span>{settings.hero.eyebrow}</span>
        <span style={{ color: palette.accent }}>THINK · DESIGN · CREATE</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '980px' }}>
        <div
          style={{
            fontSize: 72,
            fontWeight: 700,
            lineHeight: 1.02,
            letterSpacing: '-0.03em',
          }}
        >
          {studioTitle}
        </div>
        <div
          style={{
            fontSize: 30,
            lineHeight: 1.35,
            color: palette.textSecondary,
          }}
        >
          {profile.roleTitle}
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderTop: `1px solid ${palette.border}`,
          paddingTop: '24px',
          fontSize: 20,
          color: palette.textSecondary,
        }}
      >
        <span>{settings.seo.description.slice(0, 88)}</span>
        <span style={{ color: palette.accentSecondary }}>STUDIO</span>
      </div>
    </div>,
    size,
  );
}
