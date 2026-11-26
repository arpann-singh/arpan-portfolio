import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {
  Camera,
  Check,
  CheckCircle2,
  Compass,
  Crosshair,
  Filter,
  Image as ImageIcon,
  Layers,
  Monitor,
  Palette,
  RefreshCw,
  Save,
  Search,
  Sliders,
  Smartphone,
  Sparkles,
  Tablet,
  Type,
  Upload,
  X,
} from 'lucide-react-native';
import { useAdminRuntime } from '@/hooks/use-api-client';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useSingletonDocumentEditor } from '@/hooks/use-document-editor';
import { parseHexColor, THEME_PRESETS, type MediaAsset } from '@/services/contracts';
import {
  mediaAssetToImageRef,
  prepareImageForUpload,
  uploadPreparedMedia,
} from '@/services/media-upload';
import {
  BodyText,
  Chip,
  CmsButton,
  MonoLabel,
  SectionTitle,
  StatusPill,
  SurfaceCard,
} from '@/components/ui/CmsPrimitives';
import { ScreenScaffold } from '@/components/ui/FormControls';

type DeviceMode = 'desktop' | 'tablet' | 'mobile';

type TargetCategory =
  | 'all'
  | 'homepage'
  | 'polaroid'
  | 'about'
  | 'music'
  | 'sections'
  | 'contact'
  | 'theme';

interface InspectTarget {
  id: string;
  category: TargetCategory;
  categoryLabel: string;
  title: string;
  field: string;
  type: 'text' | 'textarea' | 'image' | 'color' | 'radius' | 'switch';
  singleton: 'website_settings' | 'profile' | 'design_tokens' | 'navigation';
  description: string;
  pageLocation: string;
  targetTag: string;
}

interface SelectedElement {
  field: string;
  type: 'text' | 'textarea' | 'image' | 'color' | 'radius' | 'switch';
  title: string;
  value: string;
  targetTag?: string | undefined;
  pageLocation?: string | undefined;
  description?: string | undefined;
}

const CATEGORY_TABS: readonly { key: TargetCategory; label: string }[] = [
  { key: 'all', label: 'All Elements' },
  { key: 'homepage', label: 'Homepage (/)' },
  { key: 'polaroid', label: 'Polaroid & Badges' },
  { key: 'about', label: 'About Me (/about)' },
  { key: 'music', label: 'Music Universe (/music)' },
  { key: 'sections', label: 'Sections Headings' },
  { key: 'contact', label: 'Contact & Footer' },
  { key: 'theme', label: 'Theme & Styling' },
];

const QUICK_INSPECT_TARGETS: readonly InspectTarget[] = [
  // Homepage Hero & Identity
  {
    id: 'hero-headline',
    category: 'homepage',
    categoryLabel: 'HERO',
    title: 'Hero Headline',
    field: 'settings.hero.headline',
    type: 'text',
    singleton: 'website_settings',
    description: 'Main display headline at top of homepage',
    pageLocation: 'PAGE: / (Hero)',
    targetTag: 'H1',
  },
  {
    id: 'hero-eyebrow',
    category: 'homepage',
    categoryLabel: 'HERO',
    title: 'Hero Eyebrow Tag',
    field: 'settings.hero.eyebrow',
    type: 'text',
    singleton: 'website_settings',
    description: 'Small tag above the main display headline',
    pageLocation: 'PAGE: / (Hero)',
    targetTag: 'SPAN',
  },
  {
    id: 'hero-emphasis',
    category: 'homepage',
    categoryLabel: 'HERO',
    title: 'Serif Italic Emphasis',
    field: 'settings.hero.emphasis',
    type: 'text',
    singleton: 'website_settings',
    description: 'Editorial italic serif phrase inside headline',
    pageLocation: 'PAGE: / (Hero)',
    targetTag: 'EM',
  },
  {
    id: 'hero-statement',
    category: 'homepage',
    categoryLabel: 'HERO',
    title: 'Hero Statement',
    field: 'settings.hero.statement',
    type: 'textarea',
    singleton: 'website_settings',
    description: 'Introduction paragraph under hero headline',
    pageLocation: 'PAGE: / (Hero)',
    targetTag: 'P',
  },
  {
    id: 'primary-cta',
    category: 'homepage',
    categoryLabel: 'HERO',
    title: 'Primary CTA Button',
    field: 'settings.hero.primaryCta.label',
    type: 'text',
    singleton: 'website_settings',
    description: 'Action button label ("Let’s Talk")',
    pageLocation: 'PAGE: / (Hero)',
    targetTag: 'BUTTON',
  },
  {
    id: 'secondary-cta',
    category: 'homepage',
    categoryLabel: 'HERO',
    title: 'Secondary CTA Button',
    field: 'settings.hero.secondaryCta.label',
    type: 'text',
    singleton: 'website_settings',
    description: 'Secondary button ("Start a Conversation")',
    pageLocation: 'PAGE: / (Hero)',
    targetTag: 'BUTTON',
  },
  {
    id: 'hero-artwork',
    category: 'homepage',
    categoryLabel: 'HERO',
    title: 'Hero Artwork Fallback',
    field: 'settings.hero.artwork',
    type: 'image',
    singleton: 'website_settings',
    description: 'Artwork image used when 3D WebGL is inactive',
    pageLocation: 'PAGE: / (Hero)',
    targetTag: 'IMG',
  },

  // Polaroid & Badges
  {
    id: 'polaroid-photo',
    category: 'polaroid',
    categoryLabel: 'POLAROID',
    title: 'Studio Portrait / Polaroid Photo',
    field: 'profile.portrait',
    type: 'image',
    singleton: 'profile',
    description: 'High-res studio headshot / avatar photograph',
    pageLocation: 'HERO & /about',
    targetTag: 'IMG',
  },
  {
    id: 'creator-name',
    category: 'polaroid',
    categoryLabel: 'POLAROID',
    title: 'Creator Signature / Name',
    field: 'profile.displayName',
    type: 'text',
    singleton: 'profile',
    description: 'Chin signature & top navigation wordmark',
    pageLocation: 'POLAROID & NAVBAR',
    targetTag: 'SPAN',
  },
  {
    id: 'date-stamp',
    category: 'polaroid',
    categoryLabel: 'POLAROID',
    title: 'Archival Date Stamp',
    field: 'settings.hero.dateStamp',
    type: 'text',
    singleton: 'website_settings',
    description: 'Polaroid date stamp (e.g. "ED. 2026")',
    pageLocation: 'HERO / POLAROID',
    targetTag: 'SPAN',
  },
  {
    id: 'film-tag',
    category: 'polaroid',
    categoryLabel: 'POLAROID',
    title: 'Film Aperture Label',
    field: 'settings.hero.subcaption',
    type: 'text',
    singleton: 'website_settings',
    description: 'Polaroid film tag ("SX-70 · 600 FILM")',
    pageLocation: 'HERO / POLAROID',
    targetTag: 'SPAN',
  },
  {
    id: 'polaroid-badge',
    category: 'polaroid',
    categoryLabel: 'POLAROID',
    title: 'Polaroid Header Badge',
    field: 'settings.hero.polaroidBadge',
    type: 'text',
    singleton: 'website_settings',
    description: 'Card top badge ("POLAROID")',
    pageLocation: 'HERO / POLAROID',
    targetTag: 'SPAN',
  },
  {
    id: 'availability-tag',
    category: 'polaroid',
    categoryLabel: 'POLAROID',
    title: 'Commission Availability Tag',
    field: 'settings.hero.availabilityText',
    type: 'text',
    singleton: 'website_settings',
    description: 'Status badge ("AVAILABLE FOR COMMISSIONS")',
    pageLocation: 'HERO / POLAROID',
    targetTag: 'SPAN',
  },
  {
    id: 'atelier-edition',
    category: 'polaroid',
    categoryLabel: 'POLAROID',
    title: 'Atelier Edition Badge',
    field: 'settings.hero.atelierEdition',
    type: 'text',
    singleton: 'website_settings',
    description: 'Editorial pill ("ATELIER ED. 2026")',
    pageLocation: 'HERO / POLAROID',
    targetTag: 'SPAN',
  },
  {
    id: 'grid-badge',
    category: 'polaroid',
    categoryLabel: 'POLAROID',
    title: 'Grid Design Style Badge',
    field: 'settings.hero.gridBadge',
    type: 'text',
    singleton: 'website_settings',
    description: 'Style pill ("12-COL SWISS")',
    pageLocation: 'HERO / POLAROID',
    targetTag: 'SPAN',
  },
  {
    id: 'header-availability',
    category: 'polaroid',
    categoryLabel: 'NAVBAR',
    title: 'Header Availability Badge',
    field: 'settings.hero.headerAvailabilityBadge',
    type: 'text',
    singleton: 'website_settings',
    description: 'Top header right badge ("Available")',
    pageLocation: 'TOP HEADER',
    targetTag: 'SPAN',
  },

  // About Me Page (/about)
  {
    id: 'profile-role',
    category: 'about',
    categoryLabel: 'ABOUT',
    title: 'Role & Studio Title',
    field: 'profile.roleTitle',
    type: 'text',
    singleton: 'profile',
    description: 'Professional subtitle on homepage & about',
    pageLocation: 'PAGE: /about & /',
    targetTag: 'H3',
  },
  {
    id: 'profile-shortbio',
    category: 'about',
    categoryLabel: 'ABOUT',
    title: 'Short Biography',
    field: 'profile.shortBio',
    type: 'textarea',
    singleton: 'profile',
    description: 'Short profile statement across website',
    pageLocation: 'PAGE: /about & /',
    targetTag: 'P',
  },
  {
    id: 'profile-intro',
    category: 'about',
    categoryLabel: 'ABOUT',
    title: 'Full Narrative Introduction',
    field: 'profile.introduction',
    type: 'textarea',
    singleton: 'profile',
    description: 'In-depth creative identity narrative',
    pageLocation: 'PAGE: /about',
    targetTag: 'ARTICLE',
  },
  {
    id: 'profile-philosophy',
    category: 'about',
    categoryLabel: 'ABOUT',
    title: 'Design Philosophy Quote',
    field: 'profile.philosophy',
    type: 'textarea',
    singleton: 'profile',
    description: 'Personal design philosophy quote',
    pageLocation: 'PAGE: /about',
    targetTag: 'BLOCKQUOTE',
  },
  {
    id: 'profile-email',
    category: 'about',
    categoryLabel: 'ABOUT',
    title: 'Studio Public Email',
    field: 'profile.publicEmail',
    type: 'text',
    singleton: 'profile',
    description: 'Direct contact email in footer & header',
    pageLocation: 'GLOBAL FOOTER & /contact',
    targetTag: 'A',
  },
  {
    id: 'profile-location',
    category: 'about',
    categoryLabel: 'ABOUT',
    title: 'Location & Region',
    field: 'profile.location',
    type: 'text',
    singleton: 'profile',
    description: 'Studio base (e.g. "NEW DELHI · GLOBAL")',
    pageLocation: 'PAGE: /about & /contact',
    targetTag: 'SPAN',
  },
  {
    id: 'profile-resume',
    category: 'about',
    categoryLabel: 'ABOUT',
    title: 'Resume / CV Download URL',
    field: 'profile.resumeUrl',
    type: 'text',
    singleton: 'profile',
    description: 'Direct download link for CV / Resume PDF',
    pageLocation: 'PAGE: /about & /cv',
    targetTag: 'A',
  },

  // Homepage Section Headings
  {
    id: 'sec-disciplines-title',
    category: 'sections',
    categoryLabel: 'SECTIONS',
    title: 'Disciplines Section Title',
    field: 'settings.homeSections.disciplines.title',
    type: 'text',
    singleton: 'website_settings',
    description: 'Title for creative disciplines section',
    pageLocation: 'PAGE: / (Disciplines)',
    targetTag: 'H2',
  },
  {
    id: 'sec-disciplines-eyebrow',
    category: 'sections',
    categoryLabel: 'SECTIONS',
    title: 'Disciplines Section Eyebrow',
    field: 'settings.homeSections.disciplines.eyebrow',
    type: 'text',
    singleton: 'website_settings',
    description: 'Eyebrow tag for creative disciplines',
    pageLocation: 'PAGE: / (Disciplines)',
    targetTag: 'SPAN',
  },
  {
    id: 'sec-works-title',
    category: 'sections',
    categoryLabel: 'SECTIONS',
    title: 'Selected Works Section Title',
    field: 'settings.homeSections.selected-works.title',
    type: 'text',
    singleton: 'website_settings',
    description: 'Title for selected works section',
    pageLocation: 'PAGE: / (Works)',
    targetTag: 'H2',
  },
  {
    id: 'sec-works-eyebrow',
    category: 'sections',
    categoryLabel: 'SECTIONS',
    title: 'Selected Works Section Eyebrow',
    field: 'settings.homeSections.selected-works.eyebrow',
    type: 'text',
    singleton: 'website_settings',
    description: 'Eyebrow tag for selected works section',
    pageLocation: 'PAGE: / (Works)',
    targetTag: 'SPAN',
  },
  {
    id: 'sec-graphic-title',
    category: 'sections',
    categoryLabel: 'SECTIONS',
    title: 'Graphic Design Section Title',
    field: 'settings.homeSections.graphic-design.title',
    type: 'text',
    singleton: 'website_settings',
    description: 'Title for graphic design showcase',
    pageLocation: 'PAGE: / (Graphic Design)',
    targetTag: 'H2',
  },
  {
    id: 'sec-photography-title',
    category: 'sections',
    categoryLabel: 'SECTIONS',
    title: 'Photography Section Title',
    field: 'settings.homeSections.photography.title',
    type: 'text',
    singleton: 'website_settings',
    description: 'Title for photography showcase',
    pageLocation: 'PAGE: / (Photography)',
    targetTag: 'H2',
  },
  {
    id: 'sec-skills-title',
    category: 'sections',
    categoryLabel: 'SECTIONS',
    title: 'Capabilities & Tools Title',
    field: 'settings.homeSections.skills.title',
    type: 'text',
    singleton: 'website_settings',
    description: 'Title for skills and instruments section',
    pageLocation: 'PAGE: / (Skills)',
    targetTag: 'H2',
  },
  {
    id: 'sec-contact-title',
    category: 'sections',
    categoryLabel: 'SECTIONS',
    title: 'Collaborate Section Title',
    field: 'settings.homeSections.contact-cta.title',
    type: 'text',
    singleton: 'website_settings',
    description: 'Title for collaboration initiation callout',
    pageLocation: 'PAGE: / (Contact CTA)',
    targetTag: 'H2',
  },

  // Contact & Footer
  {
    id: 'contact-headline',
    category: 'contact',
    categoryLabel: 'CONTACT',
    title: 'Contact Form Headline',
    field: 'settings.contact.headline',
    type: 'text',
    singleton: 'website_settings',
    description: 'Main invitation headline on contact page',
    pageLocation: 'PAGE: /contact',
    targetTag: 'H1',
  },
  {
    id: 'contact-cta',
    category: 'contact',
    categoryLabel: 'CONTACT',
    title: 'Collaboration Invitation Note',
    field: 'settings.contact.collaborationCta',
    type: 'textarea',
    singleton: 'website_settings',
    description: 'Services and partnership statement on contact page',
    pageLocation: 'PAGE: /contact',
    targetTag: 'P',
  },
  {
    id: 'contact-response',
    category: 'contact',
    categoryLabel: 'CONTACT',
    title: 'Response Time Guarantee',
    field: 'settings.contact.responseTimeNote',
    type: 'text',
    singleton: 'website_settings',
    description: 'Expected response time note for inquiries',
    pageLocation: 'PAGE: /contact',
    targetTag: 'SPAN',
  },
  {
    id: 'footer-statement',
    category: 'contact',
    categoryLabel: 'FOOTER',
    title: 'Footer Philosophy Statement',
    field: 'settings.footer.statement',
    type: 'textarea',
    singleton: 'website_settings',
    description: 'Footer studio signature statement',
    pageLocation: 'GLOBAL FOOTER',
    targetTag: 'P',
  },
  {
    id: 'footer-copyright',
    category: 'contact',
    categoryLabel: 'FOOTER',
    title: 'Copyright Owner Name',
    field: 'settings.footer.copyrightName',
    type: 'text',
    singleton: 'website_settings',
    description: 'Copyright signature in footer',
    pageLocation: 'GLOBAL FOOTER',
    targetTag: 'SPAN',
  },
  {
    id: 'footer-colophon',
    category: 'contact',
    categoryLabel: 'FOOTER',
    title: 'Colophon / Studio Note',
    field: 'settings.footer.colophon',
    type: 'text',
    singleton: 'website_settings',
    description: 'Typeset colophon note in bottom footer bar',
    pageLocation: 'GLOBAL FOOTER',
    targetTag: 'SPAN',
  },

  // Theme & Styling
  {
    id: 'theme-accent',
    category: 'theme',
    categoryLabel: 'THEME',
    title: 'Theme Accent Color',
    field: 'designTokens.colors.dark.accent',
    type: 'color',
    singleton: 'design_tokens',
    description: 'Gradients, focus rings & interactive highlights',
    pageLocation: 'GLOBAL STYLING',
    targetTag: 'TOKEN',
  },
  {
    id: 'theme-canvas',
    category: 'theme',
    categoryLabel: 'THEME',
    title: 'Canvas Background Color',
    field: 'designTokens.colors.dark.background',
    type: 'color',
    singleton: 'design_tokens',
    description: 'Dark mode main page background',
    pageLocation: 'GLOBAL STYLING',
    targetTag: 'TOKEN',
  },
  {
    id: 'theme-surface',
    category: 'theme',
    categoryLabel: 'THEME',
    title: 'Surface Card Color',
    field: 'designTokens.colors.dark.surface',
    type: 'color',
    singleton: 'design_tokens',
    description: 'Card and panel elevated background color',
    pageLocation: 'GLOBAL STYLING',
    targetTag: 'TOKEN',
  },
  {
    id: 'theme-radius',
    category: 'theme',
    categoryLabel: 'THEME',
    title: 'Corner Shapes & Radius',
    field: 'designTokens.radius',
    type: 'radius',
    singleton: 'design_tokens',
    description: 'Sharp (0px), Soft (16px), or Rounded pills',
    pageLocation: 'GLOBAL STYLING',
    targetTag: 'TOKEN',
  },
  {
    id: 'motion-3d',
    category: 'theme',
    categoryLabel: 'MOTION',
    title: '3D Kinetic Hero Sculpture',
    field: 'settings.animation.threeDHero',
    type: 'switch',
    singleton: 'website_settings',
    description: 'Enable real-time WebGL interactive sculpture',
    pageLocation: 'PAGE: / (Hero)',
    targetTag: 'CANVAS',
  },
  {
    id: 'motion-cursor',
    category: 'theme',
    categoryLabel: 'MOTION',
    title: 'Custom Desktop Cursor',
    field: 'settings.animation.customCursor',
    type: 'switch',
    singleton: 'website_settings',
    description: 'Interactive magnetic cursor with trailing physics',
    pageLocation: 'GLOBAL CHROME',
    targetTag: 'DIV',
  },
  // Music Universe (/music)
  {
    id: 'music-headline',
    category: 'music',
    categoryLabel: 'MUSIC UNIVERSE',
    title: 'Music Universe Hero Title',
    field: 'settings.music.headline',
    type: 'text',
    singleton: 'website_settings',
    description: 'Display headline on the /music dedicated page',
    pageLocation: 'PAGE: /music (Hero)',
    targetTag: 'H1',
  },
  {
    id: 'music-statement',
    category: 'music',
    categoryLabel: 'MUSIC UNIVERSE',
    title: 'Music Universe Editorial Statement',
    field: 'settings.music.statement',
    type: 'textarea',
    singleton: 'website_settings',
    description: 'Introductory sonic identity and telemetry statement on /music',
    pageLocation: 'PAGE: /music (Hero)',
    targetTag: 'P',
  },
  {
    id: 'music-archetype',
    category: 'music',
    categoryLabel: 'MUSIC UNIVERSE',
    title: 'Listening Personality Archetype Title',
    field: 'settings.music.archetypeName',
    type: 'text',
    singleton: 'website_settings',
    description: 'Primary listening personality archetype headline on /music',
    pageLocation: 'PAGE: /music (Personality)',
    targetTag: 'H3',
  },
];

export default function VisualStudioInspectorScreen(): React.JSX.Element {
  const { api } = useAdminRuntime();
  const { colors, chrome, md, radius, shape, space, type } = useCmsTheme();

  const [device, setDevice] = useState<DeviceMode>('desktop');
  const [inspectActive, setInspectActive] = useState(true);
  const [activeCategory, setActiveCategory] = useState<TargetCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEl, setSelectedEl] = useState<SelectedElement | null>(null);
  const [editValue, setEditValue] = useState('');
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);

  const iframeRef = useRef<any>(null);
  const lastUploadedAssetRef = useRef<MediaAsset | null>(null);

  const websiteUrl =
    process.env.EXPO_PUBLIC_WEBSITE_URL ?? 'http://localhost:3000';
  const iframeSrc = `${websiteUrl}?visual_edit=true&embed=true`;

  const settingsEditor = useSingletonDocumentEditor('website_settings');
  const profileEditor = useSingletonDocumentEditor('profile');
  const tokensEditor = useSingletonDocumentEditor('design_tokens');
  const navigationEditor = useSingletonDocumentEditor('navigation');

  // Filtered target list
  const filteredTargets = useMemo(() => {
    return QUICK_INSPECT_TARGETS.filter((target) => {
      const matchesCategory =
        activeCategory === 'all' || target.category === activeCategory;
      const matchesSearch =
        searchQuery.trim().length === 0 ||
        target.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        target.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        target.pageLocation.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, searchQuery]);

  // PostMessage listener for web iframe communication
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof globalThis === 'undefined') {
      return;
    }

    const win = (globalThis as any).window;
    if (!win) {
      return;
    }

    const handleMessage = (event: any) => {
      const data = event.data;
      if (!data || typeof data !== 'object') {
        return;
      }

      if (data.type === 'CMS_ELEMENT_CLICKED' && data.payload) {
        const payload = data.payload as SelectedElement;
        setSelectedEl(payload);
        setEditValue(payload.value ?? '');
        setSaveStatus(null);
      }
    };

    win.addEventListener('message', handleMessage);
    return () => {
      win.removeEventListener('message', handleMessage);
    };
  }, []);

  // Dispatch live field updates into iframe for instant DOM feedback
  const sendUpdateToIframe = (field: string, val: any) => {
    if (Platform.OS !== 'web' || !iframeRef.current) {
      return;
    }
    try {
      iframeRef.current.contentWindow?.postMessage(
        {
          type: 'CMS_UPDATE_FIELD',
          payload: { field, value: val },
        },
        '*',
      );
    } catch {
      // ignore cross-origin errors
    }
  };

  // Toggle visual inspect mode in iframe
  const toggleInspectMode = () => {
    const next = !inspectActive;
    setInspectActive(next);
    if (Platform.OS === 'web' && iframeRef.current) {
      try {
        iframeRef.current.contentWindow?.postMessage(
          {
            type: 'CMS_SET_INSPECT_MODE',
            payload: { enabled: next },
          },
          '*',
        );
      } catch {
        // ignore
      }
    }
  };

  // Handle local text change
  const handleValueChange = (text: string) => {
    setEditValue(text);
    if (selectedEl) {
      sendUpdateToIframe(selectedEl.field, text);
    }
  };

  // Helper to extract active draft value for any target
  const getDraftValueForTarget = (target: InspectTarget): string => {
    const field = target.field;
    const clean = field.replace(/^settings\./, '');

    if (target.singleton === 'website_settings') {
      const draft = settingsEditor.draft;
      if (clean === 'hero.headline') return draft.hero.headline;
      if (clean === 'hero.eyebrow') return draft.hero.eyebrow;
      if (clean === 'hero.emphasis') return draft.hero.emphasis ?? '';
      if (clean === 'hero.statement') return draft.hero.statement;
      if (clean === 'hero.primaryCta.label') return draft.hero.primaryCta.label;
      if (clean === 'hero.secondaryCta.label') return draft.hero.secondaryCta?.label ?? '';
      if (clean === 'hero.artwork') return draft.hero.artwork?.url ?? '';
      if (clean === 'hero.dateStamp') return draft.hero.dateStamp ?? 'ED. 2026';
      if (clean === 'hero.subcaption') return draft.hero.subcaption ?? 'SX-70 · 600 FILM';
      if (clean === 'hero.polaroidBadge') return draft.hero.polaroidBadge ?? 'POLAROID';
      if (clean === 'hero.availabilityText') return draft.hero.availabilityText ?? 'AVAILABLE FOR COMMISSIONS';
      if (clean === 'hero.atelierEdition') return draft.hero.atelierEdition ?? 'ATELIER ED. 2026';
      if (clean === 'hero.gridBadge') return draft.hero.gridBadge ?? '12-COL SWISS';
      if (clean === 'hero.headerAvailabilityBadge') return draft.hero.headerAvailabilityBadge ?? 'Available';

      if (clean.startsWith('homeSections.')) {
        const parts = clean.split('.');
        const secId = parts[1];
        const prop = parts[2];
        const sec = draft.homeSections.find((s) => s.id === secId);
        if (sec) {
          if (prop === 'title') return sec.title ?? '';
          if (prop === 'eyebrow') return sec.eyebrow ?? '';
          if (prop === 'description') return sec.description ?? '';
        }
      }

      if (clean === 'contact.headline') return draft.contact.headline;
      if (clean === 'contact.collaborationCta') return draft.contact.collaborationCta;
      if (clean === 'contact.responseTimeNote') return draft.contact.responseTimeNote ?? '';
      if (clean === 'footer.statement') return draft.footer.statement;
      if (clean === 'footer.copyrightName') return draft.footer.copyrightName;
      if (clean === 'footer.colophon') return draft.footer.colophon ?? '';
      if (clean === 'animation.threeDHero') return String(draft.animation.threeDHero);
      if (clean === 'animation.customCursor') return String(draft.animation.customCursor);
      if (clean === 'music.headline') {
        return draft.elementOverrides?.[field] ?? 'MY MUSIC universe.';
      }
      if (clean === 'music.statement') {
        return (
          draft.elementOverrides?.[field] ??
          'Code and rhythm share the same mathematical architecture. Explore my real-time listening telemetry across time horizons.'
        );
      }
      if (clean === 'music.archetypeName') {
        return draft.elementOverrides?.[field] ?? 'The Nocturnal Sonic Architect';
      }
      if (draft.elementOverrides?.[field]) {
        return draft.elementOverrides[field] ?? '';
      }
    } else if (target.singleton === 'profile') {
      const draft = profileEditor.draft;
      if (field === 'profile.displayName') return draft.displayName;
      if (field === 'profile.roleTitle') return draft.roleTitle;
      if (field === 'profile.shortBio') return draft.shortBio;
      if (field === 'profile.introduction') return draft.introduction;
      if (field === 'profile.philosophy') return draft.philosophy ?? '';
      if (field === 'profile.location') return draft.location ?? '';
      if (field === 'profile.publicEmail') return draft.publicEmail ?? '';
      if (field === 'profile.portrait') return draft.portrait?.url ?? '';
      if (field === 'profile.resumeUrl') return draft.resumeUrl ?? '';
    } else if (target.singleton === 'design_tokens') {
      const draft = tokensEditor.draft;
      if (field === 'designTokens.colors.dark.accent') return draft.colors.dark.accent;
      if (field === 'designTokens.colors.dark.background') return draft.colors.dark.background;
      if (field === 'designTokens.colors.dark.surface') return draft.colors.dark.surface;
      if (field === 'designTokens.radius') return draft.radius;
    } else if (target.singleton === 'navigation') {
      const draft = navigationEditor.draft;
      if (field === 'navigation.cta.label') return draft.cta?.label ?? '';
    }

    return '';
  };

  // Pick target from list
  const handleSelectQuickTarget = (target: InspectTarget) => {
    const currentVal = getDraftValueForTarget(target);

    const selected: SelectedElement = {
      field: target.field,
      type: target.type,
      title: target.title,
      value: currentVal,
      targetTag: target.targetTag,
      pageLocation: target.pageLocation,
      description: target.description,
    };
    setSelectedEl(selected);
    setEditValue(currentVal);
    setSaveStatus(null);
  };

  // Upload image via ImgBB or device library
  const handleUploadImage = async () => {
    try {
      setIsUploading(true);
      setSaveStatus(null);
      const pickerResult = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.9,
        base64: true,
      });

      if (pickerResult.canceled || !pickerResult.assets[0]) {
        setIsUploading(false);
        return;
      }

      const asset = pickerResult.assets[0];
      const targetField = selectedEl?.field ?? 'profile.portrait';
      const isProfileTarget = targetField === 'profile.portrait';

      // Primary path: upload directly via the authenticated E2EE Admin API -> ImgBB + Firestore
      try {
        const prepared = await prepareImageForUpload(asset);
        const uploadedAsset = await uploadPreparedMedia(api, prepared, {
          alt: selectedEl?.title || (isProfileTarget ? 'Studio Portrait' : 'Hero Artwork'),
          caption: null,
          category: isProfileTarget ? 'profile' : 'site',
          tags: ['inspector'],
          replaceMediaId: isProfileTarget
            ? (profileEditor.draft.portrait?.mediaId ?? null)
            : (settingsEditor.draft.hero.artwork?.mediaId ?? null),
        });

        lastUploadedAssetRef.current = uploadedAsset;
        const remoteUrl = uploadedAsset.displayUrl;
        setEditValue(remoteUrl);
        if (selectedEl) {
          sendUpdateToIframe(selectedEl.field, remoteUrl);
          const imageRef = mediaAssetToImageRef(uploadedAsset);
          if (isProfileTarget) {
            profileEditor.updateField((prev) => ({
              ...prev,
              portrait: imageRef,
            }));
            await profileEditor.publish(`Visual Studio: Updated ${selectedEl.title}`);
          } else if (
            targetField === 'hero.artwork' ||
            targetField === 'settings.hero.artwork'
          ) {
            settingsEditor.updateField((prev) => ({
              ...prev,
              hero: {
                ...prev.hero,
                artwork: imageRef,
              },
            }));
            await settingsEditor.publish(`Visual Studio: Updated ${selectedEl.title}`);
          }
          setSaveStatus(
            `✅ Uploaded to ImgBB and published "${selectedEl.title}" live to Firestore!`,
          );
        }
        return;
      } catch {
        // Fallback to website visual-edit upload route if needed
      }

      if (asset.base64) {
        try {
          const res = await fetch(`${websiteUrl}/api/visual-edit/upload`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              base64: asset.base64,
              name: asset.fileName ?? 'visual-upload.jpg',
              category: isProfileTarget ? 'profile' : 'site',
              alt: selectedEl?.title || 'Studio Image',
            }),
          });

          if (res.ok) {
            const data = await res.json();
            if (data.url) {
              if (data.asset) {
                lastUploadedAssetRef.current = data.asset as MediaAsset;
              }
              setEditValue(data.url);
              if (selectedEl) {
                sendUpdateToIframe(selectedEl.field, data.url);
              }
              return;
            }
          }
        } catch {
          // ignore
        }
      }

      setSaveStatus(
        'Upload failed: Could not reach the studio ImgBB API. Check backend connection in Diagnostics.',
      );
    } catch (err: any) {
      setSaveStatus(`Upload Error: ${err.message ?? 'Unknown'}`);
    } finally {
      setIsUploading(false);
    }
  };

  // Save to Firestore and publish to live website
  const handleSaveAndPublish = async () => {
    if (!selectedEl) return;
    try {
      setIsSaving(true);
      setSaveStatus(null);

      const field = selectedEl.field;

      if (field.startsWith('hero.') || field.startsWith('settings.')) {
        const cleanField = field.replace(/^settings\./, '');
        settingsEditor.updateField((prev) => {
          const next = { ...prev };
          if (cleanField.startsWith('hero.')) {
            const nextHero = { ...next.hero };
            if (cleanField === 'hero.headline') nextHero.headline = editValue;
            if (cleanField === 'hero.eyebrow') nextHero.eyebrow = editValue;
            if (cleanField === 'hero.emphasis') nextHero.emphasis = editValue.trim() || null;
            if (cleanField === 'hero.statement') nextHero.statement = editValue;
            if (cleanField === 'hero.primaryCta.label') {
              nextHero.primaryCta = { ...nextHero.primaryCta, label: editValue };
            }
            if (cleanField === 'hero.secondaryCta.label') {
              nextHero.secondaryCta = nextHero.secondaryCta
                ? { ...nextHero.secondaryCta, label: editValue }
                : { label: editValue, route: '/about' };
            }
            if (cleanField === 'hero.artwork') {
              const trimmedUrl = editValue.trim();
              const uploaded = lastUploadedAssetRef.current;
              nextHero.artwork = trimmedUrl
                ? uploaded && uploaded.displayUrl === trimmedUrl
                  ? mediaAssetToImageRef(uploaded)
                  : {
                      mediaId: prev.hero.artwork?.mediaId ?? 'med_hero_artwork',
                      url: trimmedUrl,
                      thumbUrl: trimmedUrl,
                      width: prev.hero.artwork?.width ?? 1600,
                      height: prev.hero.artwork?.height ?? 1200,
                      alt: 'Hero Artwork',
                      blurDataUrl: null,
                    }
                : null;
            }
            if (cleanField === 'hero.dateStamp') nextHero.dateStamp = editValue;
            if (cleanField === 'hero.subcaption') nextHero.subcaption = editValue;
            if (cleanField === 'hero.polaroidBadge') nextHero.polaroidBadge = editValue;
            if (cleanField === 'hero.availabilityText') nextHero.availabilityText = editValue;
            if (cleanField === 'hero.atelierEdition') nextHero.atelierEdition = editValue;
            if (cleanField === 'hero.gridBadge') nextHero.gridBadge = editValue;
            if (cleanField === 'hero.headerAvailabilityBadge') nextHero.headerAvailabilityBadge = editValue;
            return { ...next, hero: nextHero };
          } else if (cleanField.startsWith('homeSections.')) {
            const parts = cleanField.split('.');
            const secId = parts[1];
            const prop = parts[2];
            const nextHomeSections = next.homeSections.map((s) => {
              if (s.id === secId) {
                if (prop === 'title') return { ...s, title: editValue.trim() || null };
                if (prop === 'eyebrow') return { ...s, eyebrow: editValue.trim() || null };
                if (prop === 'description') return { ...s, description: editValue.trim() || null };
              }
              return s;
            });
            return { ...next, homeSections: nextHomeSections };
          } else if (cleanField.startsWith('footer.')) {
            const nextFooter = { ...next.footer };
            if (cleanField === 'footer.statement') nextFooter.statement = editValue;
            if (cleanField === 'footer.copyrightName') nextFooter.copyrightName = editValue;
            if (cleanField === 'footer.colophon') nextFooter.colophon = editValue.trim() || null;
            return { ...next, footer: nextFooter };
          } else if (cleanField.startsWith('contact.')) {
            const nextContact = { ...next.contact };
            if (cleanField === 'contact.headline') nextContact.headline = editValue;
            if (cleanField === 'contact.collaborationCta') nextContact.collaborationCta = editValue;
            if (cleanField === 'contact.responseTimeNote') nextContact.responseTimeNote = editValue.trim() || null;
            return { ...next, contact: nextContact };
          } else if (cleanField.startsWith('animation.')) {
            const nextAnim = { ...next.animation };
            if (cleanField === 'animation.threeDHero') nextAnim.threeDHero = editValue === 'true';
            if (cleanField === 'animation.customCursor') nextAnim.customCursor = editValue === 'true';
            return { ...next, animation: nextAnim };
          } else {
            return {
              ...next,
              elementOverrides: {
                ...(next.elementOverrides ?? {}),
                [field]: editValue,
              },
            };
          }
        });
        await settingsEditor.publish(`Visual Studio: Updated ${selectedEl.title}`);
      } else if (field.startsWith('profile.')) {
        profileEditor.updateField((prev) => {
          const nextProfile = { ...prev };
          if (field === 'profile.displayName') nextProfile.displayName = editValue;
          if (field === 'profile.roleTitle') nextProfile.roleTitle = editValue;
          if (field === 'profile.shortBio') nextProfile.shortBio = editValue;
          if (field === 'profile.introduction') nextProfile.introduction = editValue;
          if (field === 'profile.philosophy') nextProfile.philosophy = editValue.trim() || null;
          if (field === 'profile.location') nextProfile.location = editValue.trim() || null;
          if (field === 'profile.publicEmail') nextProfile.publicEmail = editValue.trim() || null;
          if (field === 'profile.resumeUrl') nextProfile.resumeUrl = editValue.trim() || null;
          if (field === 'profile.portrait') {
            const trimmedUrl = editValue.trim();
            const uploaded = lastUploadedAssetRef.current;
            nextProfile.portrait = trimmedUrl
              ? uploaded && uploaded.displayUrl === trimmedUrl
                ? mediaAssetToImageRef(uploaded)
                : {
                    mediaId: prev.portrait?.mediaId ?? 'med_portrait',
                    url: trimmedUrl,
                    thumbUrl: trimmedUrl,
                    width: prev.portrait?.width ?? 1200,
                    height: prev.portrait?.height ?? 1600,
                    alt: `${nextProfile.displayName} Portrait`,
                    blurDataUrl: null,
                  }
              : null;
          }
          return nextProfile;
        });
        await profileEditor.publish(`Visual Studio: Updated ${selectedEl.title}`);
      } else if (field.startsWith('designTokens.') || field.startsWith('design_tokens.')) {
        tokensEditor.updateField((prev) => {
          const nextTokens = { ...prev };
          const trimmed = editValue.trim();
          const hexVal = (trimmed.startsWith('#') ? trimmed : '#' + trimmed) as any;
          if (field === 'designTokens.colors.dark.accent') {
            nextTokens.colors.dark.accent = hexVal;
          }
          if (field === 'designTokens.colors.dark.background') {
            nextTokens.colors.dark.background = hexVal;
          }
          if (field === 'designTokens.colors.dark.surface') {
            nextTokens.colors.dark.surface = hexVal;
          }
          if (field === 'designTokens.radius') {
            nextTokens.radius = editValue as any;
          }
          return nextTokens;
        });
        await tokensEditor.publish(`Visual Studio: Updated ${selectedEl.title}`);
      } else if (field.startsWith('navigation.')) {
        navigationEditor.updateField((prev) => {
          const nextNav = { ...prev };
          if (field === 'navigation.cta.label') {
            nextNav.cta = nextNav.cta
              ? { ...nextNav.cta, label: editValue }
              : { label: editValue, route: '/contact' };
          }
          return nextNav;
        });
        await navigationEditor.publish(`Visual Studio: Updated ${selectedEl.title}`);
      }

      setSaveStatus(`✅ Successfully saved and published "${selectedEl.title}" to Firestore!`);
    } catch (err: any) {
      setSaveStatus(`Save Error: ${err.message ?? 'Unknown'}`);
    } finally {
      setIsSaving(false);
    }
  };

  // Viewport width for web device switcher
  const getViewportWidth = () => {
    if (device === 'mobile') return 390;
    if (device === 'tablet') return 768;
    return '100%' as const;
  };

  // Render the Element Editor panel (used on both mobile and web)
  const renderEditorPanel = () => {
    if (!selectedEl) return null;

    return (
      <SurfaceCard elevated style={{ gap: space[3], borderColor: colors.accent, borderWidth: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
            <Sparkles size={16} color={colors.accent} />
            <MonoLabel color={colors.accent}>EDITING ELEMENT</MonoLabel>
          </View>
          {selectedEl.targetTag ? (
            <MonoLabel color={colors.textSecondary}>[{selectedEl.targetTag}]</MonoLabel>
          ) : null}
        </View>

        <View style={{ gap: 2 }}>
          <SectionTitle>{selectedEl.title}</SectionTitle>
          <MonoLabel color={colors.accentSecondary} style={{ fontSize: 11 }}>
            {selectedEl.pageLocation ?? selectedEl.field}
          </MonoLabel>
          {selectedEl.description ? (
            <BodyText small muted>
              {selectedEl.description}
            </BodyText>
          ) : null}
        </View>

        {/* Text Input Control */}
        {selectedEl.type === 'text' ? (
          <View style={{ gap: space[2] }}>
            <MonoLabel>VALUE (LIVE SYNC)</MonoLabel>
            <TextInput
              value={editValue}
              onChangeText={handleValueChange}
              placeholder="Enter text value…"
              placeholderTextColor={colors.textSecondary}
              style={{
                height: 46,
                paddingHorizontal: space[3],
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: colors.surfaceElevated,
                color: colors.textPrimary,
                fontSize: 14,
              }}
            />
          </View>
        ) : null}

        {/* Textarea Input Control */}
        {selectedEl.type === 'textarea' ? (
          <View style={{ gap: space[2] }}>
            <MonoLabel>TEXT CONTENT</MonoLabel>
            <TextInput
              value={editValue}
              onChangeText={handleValueChange}
              multiline
              numberOfLines={4}
              placeholder="Enter description or narrative…"
              placeholderTextColor={colors.textSecondary}
              style={{
                minHeight: 100,
                padding: space[3],
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: colors.surfaceElevated,
                color: colors.textPrimary,
                fontSize: 14,
                textAlignVertical: 'top',
              }}
            />
          </View>
        ) : null}

        {/* Color Input Control */}
        {selectedEl.type === 'color' ? (
          <View style={{ gap: space[2] }}>
            <MonoLabel>COLOR HEX VALUE</MonoLabel>
            <TextInput
              value={editValue}
              onChangeText={handleValueChange}
              placeholder="Color hex code"
              placeholderTextColor={colors.textSecondary}
              style={{
                height: 44,
                paddingHorizontal: space[3],
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: colors.surfaceElevated,
                color: colors.textPrimary,
                fontFamily: 'monospace',
              }}
            />
            <MonoLabel style={{ fontSize: 11, color: colors.textSecondary }}>
              Accepts any hex color token to sync styling across the website.
            </MonoLabel>
          </View>
        ) : null}

        {/* Image Input Control */}
        {selectedEl.type === 'image' ? (
          <View style={{ gap: space[3] }}>
            <MonoLabel>IMAGE URL (IMGBB / CDN)</MonoLabel>
            {editValue ? (
              <View
                style={{
                  height: 160,
                  borderRadius: radius.md,
                  overflow: 'hidden',
                  backgroundColor: colors.surfaceElevated,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Image
                  source={{ uri: editValue }}
                  style={{ width: '100%', height: '100%' }}
                  resizeMode="cover"
                />
              </View>
            ) : null}

            <TextInput
              value={editValue}
              onChangeText={handleValueChange}
              placeholder="https://i.ibb.co/..."
              placeholderTextColor={colors.textSecondary}
              style={{
                height: 44,
                paddingHorizontal: space[3],
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: colors.surfaceElevated,
                color: colors.textPrimary,
                fontSize: 12,
              }}
            />

            <CmsButton
              variant="outline"
              label={isUploading ? 'Uploading to ImgBB…' : 'Pick Photo from Device Library'}
              icon={
                isUploading ? (
                  <ActivityIndicator size="small" color={colors.accent} />
                ) : (
                  <Upload size={16} color={colors.textPrimary} />
                )
              }
              onPress={handleUploadImage}
              disabled={isUploading}
            />
          </View>
        ) : null}

        {/* Radius Switcher */}
        {selectedEl.type === 'radius' ? (
          <View style={{ gap: space[2] }}>
            <MonoLabel>CORNER RADIUS STYLE</MonoLabel>
            <View style={{ flexDirection: 'row', gap: space[2] }}>
              {(['sharp', 'soft', 'round'] as const).map((r) => (
                <Pressable
                  key={r}
                  onPress={() => handleValueChange(r)}
                  style={{
                    flex: 1,
                    paddingVertical: space[2],
                    alignItems: 'center',
                    borderRadius: radius.md,
                    borderWidth: 1,
                    borderColor: editValue === r ? colors.accent : colors.border,
                    backgroundColor:
                      editValue === r ? colors.surfaceElevated : colors.surface,
                  }}
                >
                  <MonoLabel
                    style={{
                      color: editValue === r ? colors.accent : colors.textPrimary,
                      fontWeight: '700',
                    }}
                  >
                    {r.toUpperCase()}
                  </MonoLabel>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {/* Switch Control */}
        {selectedEl.type === 'switch' ? (
          <View style={{ gap: space[2] }}>
            <MonoLabel>ACTIVE TOGGLE</MonoLabel>
            <View style={{ flexDirection: 'row', gap: space[2] }}>
              {[
                { val: 'true', label: 'ENABLED' },
                { val: 'false', label: 'DISABLED' },
              ].map((opt) => (
                <Pressable
                  key={opt.val}
                  onPress={() => handleValueChange(opt.val)}
                  style={{
                    flex: 1,
                    paddingVertical: space[2],
                    alignItems: 'center',
                    borderRadius: radius.md,
                    borderWidth: 1,
                    borderColor: editValue === opt.val ? colors.accent : colors.border,
                    backgroundColor:
                      editValue === opt.val ? colors.surfaceElevated : colors.surface,
                  }}
                >
                  <MonoLabel
                    style={{
                      color: editValue === opt.val ? colors.accent : colors.textPrimary,
                      fontWeight: '700',
                    }}
                  >
                    {opt.label}
                  </MonoLabel>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {/* Save Status Banner */}
        {saveStatus ? (
          <View
            style={{
              padding: space[3],
              borderRadius: radius.md,
              backgroundColor: saveStatus.includes('Error')
                ? chrome.statusDanger
                : colors.surfaceElevated,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <MonoLabel
              style={{
                color: saveStatus.includes('Error')
                  ? colors.background
                  : colors.accent,
                fontWeight: '700',
              }}
            >
              {saveStatus}
            </MonoLabel>
          </View>
        ) : null}

        {/* Actions */}
        <View style={{ gap: space[2], paddingTop: space[2] }}>
          <CmsButton
            variant="solid"
            label={isSaving ? 'Publishing to Firestore…' : 'Save & Publish Changes'}
            icon={
              isSaving ? (
                <ActivityIndicator size="small" color={colors.background} />
              ) : (
                <Save size={16} color={colors.background} />
              )
            }
            onPress={handleSaveAndPublish}
            disabled={isSaving}
          />

          <CmsButton
            variant="ghost"
            label="Close Element Editor"
            icon={<X size={15} color={colors.textSecondary} />}
            onPress={() => setSelectedEl(null)}
          />
        </View>
      </SurfaceCard>
    );
  };

  return (
    <ScreenScaffold
      title="Visual Studio"
      subtitle="LIVE CLICK-TO-EDIT ELEMENT INSPECTOR"
      rightSlot={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
          <Pressable
            onPress={toggleInspectMode}
            accessibilityRole="button"
            accessibilityLabel="Toggle Inspect Mode"
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingHorizontal: space[3],
              paddingVertical: space[2],
              borderRadius: radius.md,
              backgroundColor: inspectActive ? colors.accent : colors.surfaceElevated,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <Crosshair
              size={15}
              color={inspectActive ? colors.background : colors.textPrimary}
            />
            <MonoLabel
              style={{
                color: inspectActive ? colors.background : colors.textPrimary,
                fontWeight: '700',
              }}
            >
              {inspectActive ? 'INSPECT ON' : 'INSPECT OFF'}
            </MonoLabel>
          </Pressable>

          <Pressable
            onPress={() => setIframeKey((k) => k + 1)}
            accessibilityRole="button"
            accessibilityLabel="Refresh Preview"
            style={{
              padding: space[2],
              borderRadius: radius.md,
              backgroundColor: colors.surfaceElevated,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <RefreshCw size={16} color={colors.textSecondary} />
          </Pressable>
        </View>
      }
    >
      {Platform.OS === 'web' ? (
        <View
          style={{
            flexDirection: 'row',
            gap: space[4],
            height: 780,
            alignItems: 'stretch',
          }}
        >
          {/* LEFT: Split-Screen Viewport Frame */}
          <View
            style={{
              flex: 1,
              borderRadius: radius.lg,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surface,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Viewport Control Bar */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: space[3],
                paddingVertical: space[2],
                backgroundColor: colors.surfaceElevated,
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
              }}
            >
              {/* Responsive Device Switcher */}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[1] }}>
                <Pressable
                  onPress={() => setDevice('desktop')}
                  accessibilityRole="button"
                  accessibilityLabel="Desktop View"
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: space[2],
                    paddingVertical: 4,
                    borderRadius: radius.sm,
                    backgroundColor: device === 'desktop' ? colors.surface : 'transparent',
                    borderWidth: 1,
                    borderColor: device === 'desktop' ? colors.border : 'transparent',
                  }}
                >
                  <Monitor
                    size={14}
                    color={device === 'desktop' ? colors.accent : colors.textSecondary}
                  />
                  <MonoLabel style={{ fontSize: 10 }}>Desktop</MonoLabel>
                </Pressable>

                <Pressable
                  onPress={() => setDevice('tablet')}
                  accessibilityRole="button"
                  accessibilityLabel="Tablet View"
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: space[2],
                    paddingVertical: 4,
                    borderRadius: radius.sm,
                    backgroundColor: device === 'tablet' ? colors.surface : 'transparent',
                    borderWidth: 1,
                    borderColor: device === 'tablet' ? colors.border : 'transparent',
                  }}
                >
                  <Tablet
                    size={14}
                    color={device === 'tablet' ? colors.accent : colors.textSecondary}
                  />
                  <MonoLabel style={{ fontSize: 10 }}>Tablet</MonoLabel>
                </Pressable>

                <Pressable
                  onPress={() => setDevice('mobile')}
                  accessibilityRole="button"
                  accessibilityLabel="Mobile View"
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: space[2],
                    paddingVertical: 4,
                    borderRadius: radius.sm,
                    backgroundColor: device === 'mobile' ? colors.surface : 'transparent',
                    borderWidth: 1,
                    borderColor: device === 'mobile' ? colors.border : 'transparent',
                  }}
                >
                  <Smartphone
                    size={14}
                    color={device === 'mobile' ? colors.accent : colors.textSecondary}
                  />
                  <MonoLabel style={{ fontSize: 10 }}>Mobile</MonoLabel>
                </Pressable>
              </View>

              {/* Website URL display */}
              <MonoLabel style={{ fontSize: 10, color: colors.textSecondary }}>
                {websiteUrl}
              </MonoLabel>
            </View>

            {/* Live iframe canvas */}
            <View
              style={{
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: colors.surfaceElevated,
                overflow: 'hidden',
              }}
            >
              <iframe
                ref={iframeRef}
                key={iframeKey}
                src={iframeSrc}
                title="Website Live Inspector Canvas"
                style={{
                  width: getViewportWidth(),
                  height: '100%',
                  border: 'none',
                  transition: 'width 0.25s ease',
                  backgroundColor: colors.background,
                }}
              />
            </View>
          </View>

          {/* RIGHT: Element Workbench Panel */}
          <View
            style={{
              width: 380,
              borderRadius: radius.lg,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surface,
              padding: space[3],
              overflow: 'hidden',
            }}
          >
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: space[3] }}>
              {selectedEl ? (
                renderEditorPanel()
              ) : (
                <View style={{ gap: space[3] }}>
                  <SurfaceCard elevated style={{ gap: space[2] }}>
                    <MonoLabel color={colors.accent}>INSPECT MODE ACTIVE</MonoLabel>
                    <Text style={{ fontSize: 13, lineHeight: 18, color: colors.textSecondary }}>
                      Click any highlighted section or element on the live preview to edit it, or pick an element from the directory below.
                    </Text>
                  </SurfaceCard>

                  {/* Category Filter Chips */}
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 6, paddingVertical: 2 }}
                  >
                    {CATEGORY_TABS.map((tab) => (
                      <Pressable
                        key={tab.key}
                        onPress={() => setActiveCategory(tab.key)}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 5,
                          borderRadius: radius.sm,
                          backgroundColor:
                            activeCategory === tab.key ? colors.accent : colors.surfaceElevated,
                          borderWidth: 1,
                          borderColor: colors.border,
                        }}
                      >
                        <MonoLabel
                          style={{
                            fontSize: 10,
                            color:
                              activeCategory === tab.key ? colors.background : colors.textPrimary,
                            fontWeight: '600',
                          }}
                        >
                          {tab.label}
                        </MonoLabel>
                      </Pressable>
                    ))}
                  </ScrollView>

                  {/* Target List */}
                  <View style={{ gap: space[2] }}>
                    {filteredTargets.map((target) => (
                      <Pressable
                        key={target.id}
                        onPress={() => handleSelectQuickTarget(target)}
                        style={{
                          padding: space[3],
                          borderRadius: radius.md,
                          borderWidth: 1,
                          borderColor: colors.border,
                          backgroundColor: colors.surfaceElevated,
                          gap: 2,
                        }}
                      >
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 13,
                              fontWeight: '600',
                              color: colors.textPrimary,
                            }}
                          >
                            {target.title}
                          </Text>
                          <MonoLabel style={{ fontSize: 10, color: colors.accent }}>
                            [{target.type}]
                          </MonoLabel>
                        </View>
                        <BodyText small muted numberOfLines={1}>
                          {target.description}
                        </BodyText>
                      </Pressable>
                    ))}
                  </View>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      ) : (
        /* Mobile / Native Android Visual Studio Interface */
        <View style={{ gap: space[3] }}>
          {/* If an element is selected, show editor first */}
          {selectedEl ? (
            renderEditorPanel()
          ) : (
            <SurfaceCard tone="primary" style={{ gap: space[2], padding: space[4] }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
                <Sparkles size={16} color={md.onPrimaryContainer} />
                <MonoLabel color={md.onPrimaryContainer}>VISUAL ELEMENT WORKBENCH</MonoLabel>
              </View>
              <Text style={{ ...type.bodyMd, color: md.onPrimaryContainer, opacity: 0.9 }}>
                Tap any element below to inspect and customize its live text, images, badges,
                colors, or layout. Changes sync and publish to Firestore with one tap.
              </Text>
            </SurfaceCard>
          )}

          {/* Material 3 Search Bar */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: md.surfaceContainerHigh,
              borderRadius: shape.full,
              paddingHorizontal: space[4],
              gap: space[3],
              minHeight: 52,
            }}
          >
            <Search size={18} color={md.onSurfaceVariant} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search page elements, badges, headlines…"
              placeholderTextColor={md.onSurfaceVariant}
              selectionColor={md.primary}
              cursorColor={md.primary}
              style={{
                flex: 1,
                color: md.onSurface,
                ...type.bodyLg,
                paddingVertical: space[2],
              }}
            />
            {searchQuery.length > 0 ? (
              <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                <X size={18} color={md.onSurfaceVariant} />
              </Pressable>
            ) : null}
          </View>

          {/* Horizontal Category Filter Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginHorizontal: -space[4] }}
            contentContainerStyle={{ paddingHorizontal: space[4], gap: space[2] }}
          >
            {CATEGORY_TABS.map((tab) => (
              <Chip
                key={tab.key}
                label={tab.label}
                selected={activeCategory === tab.key}
                onPress={() => setActiveCategory(tab.key)}
              />
            ))}
          </ScrollView>

          {/* Target List */}
          <View style={{ gap: space[2] }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: space[1],
              }}
            >
              <MonoLabel>{filteredTargets.length} ELEMENTS AVAILABLE</MonoLabel>
              <MonoLabel color={md.primary}>TAP TO EDIT</MonoLabel>
            </View>

            {filteredTargets.map((target) => {
              const isCurrent = selectedEl?.field === target.field;
              return (
                <SurfaceCard
                  key={target.id}
                  tone={isCurrent ? 'primary' : 'low'}
                  onPress={() => handleSelectQuickTarget(target)}
                  style={{ gap: 6, padding: space[4] }}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: space[2],
                    }}
                  >
                    <Text
                      numberOfLines={1}
                      style={{
                        ...type.titleMd,
                        color: isCurrent ? md.onPrimaryContainer : md.onSurface,
                        flex: 1,
                      }}
                    >
                      {target.title}
                    </Text>
                    <View
                      style={{
                        paddingHorizontal: 8,
                        paddingVertical: 3,
                        borderRadius: shape.full,
                        backgroundColor: isCurrent ? md.surface : md.secondaryContainer,
                      }}
                    >
                      <Text
                        style={{
                          ...type.labelSm,
                          color: isCurrent ? md.primary : md.onSecondaryContainer,
                        }}
                      >
                        {target.type}
                      </Text>
                    </View>
                  </View>

                  <MonoLabel
                    color={isCurrent ? md.onPrimaryContainer : md.primary}
                    style={{ opacity: 0.85 }}
                  >
                    {target.categoryLabel} · {target.pageLocation}
                  </MonoLabel>

                  <Text
                    numberOfLines={2}
                    style={{
                      ...type.bodyMd,
                      color: isCurrent ? md.onPrimaryContainer : md.onSurfaceVariant,
                    }}
                  >
                    {target.description}
                  </Text>
                </SurfaceCard>
              );
            })}
          </View>
        </View>
      )}
    </ScreenScaffold>
  );
}
