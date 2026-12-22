'use client';

import type { HeroSettings, ProfileContent } from '@studio/shared-types';
import { ArtworkFrame } from '@/components/ui/artwork-frame';
import { PolaroidCard } from '@/components/ui';
import { cn } from '@/lib/cn';

export interface HeroVisualStageProps {
  hero: HeroSettings;
  profile?: ProfileContent | undefined;
  className?: string | undefined;
}

/**
 * Pure Polaroid Visual Stage:
 * Displays the creator's Polaroid photograph with authentic frosted archival tape,
 * square photo aperture, chin signature, and 5-dot proficiency tool pills directly below it.
 * Free from outer borders, tabs (3D/Poster/Type), or frame style switchers (Proof/Arch/Cover).
 */
export function HeroVisualStage({ hero, profile, className }: HeroVisualStageProps) {
  if (hero.visual === 'artwork' && hero.artwork) {
    return (
      <div className={cn('relative', className)} data-cursor-label="EXPLORE">
        <ArtworkFrame
          image={hero.artwork}
          aspect="4/5"
          priority
          sizes="(min-width: 1024px) 42vw, 100vw"
        />
      </div>
    );
  }

  return (
    <div className={cn('relative flex flex-col items-center justify-center w-full', className)}>
      <div className="editorial-window-frame w-full max-w-[380px]">
        <div className="editorial-window-bar">
          <div className="editorial-window-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <span className="studio-type-mono text-[10px] uppercase tracking-widest text-ink-muted">
            about me
          </span>
        </div>
        <div className="p-4 sm:p-5 flex justify-center bg-surface">
          <PolaroidCard
            imageUrl={profile?.portrait?.url}
            imageAlt={profile?.displayName || 'Arpann Singh'}
            caption={profile?.displayName || 'Arpann Singh'}
            subcaption="SX-70 · 600 FILM"
            dateStamp="ED. 2026"
            showTools={true}
            allowColorToggle={true}
          />
        </div>
      </div>
    </div>
  );
}
