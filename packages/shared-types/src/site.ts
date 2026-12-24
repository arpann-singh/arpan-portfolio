import type { DocumentId } from './common.js';
import type { ImageRef } from './media.js';

/* -------------------------------------------------------------------------- */
/*                                   Animation                                */
/* -------------------------------------------------------------------------- */

/**
 * The CMS selects from predefined, tested presets. It never ships arbitrary code or
 * raw easing/duration values to the website. Concrete values live in
 * `@studio/design-tokens` (motion presets).
 */
export const ANIMATION_INTENSITIES = ['subtle', 'balanced', 'expressive'] as const;
export type AnimationIntensity = (typeof ANIMATION_INTENSITIES)[number];

export const PAGE_TRANSITION_PRESETS = ['none', 'fade', 'curtain', 'clip-reveal'] as const;
export type PageTransitionPreset = (typeof PAGE_TRANSITION_PRESETS)[number];

export const HERO_ANIMATION_PRESETS = [
  'char-cascade',
  'line-mask',
  'word-stagger',
  'static',
] as const;
export type HeroAnimationPreset = (typeof HERO_ANIMATION_PRESETS)[number];

/** What visitors with `prefers-reduced-motion: reduce` get. */
export const REDUCED_MOTION_FALLBACKS = ['opacity-only', 'static'] as const;
export type ReducedMotionFallback = (typeof REDUCED_MOTION_FALLBACKS)[number];

export interface AnimationSettings {
  threeDHero: boolean;
  intensity: AnimationIntensity;
  customCursor: boolean;
  pageTransition: PageTransitionPreset;
  heroAnimation: HeroAnimationPreset;
  parallax: boolean;
  reducedMotionFallback: ReducedMotionFallback;
}

/* -------------------------------------------------------------------------- */
/*                                Website settings                            */
/* -------------------------------------------------------------------------- */

/** Public routes the CMS may link to. External links are modelled separately. */
export const SITE_ROUTES = [
  '/',
  '/work',
  '/graphic-design',
  '/photography',
  '/about',
  '/journal',
  '/music',
  '/arhym',
  '/contact',
] as const;
export type SiteRoute = (typeof SITE_ROUTES)[number];

export const HOME_SECTION_IDS = [
  'introduction',
  'disciplines',
  'selected-works',
  'graphic-design',
  'photography',
  'about',
  'skills',
  'contact-cta',
] as const;
export type HomeSectionId = (typeof HOME_SECTION_IDS)[number];

export interface HomeSection {
  id: HomeSectionId;
  visible: boolean;
  /** Null falls back to the website's built-in label for the section. */
  eyebrow: string | null;
  title: string | null;
  description: string | null;
}

export const HERO_VISUALS = ['sculpture-3d', 'artwork', 'typographic'] as const;
/** `sculpture-3d` always degrades to the static artwork / typographic composition when WebGL is unavailable. */
export type HeroVisual = (typeof HERO_VISUALS)[number];

export interface CallToAction {
  label: string;
  route: SiteRoute;
}

export interface HeroSettings {
  /** Mono label above the headline, e.g. "Creative / Studio". */
  eyebrow: string;
  headline: string;
  /** Substring of `headline` set in the editorial serif. Must occur in `headline`. */
  emphasis: string | null;
  statement: string;
  primaryCta: CallToAction;
  secondaryCta: CallToAction | null;
  visual: HeroVisual;
  artwork: ImageRef | null;
  dateStamp?: string | null | undefined;
  subcaption?: string | null | undefined;
  polaroidBadge?: string | null | undefined;
  availabilityText?: string | null | undefined;
  atelierEdition?: string | null | undefined;
  gridBadge?: string | null | undefined;
  headerAvailabilityBadge?: string | null | undefined;
}

export interface Discipline {
  id: string;
  title: string;
  description: string;
}

export interface FooterSettings {
  statement: string;
  copyrightName: string;
  showSocialLinks: boolean;
  colophon: string | null;
}

export interface ContactSettings {
  formEnabled: boolean;
  headline: string;
  collaborationCta: string;
  responseTimeNote: string | null;
}

export interface SeoDefaults {
  siteName: string;
  /** Must contain `%s`, e.g. "%s — Studio Name". */
  titleTemplate: string;
  description: string;
  ogImage: ImageRef | null;
  xHandle: string | null;
}

export interface ArhymDownloadSettings {
  androidUrl: string;
  windowsUrl: string;
  androidVersion?: string | null | undefined;
  windowsVersion?: string | null | undefined;
}

/** `website_settings/global` */
export interface WebsiteSettingsContent {
  hero: HeroSettings;
  disciplines: Discipline[];
  /** Array order is render order. Every {@link HomeSectionId} appears exactly once. */
  homeSections: HomeSection[];
  featuredProjectIds: DocumentId[];
  footer: FooterSettings;
  contact: ContactSettings;
  seo: SeoDefaults;
  animation: AnimationSettings;
  arhym?: ArhymDownloadSettings | undefined;
  elementOverrides?: Record<string, string> | undefined;
  adminPinHash?: string | null | undefined;
  adminPinSalt?: string | null | undefined;
}

/* -------------------------------------------------------------------------- */
/*                                   Navigation                               */
/* -------------------------------------------------------------------------- */

export type NavTarget = { kind: 'route'; route: SiteRoute } | { kind: 'external'; url: string };

export interface NavItem {
  id: string;
  label: string;
  target: NavTarget;
  visible: boolean;
}

/** `navigation/global` */
export interface NavigationContent {
  items: NavItem[];
  cta: CallToAction | null;
}
