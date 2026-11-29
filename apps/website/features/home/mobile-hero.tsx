'use client';

import Link from 'next/link';
import type { HeroSettings, ProfileContent } from '@studio/shared-types';
import { StudioLiveClock } from '@/components/navigation/studio-live-clock';
import { DisplayHeadline, PolaroidCard, StudioLinkButton } from '@/components/ui';

export interface MobileHeroProps {
  hero: HeroSettings;
  profile: ProfileContent;
}

const MOBILE_DISCIPLINES = [
  'BRAND ARCHITECTURE',
  'SWISS EDITORIAL',
  'REAL-TIME 3D',
  'BESPOKE TYPE',
] as const;

/**
 * Purpose-built Mobile & Tablet Hero Experience.
 * Engineered for smartphone viewports (360px–480px, up to tablet):
 * - Fluid, balanced typographic scaling (prevents awkward 4-line wrapping).
 * - Compact, non-wrapping status bar with live atelier clock.
 * - Tactile Polaroid photograph stage with 5-dot proficiency tool pills.
 * - Touch-engineered buttons & quick discipline tags.
 */
export function MobileHero({ hero, profile }: MobileHeroProps) {
  const creatorName = profile.displayName?.trim() || 'ARPANN SINGH';
  const creatorRole = profile.roleTitle || 'Art Director · Creative Technologist';
  const shortLocation =
    profile.location?.split(',')[0]?.split('/')[0]?.trim() || 'BHILAI';

  return (
    <div className="space-y-4 pt-1 pb-4">
      {/* 1. Mobile Status Strip: Single-line, No-overflow */}
      <div className="flex items-center justify-between gap-2 min-w-0">
        <div className="inline-flex items-center gap-1.5 min-w-0 flex-1 overflow-hidden rounded-full border border-hairline bg-surface/90 px-2.5 py-1.5 backdrop-blur-md studio-type-mono text-[10px] xs:text-[11px] text-ink/80 shadow-xs">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
          <span className="font-semibold text-ink uppercase tracking-wider truncate">
            {hero.availabilityText || 'AVAILABLE FOR COMMISSIONS'}
          </span>
          <span className="text-hairline shrink-0" aria-hidden="true">
            ·
          </span>
          <span className="uppercase tracking-wider text-ink/90 font-medium shrink-0 truncate max-w-[78px]">
            {shortLocation}
          </span>
        </div>

        <div className="inline-flex items-center px-2.5 py-1.5 rounded-full border border-hairline bg-surface/90 studio-type-mono text-[10px] uppercase text-ink/90 font-medium shrink-0 whitespace-nowrap shadow-xs">
          <StudioLiveClock />
        </div>
      </div>

      {/* 2. Monumental Headline: Balanced 2-line rhythm */}
      <div
        data-cms-field="settings.hero.headline"
        data-cms-type="text"
        data-cms-title="Mobile Hero Headline"
        data-cms-section="Hero"
        className="space-y-1 cursor-pointer"
      >
        <DisplayHeadline
          as="h1"
          size="h1"
          headline={hero.headline}
          emphasis={hero.emphasis}
          className="font-display text-[clamp(1.75rem,5.8vw,2.25rem)] font-bold text-ink tracking-tight uppercase leading-[1.04] text-balance"
        />
      </div>

      {/* 3. Central Mobile Polaroid Photo & 5-Dot Tool Pills */}
      <div
        data-cms-field="profile.portrait"
        data-cms-type="image"
        data-cms-title="Mobile Profile Portrait"
        data-cms-section="Profile"
        className="relative mx-auto w-full max-w-[320px] xs:max-w-[340px] sm:max-w-[360px] py-1 cursor-pointer"
      >
        {/* Warm Terracotta / Accent Geometric Sun Disk */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-2 -right-2 h-36 w-36 xs:h-44 xs:w-44 rounded-full opacity-70 blur-xs transition-all duration-500"
          style={{
            background: `radial-gradient(circle, var(--studio-color-accent) 0%, var(--studio-color-accent-secondary) 70%, transparent 100%)`,
          }}
        />

        <PolaroidCard
          imageUrl={profile.portrait?.url}
          imageAlt={creatorName}
          caption={creatorName}
          subcaption="SX-70 · 600 FILM"
          dateStamp="ED. 2026"
          showTools={true}
          allowColorToggle={true}
        />
      </div>

      {/* 4. Editorial Role & Statement: Compact & Readable */}
      <div className="space-y-1.5 text-center">
        <p
          data-cms-field="profile.roleTitle"
          data-cms-type="text"
          data-cms-title="Creator Role"
          data-cms-section="Profile"
          className="studio-type-mono text-[11px] sm:text-xs text-accent uppercase tracking-wider font-semibold"
        >
          {creatorRole}
        </p>
        <p
          data-cms-field="settings.hero.statement"
          data-cms-type="textarea"
          data-cms-title="Hero Statement"
          data-cms-section="Hero"
          className="font-sans text-ink/85 dark:text-ink/90 text-sm xs:text-base leading-relaxed text-pretty max-w-[38ch] mx-auto cursor-pointer"
        >
          {hero.statement}
        </p>
      </div>

      {/* 5. Touch-Optimized Action Buttons: Balanced 2-column Grid */}
      <div className="grid grid-cols-2 gap-2.5 pt-1">
        <div
          data-cms-field="settings.hero.primaryCta.label"
          data-cms-type="text"
          data-cms-title="Primary CTA Button"
          data-cms-section="Hero"
        >
          <StudioLinkButton
            href={hero.primaryCta.route}
            tone="primary"
            size="md"
            withArrow
            className="w-full justify-center text-center py-2.5 text-[11px] uppercase tracking-wider shadow-sm"
          >
            {hero.primaryCta.label}
          </StudioLinkButton>
        </div>

        {hero.secondaryCta ? (
          <div
            data-cms-field="settings.hero.secondaryCta.label"
            data-cms-type="text"
            data-cms-title="Secondary CTA Button"
            data-cms-section="Hero"
          >
            <StudioLinkButton
              href={hero.secondaryCta.route}
              tone="secondary"
              size="md"
              className="w-full justify-center text-center py-2.5 text-[11px] uppercase tracking-wider"
            >
              {hero.secondaryCta.label}
            </StudioLinkButton>
          </div>
        ) : null}
      </div>

      <div className="text-center pt-0.5">
        <Link
          href="/cv"
          className="inline-flex items-center gap-1 text-[11px] font-mono font-medium text-ink/75 hover:text-ink hover:underline underline-offset-4"
        >
          <span>Curriculum Vitae</span>
          <span aria-hidden="true">↗</span>
        </Link>
      </div>

      {/* 6. Quick Discipline Micro-Pills */}
      <div className="pt-2 border-t border-hairline/60">
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {MOBILE_DISCIPLINES.map((discipline) => (
            <span
              key={discipline}
              className="inline-flex items-center px-2.5 py-1 rounded-full border border-hairline bg-surface/80 studio-type-mono text-[9px] uppercase tracking-wider text-ink/80 font-medium shadow-xs"
            >
              {discipline}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
