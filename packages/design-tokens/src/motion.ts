import type {
  AnimationIntensity,
  AnimationSettings,
  HeroAnimationPreset,
  PageTransitionPreset,
} from '@studio/shared-types';

export type CubicBezierTuple = readonly [number, number, number, number];

export const EASINGS = {
  /** Crisp architectural deceleration for entrances and reveals. */
  expoOut: [0.16, 1, 0.3, 1] as CubicBezierTuple,
  /** Balanced symmetric curve for layout shifts and route curtains. */
  quartInOut: [0.76, 0, 0.24, 1] as CubicBezierTuple,
  /** Subtle responsive hover easing. */
  swiftOut: [0.22, 1, 0.36, 1] as CubicBezierTuple,
} as const;

export interface MotionIntensityProfile {
  id: AnimationIntensity;
  /** Multiplier applied to base reveal durations. */
  durationScale: number;
  /** Vertical travel in px for masked/staggered entrances. */
  revealDistancePx: number;
  /** Stagger step in seconds between characters/words/items. */
  staggerStepSec: number;
  /** Parallax depth factor (`0` disables vertical offset). */
  parallaxFactor: number;
  /** Spring parameters for magnetic / interactive elements. */
  spring: { stiffness: number; damping: number; mass: number };
}

export const MOTION_INTENSITY_PROFILES: Record<AnimationIntensity, MotionIntensityProfile> = {
  subtle: {
    id: 'subtle',
    durationScale: 0.8,
    revealDistancePx: 14,
    staggerStepSec: 0.025,
    parallaxFactor: 0.06,
    spring: { stiffness: 320, damping: 32, mass: 0.9 },
  },
  balanced: {
    id: 'balanced',
    durationScale: 1,
    revealDistancePx: 26,
    staggerStepSec: 0.04,
    parallaxFactor: 0.12,
    spring: { stiffness: 260, damping: 26, mass: 1 },
  },
  expressive: {
    id: 'expressive',
    durationScale: 1.18,
    revealDistancePx: 40,
    staggerStepSec: 0.055,
    parallaxFactor: 0.18,
    spring: { stiffness: 210, damping: 22, mass: 1.05 },
  },
};

export interface PageTransitionSpec {
  id: PageTransitionPreset;
  /** Total duration in seconds — deliberately capped so navigation never feels sluggish. */
  durationSec: number;
  easing: CubicBezierTuple;
}

export const PAGE_TRANSITION_SPECS: Record<PageTransitionPreset, PageTransitionSpec> = {
  none: { id: 'none', durationSec: 0, easing: EASINGS.swiftOut },
  fade: { id: 'fade', durationSec: 0.28, easing: EASINGS.swiftOut },
  curtain: { id: 'curtain', durationSec: 0.52, easing: EASINGS.quartInOut },
  'clip-reveal': { id: 'clip-reveal', durationSec: 0.56, easing: EASINGS.expoOut },
};

export interface ResolvedMotionConfig {
  reducedMotion: boolean;
  threeDHeroEnabled: boolean;
  customCursorEnabled: boolean;
  parallaxEnabled: boolean;
  heroPreset: HeroAnimationPreset;
  pageTransition: PageTransitionSpec;
  revealDurationSec: number;
  revealDistancePx: number;
  staggerStepSec: number;
  parallaxFactor: number;
  spring: MotionIntensityProfile['spring'];
}

/**
 * Resolves CMS {@link AnimationSettings} combined with the visitor's `prefers-reduced-motion`
 * media query and touch-device capability into concrete, safe runtime parameters.
 */
export function resolveMotionConfig(
  settings: AnimationSettings,
  environment: { prefersReducedMotion: boolean; isCoarsePointer: boolean; webglAvailable: boolean },
): ResolvedMotionConfig {
  const profile = MOTION_INTENSITY_PROFILES[settings.intensity];

  if (environment.prefersReducedMotion) {
    const allowOpacity = settings.reducedMotionFallback === 'opacity-only';
    return {
      reducedMotion: true,
      threeDHeroEnabled: false,
      customCursorEnabled: false,
      parallaxEnabled: false,
      heroPreset: 'static',
      pageTransition: allowOpacity
        ? { id: 'fade', durationSec: 0.18, easing: EASINGS.swiftOut }
        : PAGE_TRANSITION_SPECS.none,
      revealDurationSec: allowOpacity ? 0.2 : 0,
      revealDistancePx: 0,
      staggerStepSec: 0,
      parallaxFactor: 0,
      spring: { stiffness: 500, damping: 50, mass: 1 },
    };
  }

  return {
    reducedMotion: false,
    threeDHeroEnabled: settings.threeDHero && environment.webglAvailable,
    customCursorEnabled: settings.customCursor && !environment.isCoarsePointer,
    parallaxEnabled: settings.parallax,
    heroPreset: settings.heroAnimation,
    pageTransition: PAGE_TRANSITION_SPECS[settings.pageTransition],
    revealDurationSec: Number((0.68 * profile.durationScale).toFixed(3)),
    revealDistancePx: profile.revealDistancePx,
    staggerStepSec: profile.staggerStepSec,
    parallaxFactor: settings.parallax ? profile.parallaxFactor : 0,
    spring: profile.spring,
  };
}
