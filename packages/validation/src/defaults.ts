import { DEFAULT_DESIGN_TOKENS } from '@studio/design-tokens';
import {
  HOME_SECTION_IDS,
  type ContentCollection,
  type ContentCollectionMap,
  type NavigationContent,
  type ProfileContent,
  type SingletonKey,
  type SingletonMap,
  type WebsiteSettingsContent,
} from '@studio/shared-types';

/**
 * Honest, non-fabricated initial defaults.
 *
 * Per Section 15 of the specification, we never invent personal achievements, client names,
 * testimonials or employment history. Singletons ship with neutral studio structure ready
 * to be populated in the CMS.
 */

export const DEFAULT_PROFILE_DRAFT: ProfileContent = {
  displayName: '',
  roleTitle: 'UI/UX Designer, Graphic Designer & Creative Developer',
  shortBio: '',
  introduction: '',
  philosophy: null,
  professionalIdentity: null,
  portrait: null,
  location: null,
  publicEmail: null,
  availability: {
    status: 'available',
    message: null,
  },
  interests: [],
  socialLinks: [],
  resumeUrl: null,
};

export const DEFAULT_WEBSITE_SETTINGS_DRAFT: WebsiteSettingsContent = {
  hero: {
    eyebrow: 'CREATIVE / STUDIO',
    headline: 'DESIGNING IDEAS INTO DIGITAL EXPERIENCES.',
    emphasis: 'DIGITAL EXPERIENCES.',
    statement: 'An exploration of design, technology and visual storytelling.',
    primaryCta: { label: 'Selected Works', route: '/work' },
    secondaryCta: { label: 'Start a Conversation', route: '/contact' },
    visual: 'sculpture-3d',
    artwork: null,
  },
  disciplines: [
    {
      id: 'ui-ux',
      title: 'UI/UX & Product Design',
      description:
        'Research-backed interfaces, design systems and end-to-end digital product experiences.',
    },
    {
      id: 'graphic-design',
      title: 'Graphic & Brand Identity',
      description:
        'Editorial typography, visual identities, posters and art-directed print or digital campaigns.',
    },
    {
      id: 'creative-dev',
      title: 'Creative Development',
      description: 'Interactive web architecture, purposeful motion and real-time 3D compositions.',
    },
  ],
  homeSections: HOME_SECTION_IDS.map((id) => ({
    id,
    visible: true,
    eyebrow: null,
    title: null,
    description: null,
  })),
  featuredProjectIds: [],
  footer: {
    statement: 'Independent digital design & creative engineering studio.',
    copyrightName: 'Creative Studio',
    showSocialLinks: true,
    colophon: 'Typeset in Syne, Instrument Serif & Inter.',
  },
  contact: {
    formEnabled: true,
    headline: 'Let’s build something considered.',
    collaborationCta:
      'Available for select product design, identity and creative development collaborations.',
    responseTimeNote: null,
  },
  seo: {
    siteName: 'Creative Studio',
    titleTemplate: '%s — Creative Studio',
    description: 'Portfolio of UI/UX design, graphic design, photography and creative development.',
    ogImage: null,
    xHandle: null,
  },
  arhym: {
    androidUrl:
      'https://drive.google.com/file/d/1Gb95z5AOB7QqdwHlLiqiaZir34NkfrNV/view?usp=sharing',
    windowsUrl:
      'https://drive.google.com/file/d/1RdR0o4uZvFK8C1k1el9AZkGrRKEBKwfj/view?usp=drive_link',
    androidVersion: 'v2.4 · Android 8.0+',
    windowsVersion: 'v2.1 · Windows 10/11',
  },
  animation: {
    threeDHero: true,
    intensity: 'balanced',
    customCursor: true,
    pageTransition: 'curtain',
    heroAnimation: 'line-mask',
    parallax: true,
    reducedMotionFallback: 'opacity-only',
  },
};

export const DEFAULT_NAVIGATION_DRAFT: NavigationContent = {
  items: [
    { id: 'work', label: 'Work', target: { kind: 'route', route: '/work' }, visible: true },
    {
      id: 'graphic-design',
      label: 'Graphic Design',
      target: { kind: 'route', route: '/graphic-design' },
      visible: true,
    },
    {
      id: 'photography',
      label: 'Photography',
      target: { kind: 'route', route: '/photography' },
      visible: true,
    },
    { id: 'about', label: 'About', target: { kind: 'route', route: '/about' }, visible: true },
    {
      id: 'music',
      label: 'Music Universe',
      target: { kind: 'route', route: '/music' },
      visible: true,
    },
    {
      id: 'arhym',
      label: 'Arhym',
      target: { kind: 'route', route: '/arhym' },
      visible: true,
    },
    {
      id: 'scores',
      label: 'Scores',
      target: { kind: 'external', url: 'https://scores.arpan.page' },
      visible: true,
    },
    {
      id: 'journal',
      label: 'Journal',
      target: { kind: 'route', route: '/journal' },
      visible: false,
    },
  ],
  cta: { label: 'Contact', route: '/contact' },
};

export function createDefaultSingletonDraft<K extends SingletonKey>(key: K): SingletonMap[K] {
  const templates: SingletonMap = {
    profile: structuredClone(DEFAULT_PROFILE_DRAFT),
    website_settings: structuredClone(DEFAULT_WEBSITE_SETTINGS_DRAFT),
    design_tokens: structuredClone(DEFAULT_DESIGN_TOKENS),
    navigation: structuredClone(DEFAULT_NAVIGATION_DRAFT),
  };
  return templates[key];
}

export function createEmptyContentDraft<C extends ContentCollection>(
  collection: C,
): ContentCollectionMap[C] {
  const currentMonth = new Date().toISOString().slice(0, 7);
  const templates: ContentCollectionMap = {
    projects: {
      slug: '',
      title: '',
      subtitle: null,
      summary: '',
      categoryId: null,
      tags: [],
      coverImage: null,
      hoverImage: null,
      gallery: [],
      year: null,
      duration: null,
      role: null,
      tools: [],
      client: null,
      links: [],
      featured: false,
      layout: 'editorial',
      accent: 'purple',
      sections: [],
      nextProjectId: null,
      seo: { title: null, description: null, ogImage: null, noIndex: false },
    },
    project_categories: {
      slug: '',
      name: '',
      description: null,
      visible: true,
    },
    skills: {
      name: '',
      group: 'design',
      kind: 'skill',
      description: null,
    },
    experience: {
      role: '',
      organization: '',
      organizationUrl: null,
      location: null,
      employmentType: null,
      startDate: currentMonth,
      endDate: null,
      summary: null,
      highlights: [],
    },
    education: {
      institution: '',
      qualification: '',
      field: null,
      location: null,
      startDate: currentMonth,
      endDate: null,
      summary: null,
    },
    graphic_design: {
      slug: '',
      title: '',
      kind: 'poster',
      image: null,
      additionalImages: [],
      year: null,
      client: null,
      description: null,
      tools: [],
      featured: false,
      projectId: null,
    },
    photography: {
      title: null,
      caption: null,
      image: null,
      category: null,
      collectionId: null,
      location: null,
      takenOn: null,
      exif: {
        camera: null,
        lens: null,
        focalLength: null,
        aperture: null,
        shutterSpeed: null,
        iso: null,
      },
      featured: false,
    },
    photography_collections: {
      slug: '',
      title: '',
      description: null,
      coverImage: null,
      featured: false,
    },
    blog_posts: {
      slug: '',
      title: '',
      excerpt: '',
      coverImage: null,
      body: [],
      tags: [],
      seo: { title: null, description: null, ogImage: null, noIndex: false },
    },
  };
  return templates[collection];
}
