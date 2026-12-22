import type { ImageRef, ProjectContent, PublishedItem } from '@studio/shared-types';

function createProjectCoverSvg(
  slug: string,
  title: string,
  category: string,
  accentColor: string,
  width = 1600,
  height = 1000,
): ImageRef {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="${width}" height="${height}" fill="#141316"/>
    <defs>
      <linearGradient id="grad-${slug}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${accentColor}" stop-opacity="0.34"/>
        <stop offset="100%" stop-color="#0F0E12" stop-opacity="0.96"/>
      </linearGradient>
      <pattern id="grid-${slug}" width="80" height="80" patternUnits="userSpaceOnUse">
        <path d="M 80 0 L 0 0 0 80" fill="none" stroke="#FFFFFF" stroke-opacity="0.05" stroke-width="1"/>
      </pattern>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#grad-${slug})"/>
    <rect width="${width}" height="${height}" fill="url(#grid-${slug})"/>
    <circle cx="${width * 0.75}" cy="${height * 0.4}" r="${height * 0.26}" fill="none" stroke="${accentColor}" stroke-width="1.6" stroke-opacity="0.5"/>
    <circle cx="${width * 0.75}" cy="${height * 0.4}" r="${height * 0.15}" fill="none" stroke="#FFFFFF" stroke-width="1" stroke-opacity="0.22"/>
    <line x1="80" y1="${height - 180}" x2="${width - 80}" y2="${height - 180}" stroke="#FFFFFF" stroke-opacity="0.14" stroke-width="1"/>
    <text x="80" y="${height - 230}" fill="#F6F0E6" font-family="system-ui, -apple-system, sans-serif" font-size="52" font-weight="700" letter-spacing="-0.02em">${title.toUpperCase()}</text>
    <text x="80" y="${height - 130}" fill="#C9C3B8" font-family="ui-monospace, monospace" font-size="20" letter-spacing="0.1em">${category.toUpperCase()}</text>
    <text x="${width - 80}" y="${height - 130}" text-anchor="end" fill="${accentColor}" font-family="ui-monospace, monospace" font-size="20" letter-spacing="0.1em">ARPAN STUDIO</text>
  </svg>`;

  return {
    mediaId: `project-media-${slug}`,
    url: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`,
    thumbUrl: null,
    width,
    height,
    alt: `${title} — ${category}`,
    blurDataUrl: null,
  };
}

interface RealProjectSeed {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  summary: string;
  categoryId: string;
  categoryLabel: string;
  tags: string[];
  tools: string[];
  year: number;
  duration: string;
  role: string;
  client: string;
  accentColor: string;
  accent: 'coral' | 'purple' | 'neutral';
  featured: boolean;
  coverUrl?: string;
  hoverUrl?: string;
  galleryUrls?: Array<{ url: string; alt: string }>;
  links: Array<{ id: string; label: string; url: string }>;
  nextProjectId: string | null;
  overviewHeading: string;
  overviewBody: string;
  highlights: string[];
  stats: Array<{ id: string; value: string; label: string; note?: string }>;
  sortOrder: number;
}

function makeProject(seed: RealProjectSeed): PublishedItem<ProjectContent> {
  return {
    id: seed.id,
    slug: seed.slug,
    title: seed.title,
    subtitle: seed.subtitle,
    summary: seed.summary,
    categoryId: seed.categoryId,
    tags: seed.tags,
    coverImage: seed.coverUrl
      ? {
          mediaId: `project-cover-${seed.slug}`,
          url: seed.coverUrl,
          thumbUrl: null,
          width: 1600,
          height: 900,
          alt: `${seed.title} — Cover`,
          blurDataUrl: null,
        }
      : createProjectCoverSvg(
          seed.slug,
          seed.title,
          seed.categoryLabel,
          seed.accentColor,
          1600,
          1000,
        ),
    hoverImage: seed.hoverUrl
      ? {
          mediaId: `project-hover-${seed.slug}`,
          url: seed.hoverUrl,
          thumbUrl: null,
          width: 1600,
          height: 900,
          alt: `${seed.title} — Showcase`,
          blurDataUrl: null,
        }
      : createProjectCoverSvg(
          `${seed.slug}-detail`,
          seed.subtitle,
          seed.categoryLabel,
          seed.accentColor,
          1600,
          1000,
        ),
    gallery: seed.galleryUrls
      ? seed.galleryUrls.map((g, idx) => ({
          mediaId: `project-gallery-${seed.slug}-${idx + 1}`,
          url: g.url,
          thumbUrl: null,
          width: 1600,
          height: 900,
          alt: g.alt,
          blurDataUrl: null,
        }))
      : [
          createProjectCoverSvg(
            `${seed.slug}-arch`,
            `${seed.title} — Architecture`,
            seed.categoryLabel,
            seed.accentColor,
          ),
        ],
    year: seed.year,
    duration: seed.duration,
    role: seed.role,
    tools: seed.tools,
    client: seed.client,
    links: seed.links,
    featured: seed.featured,
    layout: 'editorial',
    accent: seed.accent,
    nextProjectId: seed.nextProjectId,
    seo: {
      title: `${seed.title} — Case Study`,
      description: seed.summary,
      ogImage: null,
      noIndex: false,
    },
    sections: [
      {
        id: `${seed.id}-overview`,
        kind: 'overview',
        title: 'Architecture & Overview',
        blocks: [
          {
            id: `${seed.id}-h1`,
            type: 'heading',
            level: 2,
            text: seed.overviewHeading,
            eyebrow: '01 — Overview',
          },
          {
            id: `${seed.id}-p1`,
            type: 'paragraph',
            variant: 'lead',
            text: seed.overviewBody,
          },
          {
            id: `${seed.id}-list`,
            type: 'paragraph',
            variant: 'body',
            text: seed.highlights.map((h) => `• ${h}`).join('\n'),
          },
          {
            id: `${seed.id}-stats`,
            type: 'stats',
            items: seed.stats.map((s) => ({ ...s, note: s.note ?? null })),
          },
        ],
      },
    ],
    sortOrder: seed.sortOrder,
    publishedAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  };
}

export const REAL_PROJECTS: PublishedItem<ProjectContent>[] = [
  makeProject({
    id: 'proj-cricket-proscorer',
    slug: 'cricket-proscorer',
    title: 'Cricket ProScorer (CS)',
    subtitle: 'Offline-first event-sourced cricket scoring engine & live web broadcast hub',
    summary:
      'Flutter & Drift SQLite scoring app with deterministic replay, 6-digit scorer handover, and real-time Firestore broadcast at scores.arpan.page.',
    categoryId: 'cat-app-design',
    categoryLabel: 'Flutter · Cloud Firestore',
    tags: ['Flutter', 'Event Sourcing', 'SQLite Drift', 'Firestore', 'Web Broadcast'],
    tools: ['Flutter', 'Dart 3.14', 'Riverpod', 'Drift SQLite v6', 'Cloud Firestore', 'Firebase Hosting'],
    year: 2026,
    duration: 'Production',
    role: 'Creator & Lead Systems Engineer',
    client: 'scores.arpan.page',
    accentColor: '#C27B76',
    accent: 'coral',
    featured: true,
    coverUrl: '/images/projects/cricket-proscorer/cover.jpg',
    hoverUrl: '/images/projects/cricket-proscorer/hover.jpg',
    galleryUrls: [
      {
        url: '/images/projects/cricket-proscorer/gallery-1.jpg',
        alt: 'Cricket ProScorer — 2-Toss & 1-by-1 Team Builder',
      },
      {
        url: '/images/projects/cricket-proscorer/gallery-2.jpg',
        alt: 'Cricket ProScorer — 8-Zone Wagon Wheel & Worm Chart Analytics',
      },
      {
        url: '/images/projects/cricket-proscorer/gallery-3.jpg',
        alt: 'Cricket ProScorer — OBS / YouTube Broadcast Stream Overlay',
      },
    ],
    links: [{ id: 'link-cs-live', label: 'Live Web Hub', url: 'https://scores.arpan.page' }],
    nextProjectId: 'proj-arhym',
    overviewHeading: 'Deterministic Cricket Scoring & Real-Time Broadcast',
    overviewBody:
      'Every delivery, wicket, bowler switch, and mid-match edit is stored as an immutable MatchEvent in SQLite (v6) and replayed deterministically, syncing asynchronously to Cloud Firestore (asia-south1) with single-writer lease protection.',
    highlights: [
      '2-Toss, 1-by-1 Team Builder with captain draft & career stats pool',
      'ICC-compliant scoring engine with time-travel ball editing & DLS calculator',
      'Live web broadcast hub (/m/<matchId>), OBS stream overlay (/overlay/<matchId>), and embed widget',
      'Bilingual English / Hindi commentary, voice command scoring, and PNG poster exports',
    ],
    stats: [
      { id: 'cs-1', value: 'v6 SQLite', label: 'Offline-First Store' },
      { id: 'cs-2', value: '35+ Tests', label: 'Engine & Widget Suite' },
      { id: 'cs-3', value: 'scores.arpan.page', label: 'Live Broadcast Hub' },
    ],
    sortOrder: 1,
  }),
  makeProject({
    id: 'proj-arhym',
    slug: 'arhym-music-ecosystem',
    title: 'Arhym — Your Sound, Your Rhythm',
    subtitle: 'Cross-platform ad-free music ecosystem across Android, Windows 11 & Web',
    summary:
      'Unified YouTube Music, Spotify catalog, and lossless FLAC player with C++ USB DAC output, 15-band EQ, 13 Android widgets, and Windows 11 taskbar lyrics.',
    categoryId: 'cat-app-design',
    categoryLabel: 'Kotlin · Compose · C++17',
    tags: ['Kotlin Multiplatform', 'Jetpack Compose', 'C++ Audio', 'Compose Desktop', 'React 19'],
    tools: ['Kotlin 2.4', 'Jetpack Compose', 'Media3', 'C++17 AAudio/USB DAC', 'FFmpeg', 'React 19'],
    year: 2026,
    duration: 'v2.4 Android · v2.1 Windows',
    role: 'Architect & Lead Developer',
    client: 'Arhym Ecosystem',
    accentColor: '#2FA84F',
    accent: 'purple',
    featured: true,
    coverUrl: '/images/projects/arhym/cover.jpg',
    hoverUrl: '/images/projects/arhym/hover.jpg',
    galleryUrls: [
      {
        url: '/images/projects/arhym/gallery-1.jpg',
        alt: 'Arhym — 13 Android Home-Screen Widgets',
      },
      {
        url: '/images/projects/arhym/gallery-2.jpg',
        alt: 'Arhym — Windows 11 Floating Mica Mini-Player & System Tray',
      },
      {
        url: '/images/projects/arhym/gallery-3.jpg',
        alt: 'Arhym — Windows-to-Android QR LAN Pairing & Word-Synced Lyrics',
      },
    ],
    links: [{ id: 'link-arhym-page', label: 'Open Arhym Page', url: '/arhym' }],
    nextProjectId: 'proj-myisland',
    overviewHeading: 'Shared Kotlin Core Meets Native Platform Audio',
    overviewBody:
      'Arhym pairs a shared Kotlin backbone (:shared & :core) with platform-native audio pipelines—custom C++17 exclusive AAudio & USB DAC on Android and miniaudio/FFmpeg + Windows SMTC on Desktop.',
    highlights: [
      '4-source search across YouTube Music, Spotify catalog, local folders, and lossless FLAC add-ons',
      '15-band EQ + 8,000+ AutoEQ profiles, 3D spatial audio, crossfade, and gapless playback',
      '13 Android home-screen widgets + Windows 11 Mica frame & embedded taskbar lyrics',
      'Encrypted Nostr relays & QR LAN pairing for multi-device Connect & Listen Together',
    ],
    stats: [
      { id: 'ar-1', value: '17.23 MB', label: 'R8 Android Release' },
      { id: 'ar-2', value: '8+ Sources', label: 'Synced Lyrics' },
      { id: 'ar-3', value: '900 ms', label: 'Fast Stream Cap' },
    ],
    sortOrder: 2,
  }),
  makeProject({
    id: 'proj-myisland',
    slug: 'myisland-windows',
    title: 'MyIsland (v2.9.2)',
    subtitle: 'Native C++20 DirectComposition Dynamic Island & Desktop Pill for Windows 11',
    summary:
      'Hardware-accelerated Direct3D 11 + Direct2D Dynamic Island, Long Desktop Pill, SMTC media stage, per-app volume mixer, and animated Direct2D installer.',
    categoryId: 'cat-creative-dev',
    categoryLabel: 'C++20 · Direct2D · WinRT',
    tags: ['C++20', 'Direct3D 11', 'Direct2D', 'DirectComposition', 'Windows 11'],
    tools: ['C++20', 'Direct2D 1.1', 'DirectComposition', 'WinRT SMTC', 'CMake', 'Win32 API'],
    year: 2026,
    duration: 'v2.9.2 · GPL-3.0',
    role: 'Systems & Graphics Engineer',
    client: 'Windows 11 / 10 x64',
    accentColor: '#3B82F6',
    accent: 'neutral',
    featured: true,
    coverUrl: '/images/projects/myisland/hover.jpg',
    hoverUrl: '/images/projects/myisland/cover.png',
    galleryUrls: [
      {
        url: '/images/projects/myisland/gallery-1.jpg',
        alt: 'MyIsland — Fullscreen Synced Lyrics Stage',
      },
      {
        url: '/images/projects/myisland/gallery-2.jpg',
        alt: 'MyIsland — Interactive Pill Studio Editor',
      },
      {
        url: '/images/projects/myisland/gallery-3.png',
        alt: 'MyIsland — Animated Direct2D Setup Wizard (v2.9.2)',
      },
      {
        url: '/images/projects/myisland/gallery-4.jpg',
        alt: 'MyIsland — Desktop Widget Board (Scores, Fixtures & Weather)',
      },
      {
        url: '/images/projects/myisland/gallery-5.jpg',
        alt: 'MyIsland — Frosted Glass Drawer Overview',
      },
    ],
    links: [],
    nextProjectId: 'proj-arpan-studio',
    overviewHeading: 'Zero-Bloat GPU Composition Over the Windows Desktop',
    overviewBody:
      'Built purely in C++20 with Direct3D 11, Direct2D 1.1, and DirectComposition—achieving per-pixel alpha glassmorphism, smart cursor auto-dodge, and precision touchpad gesture physics with CFG & CET binary hardening.',
    highlights: [
      'Compact Island (Drawer) with SyncDodge click-through & adaptive Peek notifications',
      'Context-aware Long Desktop Pill (DeskPill) with interactive drag-and-drop Pill Studio',
      'Multi-player SMTC Media Stage with vinyl turntable mode, spectrum visualizer, and lrclib.net lyrics',
      'Custom Direct2D multi-screen installer (MyIslandSetup.exe) with full Windows 11 Apps registration',
    ],
    stats: [
      { id: 'mi-1', value: 'v2.9.2', label: 'Windows x64 Release' },
      { id: 'mi-2', value: 'D3D11 + DComp', label: 'GPU Composition' },
      { id: 'mi-3', value: 'CFG + CET', label: 'Binary Hardening' },
    ],
    sortOrder: 3,
  }),
  makeProject({
    id: 'proj-arpan-studio',
    slug: 'digital-creative-studio',
    title: 'The Digital Creative Studio (arpan.page)',
    subtitle: 'Unified portfolio website, Expo Android CMS & Firebase Cloud Functions monorepo',
    summary:
      'pnpm monorepo combining a tactile Next.js 16 portfolio, an Expo React Native mobile CMS with PIN auth, and a deny-all Firestore API.',
    categoryId: 'cat-web-design',
    categoryLabel: 'Next.js 16 · Expo · Firebase',
    tags: ['Next.js 16', 'React 19', 'Expo SDK 58', 'Cloud Functions v2', 'Tailwind 4'],
    tools: ['Next.js 16', 'TypeScript', 'Expo 58', 'Firebase Functions v2', 'Firestore', 'Vitest'],
    year: 2026,
    duration: 'Production',
    role: 'Full-Stack Architect & Designer',
    client: 'arpan.page',
    accentColor: '#C27B76',
    accent: 'coral',
    featured: true,
    coverUrl: '/images/projects/digital-creative-studio/cover.jpg',
    hoverUrl: '/images/projects/digital-creative-studio/hover.png',
    galleryUrls: [
      {
        url: '/images/projects/digital-creative-studio/gallery-1.jpg',
        alt: 'The Digital Creative Studio — Mobile Editorial Layout',
      },
      {
        url: '/images/projects/digital-creative-studio/gallery-2.png',
        alt: 'The Digital Creative Studio — Studio CLI OS v2.4',
      },
    ],
    links: [{ id: 'link-studio-live', label: 'Visit Portfolio', url: 'https://arpan.page' }],
    nextProjectId: 'proj-swaang-sstc',
    overviewHeading: 'Shared TypeScript Contracts Across Web, Mobile & Cloud',
    overviewBody:
      'Designed as a strict pnpm workspace sharing Zod validation schemas, design tokens, and API contracts between the public Next.js App Router website, the Expo Android CMS, and Cloud Functions v2.',
    highlights: [
      'Tactile cream-paper editorial UI with interactive 3D-tilt boot reveal & ink-pen city skyline footer',
      'Expo Admin CMS with responsive PC sidebar / mobile pill dock, 4-digit PIN lock & Visual Inspector',
      'HMAC-signed on-demand Next.js cache revalidation and expiring Draft Mode preview sessions',
    ],
    stats: [
      { id: 'st-1', value: 'pnpm', label: 'Typed Monorepo' },
      { id: 'st-2', value: 'Deny-All', label: 'Firestore Rules' },
      { id: 'st-3', value: 'arpan.page', label: 'Live Domain' },
    ],
    sortOrder: 4,
  }),
  makeProject({
    id: 'proj-swaang-sstc',
    slug: 'swaang-dramatic-society',
    title: 'Swaang — The Dramatic Society, SSTC Bhilai',
    subtitle: 'Public showcase, crew backstage portal & RBAC admin studio for SSTC Bhilai',
    summary:
      'Full-stack theatre management platform featuring show RSVPs, Google-authenticated crew locker, PDF letter generation, and level-wise RBAC.',
    categoryId: 'cat-web-design',
    categoryLabel: 'Next.js · Firebase · RBAC',
    tags: ['Next.js', 'Firebase', 'RBAC', 'Framer Motion', 'jsPDF'],
    tools: ['Next.js', 'TypeScript', 'Tailwind CSS 4', 'Firebase Admin SDK', 'Zod', 'jsPDF'],
    year: 2026,
    duration: 'Production',
    role: 'Lead Full-Stack Developer',
    client: 'Swaang, SSTC Bhilai',
    accentColor: '#E5955D',
    accent: 'coral',
    featured: false,
    coverUrl: '/images/projects/swaang/cover.png',
    hoverUrl: '/images/projects/swaang/hover.png',
    galleryUrls: [
      {
        url: '/images/projects/swaang/gallery-1.png',
        alt: 'Swaang — Crew Backstage Portal (/crew Stage Door)',
      },
      {
        url: '/images/projects/swaang/gallery-2.png',
        alt: 'Swaang — Auditions Portal (/auditions)',
      },
      {
        url: '/images/projects/swaang/gallery-3.png',
        alt: 'Swaang — Directorate RBAC Admin Studio (/admin)',
      },
      {
        url: '/images/projects/swaang/gallery-4.png',
        alt: 'Swaang — Club Photo Drive & Exhibition (/gallery)',
      },
      {
        url: '/images/projects/swaang/gallery-5.png',
        alt: 'Swaang — The Ensemble Cast & Crew Roster (/team)',
      },
    ],
    links: [{ id: 'link-swaang-gh', label: 'GitHub Repo', url: 'https://github.com/arpann-singh/swaang-web' }],
    nextProjectId: 'proj-live-sound-amplifier',
    overviewHeading: 'End-to-End Stage & Backstage Operations',
    overviewBody:
      'Built for the dramatic society of Shri Shankaracharya Technical Campus to unify public event discovery, audition recruitment, rehearsal scheduling, and master-admin RBAC.',
    highlights: [
      'Public routes for productions, archive, gallery, auditions, and team/alumni',
      'Crew portal (/crew) with call board, document vault, rehearsal reports, and availability grid',
      'Admin studio (/admin) with drag-and-drop scheduling, budget tracking, and PDF letter generation',
    ],
    stats: [
      { id: 'sw-1', value: '16', label: 'Firestore Collections' },
      { id: 'sw-2', value: 'RBAC', label: 'Level-Wise Access' },
      { id: 'sw-3', value: '3 Portals', label: 'Public · Crew · Admin' },
    ],
    sortOrder: 5,
  }),
  makeProject({
    id: 'proj-live-sound-amplifier',
    slug: 'live-sound-amplifier',
    title: 'Live Sound Amplifier',
    subtitle: 'Low-latency Android Kotlin DSP microphone amplifier & MP3 recorder',
    summary:
      'React + Material UI + Capacitor app driving a native Kotlin AudioRecord/AudioTrack DSP pipeline with Bluetooth routing and jump3r MP3 encoding.',
    categoryId: 'cat-app-design',
    categoryLabel: 'Kotlin DSP · Capacitor · MUI',
    tags: ['Kotlin', 'AudioDSP', 'Capacitor', 'React', 'Material UI'],
    tools: ['Kotlin', 'AudioRecord / AudioTrack', 'jump3r LAME', 'React 19', 'MUI 9', 'Capacitor'],
    year: 2026,
    duration: 'Android App',
    role: 'Audio & Mobile Engineer',
    client: 'Personal Utility',
    accentColor: '#64B5F6',
    accent: 'neutral',
    featured: false,
    links: [],
    nextProjectId: 'proj-echoguard',
    overviewHeading: 'Real-Time Native DSP with Bluetooth SCO/BLE Routing',
    overviewBody:
      'Captures live microphone audio on an URGENT_AUDIO thread, runs a 100 Hz high-pass filter, adaptive noise gate, speech clarity compressor, gain, and tanh hearing-safety limiter before outputting and encoding to 128 kbps MP3.',
    highlights: [
      'Live mic confirmation banner verifying Bluetooth vs built-in phone mic routing',
      'Split-route media output mode & Disable Phone Microphone safety toggle',
      'Foreground microphone service with notification stop action & FileProvider MP3 sharing',
    ],
    stats: [
      { id: 'ls-1', value: 'URGENT_AUDIO', label: 'Thread Priority' },
      { id: 'ls-2', value: '16 / 48 kHz', label: 'Sample Rate' },
      { id: 'ls-3', value: '128 kbps', label: 'MP3 Recording' },
    ],
    sortOrder: 6,
  }),
  makeProject({
    id: 'proj-echoguard',
    slug: 'echoguard-safety',
    title: 'EchoGuard — Personal Safety Prototype',
    subtitle: 'Multi-sensor Android SOS prototype with TFLite acoustic & impact detection',
    summary:
      'Kotlin & Jetpack Compose personal safety app combining TensorFlow Lite distress-sound classification, 3.5G impact detection, GPS, and SMS alerts.',
    categoryId: 'cat-experiments',
    categoryLabel: 'Kotlin · TensorFlow Lite',
    tags: ['Kotlin', 'Jetpack Compose', 'TensorFlow Lite', 'YAMNet', 'Firestore'],
    tools: ['Kotlin', 'Jetpack Compose', 'TFLite Task Audio', 'Fused Location', 'Firebase Firestore'],
    year: 2026,
    duration: 'Prototype',
    role: 'Android & ML Developer',
    client: 'Safety Research',
    accentColor: '#EF4444',
    accent: 'coral',
    featured: false,
    coverUrl: '/images/projects/echoguard.png',
    links: [{ id: 'link-echo-gh', label: 'GitHub Repo', url: 'https://github.com/arpann-singh/EchoGuard' }],
    nextProjectId: 'proj-neatdesk',
    overviewHeading: 'Multi-Trigger Emergency Response Architecture',
    overviewBody:
      'Explores automated SOS triggering via manual tap, YAMNet acoustic distress scoring (> 0.80), accelerometer 3.5G impact thresholds, and accessibility button-press counting, dispatching Google Maps SMS links and Firestore incident logs.',
    highlights: [
      'Foreground guard service for continuous acoustic & accelerometer monitoring',
      'Fused Location Provider with last-known fallback for rapid SMS dispatch',
      'Structured Firestore incident logging under artifacts/echoguard-sos',
    ],
    stats: [
      { id: 'eg-1', value: 'YAMNet', label: 'TFLite Audio Model' },
      { id: 'eg-2', value: '> 3.5 G', label: 'Impact Threshold' },
      { id: 'eg-3', value: 'SDK 36', label: 'Android Target' },
    ],
    sortOrder: 7,
  }),
  makeProject({
    id: 'proj-neatdesk',
    slug: 'neatdesk-organizer',
    title: 'NeatDesk — Smart File Organizer',
    subtitle: 'Local Python desktop utility for folder sorting, MD5 duplicate scanning & undo',
    summary:
      'CustomTkinter desktop app that organizes cluttered directories into 8 extension categories, detects exact MD5 duplicates, and reverses sessions by ID.',
    categoryId: 'cat-creative-dev',
    categoryLabel: 'Python · CustomTkinter',
    tags: ['Python 3', 'CustomTkinter', 'MD5 Hashing', 'Desktop Utility'],
    tools: ['Python 3', 'CustomTkinter', 'Tkinter', 'hashlib MD5', 'JSON Persistence'],
    year: 2025,
    duration: 'Desktop App',
    role: 'Developer',
    client: 'Open Source',
    accentColor: '#10B981',
    accent: 'neutral',
    featured: false,
    coverUrl: '/images/projects/neatdesk/cover.png',
    hoverUrl: '/images/projects/neatdesk/hover.png',
    galleryUrls: [
      {
        url: '/images/projects/neatdesk/gallery-1.png',
        alt: 'NeatDesk — Duplicate Detection Scanner',
      },
      {
        url: '/images/projects/neatdesk/gallery-2.png',
        alt: 'NeatDesk — Session Undo Operations Log',
      },
    ],
    links: [{ id: 'link-neat-gh', label: 'GitHub Repo', url: 'https://github.com/damini-yadav/neatdesk' }],
    nextProjectId: 'proj-subah-ka-swad',
    overviewHeading: 'Safe Local File Hygiene with Session Rollback',
    overviewBody:
      'Built to clean up messy download and desktop folders safely: every organize run records a timestamped Session ID in neatdesk_local_data.json so moves can be reversed without data loss.',
    highlights: [
      '8 automatic extension categories (Documents, Images, Videos, Audio, Archives, Code, Apps, Others)',
      'Recursive MD5 content-hash duplicate scanner (report-only, never auto-deletes)',
      'Light & Dark CustomTkinter themes with persistent dashboard counters',
    ],
    stats: [
      { id: 'nd-1', value: '8 Buckets', label: 'Extension Rules' },
      { id: 'nd-2', value: 'Undo Log', label: 'Session Rollback' },
      { id: 'nd-3', value: '100% Local', label: 'Zero Cloud Lock-in' },
    ],
    sortOrder: 8,
  }),
  makeProject({
    id: 'proj-subah-ka-swad',
    slug: 'subah-ka-swad',
    title: 'Subah Ka Swad — Recipe Book',
    subtitle: 'Zero-build interactive Hinglish Indian breakfast recipe book & cook mode',
    summary:
      'Single-file HTML5/CSS3/JS culinary web app with 20 Indian breakfast recipes, live serving & spice scaling, step timers, and guided cook mode.',
    categoryId: 'cat-web-design',
    categoryLabel: 'HTML5 · CSS3 · Vanilla JS',
    tags: ['HTML5', 'CSS3', 'Vanilla JS', 'Interactive UI', 'Zero-Build'],
    tools: ['HTML5', 'CSS3 Custom Properties', 'Vanilla JavaScript', 'localStorage', 'canvas-confetti'],
    year: 2025,
    duration: 'Web App',
    role: 'Designer & Developer',
    client: 'Personal Project',
    accentColor: '#F59E0B',
    accent: 'coral',
    featured: false,
    coverUrl: '/images/projects/subah-ka-swad/cover.jpg',
    hoverUrl: '/images/projects/subah-ka-swad/hover.jpg',
    galleryUrls: [
      {
        url: '/images/projects/subah-ka-swad/gallery-1.png',
        alt: 'Subah Ka Swad — Guided Cook Mode (Poha Step 1 of 6)',
      },
      {
        url: '/images/projects/subah-ka-swad/gallery-2.jpg',
        alt: 'Subah Ka Swad — Live Serving & Spice Level Adjuster',
      },
      {
        url: '/images/projects/subah-ka-swad/gallery-3.jpg',
        alt: 'Subah Ka Swad — Combined Shopping List View',
      },
    ],
    links: [{ id: 'link-swad-gh', label: 'GitHub Repo', url: 'https://github.com/arpann-singh/cooking-book' }],
    nextProjectId: 'proj-cricket-proscorer',
    overviewHeading: 'Zero-Framework Culinary Utility',
    overviewBody:
      'A fast, self-contained single-page recipe book featuring live ingredient unit conversion (tsp → tbsp → cups), Mild/Medium/Hot chilli scaling, combined shopping lists, and step-by-step cook mode.',
    highlights: [
      '20 curated Indian breakfast & snack recipes with nutrition & ingredient substitutes',
      'Guided step-by-step Cook Mode with built-in step timers & completion confetti',
      'Offline-ready localStorage persistence for favorites, ratings, notes, and theme',
    ],
    stats: [
      { id: 'sk-1', value: '20 Recipes', label: 'Interactive Catalog' },
      { id: 'sk-2', value: 'Zero-Build', label: 'Single-File App' },
      { id: 'sk-3', value: 'Live Scale', label: 'Servings & Spice' },
    ],
    sortOrder: 9,
  }),
];
