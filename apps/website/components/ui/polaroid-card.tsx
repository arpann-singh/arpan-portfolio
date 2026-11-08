'use client';

import { useState } from 'react';
import { Palette, Sparkles } from 'lucide-react';
import { cn } from '@/lib/cn';
import { TOOL_LOGOS } from './tool-logos';

export interface StudioToolItem {
  name: string;
  level: number; // 1 to 5
  category?: 'design' | 'code' | '3d' | 'motion' | 'photo' | 'tools';
}

/**
 * Curated daily instruments and creative engineering tools with 5-dot proficiency.
 */
export const DEFAULT_STUDIO_TOOLS: StudioToolItem[] = [
  { name: 'Figma', level: 5, category: 'design' },
  { name: 'Next.js', level: 5, category: 'code' },
  { name: 'TypeScript', level: 5, category: 'code' },
  { name: 'Tailwind CSS', level: 5, category: 'code' },
  { name: 'Blender 3D', level: 4, category: '3d' },
  { name: 'After Effects', level: 4, category: 'motion' },
  { name: 'Illustrator', level: 5, category: 'design' },
  { name: 'Photoshop', level: 5, category: 'photo' },
];

export interface ToolLevelPillProps {
  tool: StudioToolItem;
  maxDots?: number;
  className?: string;
}

/**
 * Individual tool pill displaying the official brand logo and theme-aware 5-dot proficiency indicator.
 */
export function ToolLevelPill({ tool, maxDots = 5, className }: ToolLevelPillProps) {
  const safeLevel = Math.max(0, Math.min(maxDots, tool.level));
  const Logo = TOOL_LOGOS[tool.name];

  return (
    <div
      className={cn(
        'group inline-flex items-center gap-2 sm:gap-2.5 rounded-full border border-hairline/80 bg-surface/80 hover:bg-surface-elevated hover:border-accent/60 px-2.5 sm:px-3 py-1.5 sm:py-2 shadow-xs backdrop-blur-xs transition-all duration-200 cursor-default select-none shrink-0 hover:scale-105',
        className,
      )}
      title={`${tool.name} — ${safeLevel} of ${maxDots}`}
      aria-label={`${tool.name}: ${safeLevel} out of ${maxDots} dots`}
    >
      {/* Official Brand Outline Logo (+5px larger for crisp visibility) */}
      {Logo ? (
        <>
          <Logo className="h-5 w-5 sm:h-[21px] sm:w-[21px] shrink-0 transition-transform duration-200 group-hover:scale-110" />
          <span className="sr-only">{tool.name}</span>
        </>
      ) : (
        <span className="studio-type-mono text-[10px] sm:text-xs font-semibold text-ink tracking-tight group-hover:text-accent transition-colors whitespace-nowrap">
          {tool.name}
        </span>
      )}

      {/* 5-dot level meter */}
      <div
        className="flex items-center gap-1 sm:gap-1.5"
        role="img"
        aria-label={`${tool.name}: ${safeLevel} out of ${maxDots} dots`}
      >
        {Array.from({ length: maxDots }).map((_, i) => {
          const isFilled = i < safeLevel;
          return (
            <span
              key={i}
              className={cn(
                'h-1.5 w-1.5 sm:h-[7px] sm:w-[7px] rounded-full transition-all duration-200 group-hover:scale-110',
                isFilled
                  ? 'bg-accent shadow-[0_0_6px_var(--studio-color-accent)]'
                  : 'bg-hairline/80 dark:bg-hairline/50',
              )}
            />
          );
        })}
      </div>
    </div>
  );
}

export interface PolaroidCardProps {
  imageUrl?: string | null | undefined;
  imageAlt?: string | undefined;
  caption?: string | undefined;
  subcaption?: string | undefined;
  dateStamp?: string | undefined;
  tools?: StudioToolItem[] | undefined;
  showTools?: boolean | undefined;
  allowColorToggle?: boolean | undefined;
  colorGrade?: 'noir' | 'duotone' | 'natural' | undefined;
  onColorGradeChange?: ((grade: 'noir' | 'duotone' | 'natural') => void) | undefined;
  className?: string | undefined;
}

/**
 * Authentic tactile Polaroid photograph card with paper texture, frosted studio tape,
 * archival chin signature, and interactive 5-dot tool pills below.
 */
export function PolaroidCard({
  imageUrl,
  imageAlt = 'Creator portrait',
  caption = 'Arpann Singh',
  subcaption = 'SX-70 · 600 FILM',
  dateStamp = 'ED. 2026',
  tools = DEFAULT_STUDIO_TOOLS,
  showTools = true,
  allowColorToggle = true,
  colorGrade: controlledColorGrade,
  onColorGradeChange,
  className,
}: PolaroidCardProps) {
  const [internalColorGrade, setInternalColorGrade] = useState<'noir' | 'duotone' | 'natural'>('noir');
  const activeColorGrade = controlledColorGrade ?? internalColorGrade;

  const cycleColorGrade = () => {
    const nextGrade =
      activeColorGrade === 'noir'
        ? 'duotone'
        : activeColorGrade === 'duotone'
          ? 'natural'
          : 'noir';

    if (onColorGradeChange) {
      onColorGradeChange(nextGrade);
    } else {
      setInternalColorGrade(nextGrade);
    }
  };

  const filterClass =
    activeColorGrade === 'noir'
      ? 'grayscale contrast-115 brightness-95'
      : activeColorGrade === 'duotone'
        ? 'grayscale contrast-110 brightness-95'
        : 'saturate-105 contrast-105 brightness-100';

  return (
    <div className={cn('flex flex-col items-center w-full', className)}>
      {/* 1. Tactical Polaroid Frame */}
      <div className="relative group/polaroid mx-auto w-full max-w-[240px] xs:max-w-[260px] sm:max-w-[290px] md:max-w-[310px] transition-transform duration-300 ease-out -rotate-1.5 hover:rotate-0 hover:scale-[1.02]">
        {/* Archival Frosted Studio Tape at Top */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 z-20 h-4 w-16 -rotate-1 rounded-[1px] border border-white/40 dark:border-white/10 bg-surface-elevated/80 dark:bg-surface/90 backdrop-blur-xs shadow-xs opacity-85"
        />

        {/* Ambient Backlight Glow behind Polaroid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 blur-2xl opacity-40 dark:opacity-60 transition-all duration-500"
          style={{
            background: `radial-gradient(circle 200px at 50% 45%, var(--studio-color-accent), transparent 75%)`,
          }}
        />

        {/* Polaroid Physical Paper Shell */}
        <div className="relative z-10 w-full overflow-hidden rounded-xl border border-hairline/80 bg-surface-elevated dark:bg-surface p-3 sm:p-3.5 pb-4 sm:pb-5 shadow-2xl flex flex-col justify-between">
          {/* Top Aperture Header / Quick Color Toggle */}
          {allowColorToggle ? (
            <div className="flex items-center justify-between pb-2 px-0.5 studio-type-mono text-[8px] uppercase text-ink-muted">
              <div className="flex items-center gap-1">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-cyan-500" />
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-rose-500" />
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-amber-400" />
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-ink" />
                <span
                  data-cms-field="settings.hero.polaroidBadge"
                  data-cms-type="text"
                  data-cms-title="Polaroid Header Badge"
                  data-cms-section="Hero"
                  className="ml-1 text-ink font-semibold"
                >
                  POLAROID
                </span>
              </div>

              <button
                type="button"
                onClick={cycleColorGrade}
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 bg-surface/80 hover:bg-surface border border-hairline/80 studio-type-mono text-[8px] uppercase text-ink hover:text-accent transition-colors cursor-pointer"
                title="Toggle Polaroid color grade"
              >
                <Palette className="h-2.5 w-2.5 text-accent" />
                <span>
                  {activeColorGrade === 'noir'
                    ? 'B&W'
                    : activeColorGrade === 'duotone'
                      ? 'Tint'
                      : 'Color'}
                </span>
              </button>
            </div>
          ) : null}

          {/* Square Photo Aperture Window */}
          <div
            data-cms-field="profile.portrait"
            data-cms-type="image"
            data-cms-title="Portrait Photograph (Polaroid)"
            data-cms-section="Profile"
            className="relative aspect-square w-full overflow-hidden rounded-sm border border-hairline/60 bg-canvas shadow-[inset_0_2px_4px_rgba(0,0,0,0.18)] cursor-pointer"
          >
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={imageAlt}
                className={cn(
                  'h-full w-full object-cover object-top transition-transform duration-700 group-hover/polaroid:scale-105',
                  filterClass,
                )}
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-surface p-4 text-center">
                <Sparkles className="h-8 w-8 text-accent animate-pulse" />
                <span className="mt-2 studio-type-mono text-[10px] text-ink-muted uppercase">
                  ATELIER PORTRAIT
                </span>
              </div>
            )}

            {/* Duotone Accent Screen Wash */}
            {activeColorGrade === 'duotone' && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 mix-blend-color opacity-25"
                style={{ backgroundColor: 'var(--studio-color-accent)' }}
              />
            )}

            {/* Glossy Sheen Overlay */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-transparent opacity-80"
            />

            {/* Micro Corner Crop Marks */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1.5 left-1.5 text-[8px] studio-type-mono text-ink-muted/60 select-none"
            >
              ⌜
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1.5 right-1.5 text-[8px] studio-type-mono text-ink-muted/60 select-none"
            >
              ⌝
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1.5 left-1.5 text-[8px] studio-type-mono text-ink-muted/60 select-none"
            >
              ⌞
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1.5 right-1.5 text-[8px] studio-type-mono text-ink-muted/60 select-none"
            >
              ⌟
            </span>
          </div>

          {/* Iconic Polaroid Chin (Deep Bottom Bezel with Studio Signature) */}
          <div className="pt-3 sm:pt-3.5 px-0.5 space-y-1">
            <div className="flex items-baseline justify-between gap-2">
              <p
                data-cms-field="profile.displayName"
                data-cms-type="text"
                data-cms-title="Creator Signature / Name"
                data-cms-section="Profile"
                className="font-editorial italic text-base sm:text-lg font-medium tracking-tight text-ink select-none cursor-pointer"
              >
                {caption}
              </p>
              <span
                data-cms-field="settings.hero.dateStamp"
                data-cms-type="text"
                data-cms-title="Archival Date Stamp"
                data-cms-section="Hero"
                className="studio-type-mono text-[9px] font-bold text-accent tracking-wider cursor-pointer"
              >
                {dateStamp}
              </span>
            </div>

            <div className="flex items-center justify-between border-t border-hairline/60 pt-1.5 studio-type-mono text-[8px] sm:text-[8.5px] uppercase text-ink-muted select-none">
              <span
                data-cms-field="settings.hero.subcaption"
                data-cms-type="text"
                data-cms-title="Film Aperture Label"
                data-cms-section="Hero"
                className="tracking-wider cursor-pointer"
              >
                {subcaption}
              </span>
              <span className="text-ink/80 font-medium">35MM · PRISM</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Tool Proficiency Pills Below the Polaroid */}
      {showTools && tools.length > 0 ? (
        <div className="w-full max-w-md pt-3.5 sm:pt-4 space-y-2">
          {/* Eyebrow Label */}
          <div className="flex items-center justify-center gap-1.5 sm:gap-2 studio-type-mono text-[8px] xs:text-[9px] sm:text-[10px] uppercase text-ink-muted tracking-wider whitespace-nowrap">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
            <span className="font-semibold text-ink">Instruments & Proficiency</span>
            <span className="text-ink-muted/40" aria-hidden="true">
              ·
            </span>
            <span>Max 5 Dots</span>
          </div>

          {/* Wrap Grid of Pills */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
            {tools.map((tool) => (
              <ToolLevelPill key={tool.name} tool={tool} maxDots={5} />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
