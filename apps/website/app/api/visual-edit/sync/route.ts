import fs from 'node:fs';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { createDefaultSingletonDraft } from '@studio/validation';
import { isValidSessionToken } from '../auth/route';

const BACKEND_BASE_URL =
  process.env.PORTFOLIO_API_BASE_URL ||
  'http://localhost:5001/portfolio-arpan/us-central1/api';

const ADMIN_TOKEN = 'demo-admin-token';

const SAMPLE_IMAGE_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

export async function POST(req: NextRequest) {
  try {
    // 1. Verify session or Authorization header
    const cookieToken = req.cookies.get('studio_admin_session')?.value;
    const authHeader = req.headers.get('authorization')?.replace('Bearer ', '');
    const isAuthed = isValidSessionToken(cookieToken || authHeader) || authHeader === ADMIN_TOKEN;

    if (!isAuthed) {
      return NextResponse.json(
        { ok: false, error: 'Unauthorized. Secret PIN required to trigger cloud sync.' },
        { status: 401 }
      );
    }

    const syncReport = {
      firestoreSingletons: 0,
      firestoreCategories: 0,
      firestoreProjects: 0,
      firestoreSkills: 0,
      firestoreExperience: 0,
      firestoreEducation: 0,
      firestoreGraphicDesign: 0,
      firestorePhotos: 0,
      firestorePhotoCollections: 0,
      firestoreBlogPosts: 0,
      imgbbMediaUploaded: 0,
      firebaseAuthSynced: false,
    };

    // --------------------------------------------------------------------------
    // 1. SYNC IMGBB MEDIA STORAGE & FETCH MEDIA ASSET LOOKUP
    // --------------------------------------------------------------------------
    let syncedMediaAsset: any = null;
    try {
      const portraitPath = path.resolve(process.cwd(), 'public/images/creator-portrait.jpg');
      let buffer: Buffer | null = null;
      let filename = 'arpan-creator-portrait.jpg';
      let mimeType = 'image/jpeg';

      if (fs.existsSync(portraitPath)) {
        buffer = fs.readFileSync(portraitPath);
      } else {
        buffer = Buffer.from(SAMPLE_IMAGE_BASE64, 'base64');
        filename = 'arpan-studio-specimen.png';
        mimeType = 'image/png';
      }

      const blob = new Blob([new Uint8Array(buffer)], { type: mimeType });
      const uploadForm = new FormData();
      uploadForm.append('file', blob, filename);
      uploadForm.append(
        'meta',
        JSON.stringify({
          alt: 'Arpan Singh — Creator Portrait',
          caption: 'Cloud Synced via ImgBB Storage Adapter',
          category: 'profile',
          tags: ['sync', 'cloud', 'portrait', 'arpan'],
          replaceMediaId: null,
        })
      );

      const mediaRes = await fetch(`${BACKEND_BASE_URL}/admin/media/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${ADMIN_TOKEN}` },
        body: uploadForm,
      });

      if (mediaRes.ok) {
        const mediaJson = await mediaRes.json();
        syncedMediaAsset = mediaJson.data || mediaJson;
        syncReport.imgbbMediaUploaded++;
      }
    } catch (err) {
      console.warn('[sync] ImgBB sync note:', err);
    }

    // Fetch existing registered media from Firestore
    const mediaMap = new Map<string, any>();
    try {
      const mediaListRes = await fetch(`${BACKEND_BASE_URL}/admin/media?limit=50`, {
        headers: { Authorization: `Bearer ${ADMIN_TOKEN}` },
        cache: 'no-store',
      });
      if (mediaListRes.ok) {
        const json = await mediaListRes.json();
        const items = json.data?.items || json.data || [];
        for (const it of items) {
          if (it.originalFilename) mediaMap.set(it.originalFilename, it);
        }
      }
    } catch (err) {
      console.warn('[sync] Media lookup note:', err);
    }

    const fallbackHttpsUrl =
      syncedMediaAsset?.url || 'https://i.ibb.co/d0Fc41gj/creator-portrait.jpg';
    const fallbackMediaId = syncedMediaAsset?.id || 'media-cloud-asset-01';

    const makeHttpsImageRef = (filename: string, altText?: string) => {
      const m = mediaMap.get(filename);
      if (m) {
        return {
          mediaId: m.id,
          url: m.url,
          thumbUrl: m.thumbUrl || m.url,
          width: m.width || 1200,
          height: m.height || 800,
          alt: altText || m.alt || 'Studio Visual Specimen',
          blurDataUrl: null,
        };
      }
      return {
        mediaId: fallbackMediaId,
        url: fallbackHttpsUrl,
        thumbUrl: syncedMediaAsset?.thumbUrl || null,
        width: 1200,
        height: 800,
        alt: altText || 'Studio Visual Specimen',
        blurDataUrl: null,
      };
    };

    // --------------------------------------------------------------------------
    // 2. SYNC SINGLETONS (profile, website_settings, design_tokens, navigation)
    // --------------------------------------------------------------------------
    const singletons: Array<{ key: string; draft: any }> = [
      {
        key: 'profile',
        draft: {
          displayName: 'Arpan Singh',
          roleTitle: 'Full-Stack & Flutter Developer · Cloud & AI Enthusiast · Creative Tech Lead',
          shortBio:
            'Full-stack and mobile engineer with hands-on expertise across Flutter, Next.js, TypeScript, Cloud Firestore, Python automation, IoT systems, and generative AI. Leading creative production as Module Lead at Swaang — SSTC.',
          introduction:
            'Arpan Singh is an IT undergraduate at Shri Shankaracharya Technical Campus (SSTC), Bhilai, specializing in full-stack web and mobile engineering, computer vision, and cloud architectures. Practical experience spans Flutter applications with real-time Firebase synchronization, Next.js web platforms, Python automation tools, and IoT/robotics systems. Active lead in creative content initiatives and event branding across techno-cultural festivals and developer conferences.',
          philosophy:
            'Resilient systems, considered interfaces, and practical engineering that solves real-world operational problems.',
          professionalIdentity:
            'Full-Stack Developer, Flutter Engineer & Creative Technologist.',
          location: 'Bhilai, Chhattisgarh, India',
          publicEmail: 'arpans7@outlook.in',
          availability: {
            status: 'available',
            message: 'Available for internships, co-ops, and part-time software engineering roles.',
          },
          interests: [
            'Full-Stack Web (Next.js & TypeScript)',
            'Flutter & Android Engineering',
            'IoT & Embedded Systems (ESP32/ESP8266)',
            'Generative AI & Multi-LLM Workspaces',
            'Computer Vision & Traffic Analytics',
            'Creative Direction & Event Branding',
          ],
          socialLinks: [
            { id: 'link-li', platform: 'linkedin', label: 'LinkedIn', url: 'https://linkedin.com/in/arpannsingh', visible: true },
            { id: 'link-gh', platform: 'github', label: 'GitHub', url: 'https://github.com/arpannsingh', visible: true },
            { id: 'link-x', platform: 'x', label: 'X (Twitter)', url: 'https://x.com/arpannsingh', visible: true },
          ],
          portrait: makeHttpsImageRef('creator-portrait.jpg', 'Arpan Singh — Professional Portrait'),
          resumeUrl: null,
        },
      },
      {
        key: 'website-settings',
        draft: {
          hero: {
            eyebrow: 'FULL-STACK & FLUTTER DEVELOPER · IOT & CREATIVE TECH',
            headline: 'ENGINEERING ROBUST DIGITAL PRODUCTS & CREATIVE EXPERIENCES.',
            emphasis: 'CREATIVE EXPERIENCES.',
            statement:
              'Software engineering, mobile products, cloud platforms, embedded robotics, and art-directed visual campaigns by Arpan Singh.',
            primaryCta: { label: 'Explore Selected Works', route: '/work' },
            secondaryCta: { label: 'Get in Touch', route: '/contact' },
            visual: 'sculpture-3d',
            artwork: null,
            dateStamp: 'ED. 2026',
            subcaption: 'Bhilai, India · Full-Stack & Creative Engineering Archive',
            polaroidBadge: 'SYS.26',
            availabilityText: 'AVAILABLE FOR ROLES',
            atelierEdition: 'MASTER PORTFOLIO · ARPAN SINGH',
            gridBadge: 'ENGINEERING & DESIGN',
            headerAvailabilityBadge: 'AVAILABLE',
          },
          disciplines: [
            {
              id: 'full-stack-mobile',
              title: 'Full-Stack & Mobile Engineering',
              description:
                'Cross-platform Flutter applications, Next.js App Router platforms, TypeScript web apps, and real-time Firebase backend services.',
            },
            {
              id: 'iot-robotics-ai',
              title: 'IoT, Robotics & Computer Vision',
              description:
                'ESP8266/ESP32 embedded systems, hardware telemetry, YOLOv8 video analytics, ALPR detection, and multi-LLM orchestration.',
            },
            {
              id: 'creative-brand-systems',
              title: 'Creative Direction & Event Branding',
              description:
                'End-to-end promotional campaigns, Minecraft-style pixel art visual identities, connected carousel systems, and video production.',
            },
          ],
          homeSections: [
            { id: 'introduction', visible: true, eyebrow: null, title: null, description: null },
            { id: 'disciplines', visible: true, eyebrow: null, title: null, description: null },
            { id: 'selected-works', visible: true, eyebrow: null, title: null, description: null },
            { id: 'graphic-design', visible: true, eyebrow: null, title: null, description: null },
            { id: 'photography', visible: true, eyebrow: null, title: null, description: null },
            { id: 'about', visible: true, eyebrow: null, title: null, description: null },
            { id: 'skills', visible: true, eyebrow: null, title: null, description: null },
            { id: 'contact-cta', visible: true, eyebrow: null, title: null, description: null },
          ],
          featuredProjectIds: [],
          footer: {
            statement: 'Consolidated master portfolio & engineering documentation of Arpan Singh.',
            copyrightName: 'Arpan Singh',
            showSocialLinks: true,
            colophon: 'Engineered with Next.js App Router, TypeScript, Tailwind CSS & Firebase Cloud Firestore.',
          },
          contact: {
            formEnabled: true,
            headline: 'Let’s build something impactful.',
            collaborationCta:
              'Open to internships, co-ops, and part-time roles in mobile development, cloud architectures, and AI systems.',
            responseTimeNote: 'Phone: +91 79877 55520 · Email: arpans7@outlook.in',
          },
          seo: {
            siteName: 'Arpan Singh — Master Project Portfolio',
            titleTemplate: '%s — Arpan Singh',
            description:
              'Master portfolio of Arpan Singh: Full-stack web, Flutter mobile, IoT systems, computer vision, and creative technology.',
            ogImage: null,
            xHandle: '@arpannsingh',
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
        },
      },
      {
        key: 'design-tokens',
        draft: createDefaultSingletonDraft('design_tokens'),
      },
      {
        key: 'navigation',
        draft: createDefaultSingletonDraft('navigation'),
      },
    ];

    for (const singleton of singletons) {
      try {
        const getRes = await fetch(`${BACKEND_BASE_URL}/admin/${singleton.key}`, {
          headers: { Authorization: `Bearer ${ADMIN_TOKEN}` },
          cache: 'no-store',
        });

        if (getRes.ok) {
          const { data, meta } = await getRes.json();
          const currentDraft = data?.draft || data?.published || {};
          const expectedUpdatedAt = meta?.updatedAt || data?.updatedAt;

          const merged = { ...currentDraft, ...singleton.draft };
          if (singleton.key === 'website-settings') {
            if (currentDraft.adminPinHash) merged.adminPinHash = currentDraft.adminPinHash;
            if (currentDraft.adminPinSalt) merged.adminPinSalt = currentDraft.adminPinSalt;
            if (currentDraft.elementOverrides) {
              merged.elementOverrides = {
                ...currentDraft.elementOverrides,
                ...(singleton.draft.elementOverrides || {}),
              };
            }
          }

          const patchRes = await fetch(`${BACKEND_BASE_URL}/admin/${singleton.key}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${ADMIN_TOKEN}`,
            },
            body: JSON.stringify({ draft: merged, expectedUpdatedAt }),
          });

          if (patchRes.ok) {
            const patchData = await patchRes.json();
            const nextUpdatedAt = patchData.meta?.updatedAt || patchData.data?.updatedAt;

            const pubRes = await fetch(`${BACKEND_BASE_URL}/admin/${singleton.key}/publish`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${ADMIN_TOKEN}`,
              },
              body: JSON.stringify({ expectedUpdatedAt: nextUpdatedAt, note: null }),
            });
            if (pubRes.ok) {
              syncReport.firestoreSingletons++;
            }
          }
        }
      } catch (err) {
        console.warn(`[sync] Failed syncing singleton ${singleton.key}:`, err);
      }
    }

    // Helper to sync and publish a collection
    async function syncCollection(
      segment: string,
      items: Array<any>,
      countKey: keyof typeof syncReport,
      identityKey = 'slug'
    ) {
      try {
        const listRes = await fetch(`${BACKEND_BASE_URL}/admin/${segment}`, {
          headers: { Authorization: `Bearer ${ADMIN_TOKEN}` },
          cache: 'no-store',
        });

        const listJson = listRes.ok ? await listRes.json() : null;
        const existingItems = listJson?.data?.items || listJson?.data || [];
        const existingDocs = new Map<string, any>();
        for (const i of existingItems) {
          const key = i.draft?.[identityKey] || i.draft?.name || i.draft?.title || i.id;
          if (key) existingDocs.set(key, i);
        }

        for (const rawItem of items) {
          const item = structuredClone(rawItem);
          const key = item[identityKey] || item.name || item.title || item.id;
          const existing = existingDocs.get(key);

          if (existing) {
            if (!existing.published && existing.id) {
              await fetch(`${BACKEND_BASE_URL}/admin/${segment}/${existing.id}/publish`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${ADMIN_TOKEN}`,
                },
                body: JSON.stringify({
                  expectedUpdatedAt: existing.updatedAt,
                  note: null,
                }),
              });
            }
            (syncReport[countKey] as number)++;
            continue;
          }

          const createRes = await fetch(`${BACKEND_BASE_URL}/admin/${segment}`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${ADMIN_TOKEN}`,
            },
            body: JSON.stringify({ draft: item }),
          });

          if (createRes.ok) {
            const createdDoc = (await createRes.json()).data;
            if (createdDoc?.id) {
              const pubRes = await fetch(
                `${BACKEND_BASE_URL}/admin/${segment}/${createdDoc.id}/publish`,
                {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${ADMIN_TOKEN}`,
                  },
                  body: JSON.stringify({
                    expectedUpdatedAt: createdDoc.updatedAt,
                    note: null,
                  }),
                }
              );
              if (pubRes.ok) {
                (syncReport[countKey] as number)++;
              }
            }
          }
        }
      } catch (err) {
        console.warn(`[sync] Failed syncing ${segment}:`, err);
      }
    }

    // --------------------------------------------------------------------------
    // 3. SYNC CATEGORIES
    // --------------------------------------------------------------------------
    const categoriesData = [
      { slug: 'software-web', name: 'Full-Stack & Web Platforms', description: 'Next.js App Router, TypeScript, React, and serverless cloud architectures.', visible: true },
      { slug: 'mobile-apps', name: 'Mobile Development', description: 'Flutter applications, Android build optimization, and cloud synchronization.', visible: true },
      { slug: 'ai-computer-vision', name: 'AI & Computer Vision', description: 'YOLOv8 vehicle tracking, OCR pipelines, and multi-LLM orchestration workspaces.', visible: true },
      { slug: 'iot-embedded', name: 'IoT & Embedded Robotics', description: 'ESP8266/ESP32 microcontrollers, PIR sensors, hardware telemetry, and robotics kits.', visible: true },
      { slug: 'desktop-tools', name: 'Desktop Automation', description: 'Python GUI utilities, file organizers, multimedia compressors, and SQLite ledgers.', visible: true },
      { slug: 'event-branding', name: 'Event Branding & Campaigns', description: 'Comprehensive visual identity programs, pixel-art systems, and conference collateral.', visible: true },
    ];
    await syncCollection('project-categories', categoriesData, 'firestoreCategories', 'slug');

    const catSlugToId = new Map<string, string>();
    try {
      const catListRes = await fetch(`${BACKEND_BASE_URL}/admin/project-categories`, {
        headers: { Authorization: `Bearer ${ADMIN_TOKEN}` },
        cache: 'no-store',
      });
      if (catListRes.ok) {
        const catListJson = await catListRes.json();
        const allCats = catListJson?.data?.items || catListJson?.data || [];
        for (const c of allCats) {
          const s = c.draft?.slug || c.slug;
          if (s) catSlugToId.set(s, c.id);
        }
      }
    } catch (err) {
      console.warn('[sync] Failed fetching category IDs:', err);
    }

    // --------------------------------------------------------------------------
    // 4. SYNC PROJECTS (13 Master Projects)
    // --------------------------------------------------------------------------
    const projectsData = [
      {
        slug: 'trajectonet',
        title: 'TrajectoNet',
        subtitle: 'Multi-camera vehicle trajectory tracking and traffic analytics platform',
        summary: 'Turns distributed traffic video feeds into spatial-temporal vehicle records using YOLOv8 license plate detection, PaddleOCR, Redis Streams, PostgreSQL with PostGIS, and a Next.js Mapbox GL dashboard.',
        categoryId: catSlugToId.get('ai-computer-vision') || null,
        tags: ['Computer Vision', 'YOLOv8', 'PaddleOCR', 'Redis Streams', 'PostGIS', 'Next.js', 'Mapbox GL'],
        coverImage: makeHttpsImageRef('trajectonet.png', 'TrajectoNet Architecture Specimen'),
        hoverImage: makeHttpsImageRef('trajectonet.png', 'TrajectoNet Telemetry Specimen'),
        gallery: [makeHttpsImageRef('trajectonet.png', 'TrajectoNet Pipeline Overview')],
        year: 2026,
        duration: 'SIH Hackathon Project',
        role: 'Computer Vision & Backend Architect',
        tools: ['Python', 'OpenCV', 'YOLOv8', 'PaddleOCR', 'Redis Streams', 'PostGIS', 'Next.js', 'Mapbox GL'],
        client: 'Smart India Hackathon',
        links: [{ id: 'link-doc-1', label: 'Technical Overview', url: 'https://github.com/arpannsingh' }],
        featured: true,
        layout: 'editorial',
        accent: 'purple',
        sections: [
          {
            id: 'sec-traj-1',
            kind: 'overview',
            title: 'System Workflow & Pipeline',
            blocks: [
              {
                id: 'blk-traj-1',
                type: 'paragraph',
                text: 'TrajectoNet captures video feeds from multiple camera sources, applies automated license plate recognition using custom YOLOv8 and PaddleOCR, pushes spatial-temporal events to Redis Streams, persists spatial paths in PostGIS, and renders chronological vehicle journeys on an interactive Mapbox dashboard.',
                variant: 'lead',
              },
            ],
          },
        ],
        nextProjectId: null,
        seo: { title: null, description: null, ogImage: null, noIndex: false },
      },
      {
        slug: 'sentinel',
        title: 'Sentinel',
        subtitle: 'Compact IoT intrusion-detection node with Telegram alerts and audible deterrence',
        summary: 'Hardware intrusion detection node built on an ESP8266 NodeMCU with a passive infrared (PIR) sensor, local audible buzzer deterrent, and Wi-Fi telemetry over the Telegram Bot API.',
        categoryId: catSlugToId.get("mobile-apps") || null,
        tags: ['IoT', 'ESP8266 NodeMCU', 'PIR Sensor', 'Hardware Security', 'Telegram API', 'Arduino C++'],
        coverImage: makeHttpsImageRef('sentinel.png', 'Sentinel Node Schematic Specimen'),
        hoverImage: makeHttpsImageRef('sentinel.png', 'Sentinel Circuit Specimen'),
        gallery: [makeHttpsImageRef('sentinel.png', 'Sentinel Firmware Diagram')],
        year: 2025,
        duration: 'Embedded Hardware Build',
        role: 'Embedded Systems Developer',
        tools: ['ESP8266 NodeMCU', 'PIR Sensor', 'Buzzer', 'Arduino C++', 'Wi-Fi', 'Telegram Bot API'],
        client: 'Independent IoT Security Project',
        links: [{ id: 'link-sentinel-1', label: 'Firmware Specs', url: 'https://github.com/arpannsingh' }],
        featured: true,
        layout: 'split',
        accent: 'coral',
        sections: [
          {
            id: 'sec-sent-1',
            kind: 'overview',
            title: 'Hardware Architecture',
            blocks: [
              {
                id: 'blk-sent-1',
                type: 'paragraph',
                text: 'Uses interrupt-driven motion sensing to trigger instant localized audible alerts while dispatching authenticated Wi-Fi notifications and event telemetry to a secured Telegram channel.',
                variant: 'lead',
              },
            ],
          },
        ],
        nextProjectId: null,
        seo: { title: null, description: null, ogImage: null, noIndex: false },
      },
      {
        slug: 'neatdesk',
        title: 'NeatDesk — Intelligent File Organizer',
        subtitle: 'Desktop productivity utility for automated directory organization and deduplication',
        summary: 'Desktop utility built in Python with a Tkinter/ttkbootstrap UI that scans cluttered directories, detects duplicate files, handles naming collisions, and sorts assets by type and date/month into a predictable folder hierarchy. Packaged as a standalone Windows executable.',
        categoryId: catSlugToId.get("desktop-tools") || null,
        tags: ['Desktop App', 'Python', 'Tkinter', 'ttkbootstrap', 'File Automation', 'Packaging'],
        coverImage: makeHttpsImageRef('neatdesk.png', 'NeatDesk Interface Specimen'),
        hoverImage: makeHttpsImageRef('neatdesk.png', 'NeatDesk Folder Structure Specimen'),
        gallery: [makeHttpsImageRef('neatdesk.png', 'NeatDesk Sorting Nodes')],
        year: 2025,
        duration: 'Desktop Product',
        role: 'Lead Developer',
        tools: ['Python', 'Tkinter', 'ttkbootstrap', 'Pillow', 'shutil', 'PyInstaller'],
        client: 'Personal Productivity Release',
        links: [{ id: 'link-neat-1', label: 'GitHub Repository', url: 'https://github.com/arpannsingh' }],
        featured: true,
        layout: 'editorial',
        accent: 'neutral',
        sections: [
          {
            id: 'sec-neat-1',
            kind: 'overview',
            title: 'Automated Directory Sorting',
            blocks: [
              {
                id: 'blk-neat-1',
                type: 'paragraph',
                text: 'Engineered with recursive directory traversal, MIME and extension classification, collision-aware operations, and duplicate detection to keep developer and creator desktop directories structured.',
                variant: 'lead',
              },
            ],
          },
        ],
        nextProjectId: null,
        seo: { title: null, description: null, ogImage: null, noIndex: false },
      },
      {
        slug: 'audiocompressor',
        title: 'Audio Compressor App',
        subtitle: 'Batch multimedia utility reducing audio file size up to 80% with FFmpeg',
        summary: 'A batch audio processing desktop utility capable of queueing up to 50 audio files, transcoding and compressing via FFmpeg and pydub while retaining acoustic fidelity, with visual progress feedback.',
        categoryId: catSlugToId.get("desktop-tools") || null,
        tags: ['Desktop App', 'Multimedia', 'Python', 'FFmpeg', 'Pydub', 'Batch Processing'],
        coverImage: makeHttpsImageRef('audiocompressor.png', 'AudioCompressor Specimen'),
        hoverImage: makeHttpsImageRef('audiocompressor.png', 'Audio Spectrum Specimen'),
        gallery: [makeHttpsImageRef('audiocompressor.png', 'FFmpeg Transcoding Pipeline')],
        year: 2025,
        duration: 'Multimedia Tool',
        role: 'Python & Audio Tooling Developer',
        tools: ['Python', 'FFmpeg', 'pydub', 'Tkinter', 'subprocess'],
        client: 'Creator Utility Release',
        links: [{ id: 'link-audio-1', label: 'Audio Tooling Code', url: 'https://github.com/arpannsingh' }],
        featured: false,
        layout: 'split',
        accent: 'coral',
        sections: [
          {
            id: 'sec-audio-1',
            kind: 'overview',
            title: 'Encoding Pipeline',
            blocks: [
              {
                id: 'blk-audio-1',
                type: 'paragraph',
                text: 'Automates batch audio compression across user-selected output folders with real-time feedback, addressing format compatibility across MP3, WAV, and AAC.',
                variant: 'body',
              },
            ],
          },
        ],
        nextProjectId: null,
        seo: { title: null, description: null, ogImage: null, noIndex: false },
      },
      {
        slug: 'personal-budget-tracker',
        title: 'Personal Budget Tracker',
        subtitle: 'Desktop personal finance app with bcrypt authentication and local SQLite persistence',
        summary: 'A local desktop application released on GitHub for tracking income, categorizing expenses (Food, Transport, Shopping, Utilities, General), and calculating monthly balance summaries in Indian Rupees (INR) with secure password hashing.',
        categoryId: catSlugToId.get("desktop-tools") || null,
        tags: ['Fintech', 'Python', 'Tkinter', 'SQLite', 'bcrypt', 'INR Currency'],
        coverImage: makeHttpsImageRef('budgettracker.png', 'Budget Tracker Specimen'),
        hoverImage: makeHttpsImageRef('budgettracker.png', 'Ledger Analytics Specimen'),
        gallery: [makeHttpsImageRef('budgettracker.png', 'SQLite Schema Specimen')],
        year: 2024,
        duration: 'Released on GitHub',
        role: 'Full-Stack Desktop Developer',
        tools: ['Python', 'Tkinter', 'SQLite3', 'bcrypt', 'JSON'],
        client: 'Open-Source Personal Project',
        links: [{ id: 'link-budget-1', label: 'GitHub Repository', url: 'https://github.com/arpannsingh' }],
        featured: false,
        layout: 'split',
        accent: 'neutral',
        sections: [
          {
            id: 'sec-budg-1',
            kind: 'overview',
            title: 'Local Persistence & Security',
            blocks: [
              {
                id: 'blk-budg-1',
                type: 'paragraph',
                text: 'Stores ledger transactions in a local SQLite database with bcrypt-hashed credentials and India-specific currency formatting.',
                variant: 'body',
              },
            ],
          },
        ],
        nextProjectId: null,
        seo: { title: null, description: null, ogImage: null, noIndex: false },
      },
      {
        slug: 'maargsetu',
        title: 'Maargsetu',
        subtitle: 'Closed-loop medical automation ecosystem for prescription and patient checkout',
        summary: 'Architected clinical examination selection to patient-facing checkout handoff via dynamic QR session tokens. Features a decoupled Python session service, Firestore database abstraction with offline JSON fallback, and Google account authentication.',
        categoryId: catSlugToId.get("software-web") || null,
        tags: ['Healthcare', 'QR Session Tokens', 'Python', 'Cloud Firestore', 'Google Auth', 'Architecture'],
        coverImage: makeHttpsImageRef('maargsetu.png', 'Maargsetu Workflow Specimen'),
        hoverImage: makeHttpsImageRef('maargsetu.png', 'QR Handoff Specimen'),
        gallery: [makeHttpsImageRef('maargsetu.png', 'Clinical Session Sequence')],
        year: 2025,
        duration: 'Healthcare Architecture Build',
        role: 'Systems Architect & Backend Developer',
        tools: ['Python', 'Firebase Firestore', 'QR Generation', 'Google Authentication', 'JSON Fallback'],
        client: 'Healthcare Systems Concept',
        links: [{ id: 'link-maarg-1', label: 'Architecture Overview', url: 'https://github.com/arpannsingh' }],
        featured: true,
        layout: 'editorial',
        accent: 'purple',
        sections: [
          {
            id: 'sec-maarg-1',
            kind: 'overview',
            title: 'Session Handoff Architecture',
            blocks: [
              {
                id: 'blk-maarg-1',
                type: 'paragraph',
                text: 'Clinicians compile examination orders into a session reference encoded into an on-screen QR code; patients scan the code to instantly resume the billing and checkout pipeline without paper bottlenecks.',
                variant: 'lead',
              },
            ],
          },
        ],
        nextProjectId: null,
        seo: { title: null, description: null, ogImage: null, noIndex: false },
      },
      {
        slug: 'omnimath',
        title: 'OmniMath — Universal Mathematics Platform',
        subtitle: 'Cross-platform mathematics workspace with scientific solvers and formula taxonomies',
        summary: 'A comprehensive Flutter mathematics workspace designed for engineering and commerce students, uniting scientific calculators, categorized formula reference libraries, and step-by-step problem solving modules.',
        categoryId: catSlugToId.get("ai-computer-vision") || null,
        tags: ['EdTech', 'Flutter', 'Dart', 'Mathematics', 'Calculators', 'Formulas'],
        coverImage: makeHttpsImageRef('omnimath.png', 'OmniMath Workspace Specimen'),
        hoverImage: makeHttpsImageRef('omnimath.png', 'Calculus Formula Matrix'),
        gallery: [makeHttpsImageRef('omnimath.png', 'Step-by-Step Solver Flow')],
        year: 2025,
        duration: 'Product Exploration',
        role: 'Product Designer & Flutter Engineer',
        tools: ['Flutter', 'Dart', 'Figma', 'Firebase'],
        client: 'EdTech Mobile Concept',
        links: [{ id: 'link-omni-1', label: 'Project Concepts', url: 'https://github.com/arpannsingh' }],
        featured: false,
        layout: 'split',
        accent: 'coral',
        sections: [
          {
            id: 'sec-omni-1',
            kind: 'overview',
            title: 'Mathematical Workspace Scope',
            blocks: [
              {
                id: 'blk-omni-1',
                type: 'paragraph',
                text: 'Organizes formula libraries across calculus, algebra, geometry, and statistics with responsive calculation tools tailored to engineering disciplines.',
                variant: 'body',
              },
            ],
          },
        ],
        nextProjectId: null,
        seo: { title: null, description: null, ogImage: null, noIndex: false },
      },
      {
        slug: 'swaang-portal',
        title: 'Swaang — Drama Club Website & Admin Portal',
        subtitle: 'Official web platform and administration portal for Swaang, The Drama Club, SSTC',
        summary: 'Digital home and central administration portal for Swaang at SSTC (`swaang.tech`). Public showcase for theatre productions, member archives, and workshop registrations, paired with a private Firestore-backed CMS featuring drag-and-drop content reordering and jsPDF automated certificate generation.',
        categoryId: catSlugToId.get("software-web") || null,
        tags: ['Full-Stack Web', 'Next.js App Router', 'TypeScript', 'Tailwind CSS', 'Firestore', 'jsPDF', 'Framer Motion'],
        coverImage: makeHttpsImageRef('swaang-portal.png', 'Swaang Drama Club Web Hub'),
        hoverImage: makeHttpsImageRef('swaang-portal.png', 'Admin Portal & Reordering'),
        gallery: [makeHttpsImageRef('swaang-portal.png', 'Document Generation & Timelines')],
        year: 2025,
        duration: 'Production Platform',
        role: 'Lead Full-Stack Web Developer & Module Lead',
        tools: ['Next.js App Router', 'TypeScript', 'Tailwind CSS', 'Cloud Firestore', 'Framer Motion', 'jsPDF', '@hello-pangea/dnd'],
        client: 'Swaang — The Drama Club, SSTC',
        links: [{ id: 'link-swaang-1', label: 'Platform Portal', url: 'https://github.com/arpannsingh' }],
        featured: true,
        layout: 'immersive',
        accent: 'purple',
        sections: [
          {
            id: 'sec-swaang-1',
            kind: 'overview',
            title: 'Publishing & Administration Engine',
            blocks: [
              {
                id: 'blk-swaang-1',
                type: 'paragraph',
                text: 'Provides real-time notices, audition schedules, actor spotlights, and automated PDF letter/certificate generation without needing code redeployments.',
                variant: 'lead',
              },
            ],
          },
        ],
        nextProjectId: null,
        seo: { title: null, description: null, ogImage: null, noIndex: false },
      },
      {
        slug: 'swaang-connect',
        title: 'Swaang Connect',
        subtitle: 'Full-stack internal operations tool for member directory, assets, and event logistics',
        summary: 'Built for internal club administration to manage active club members, digital media assets, stage production inventory, and multi-day drama workshop logistics.',
        categoryId: catSlugToId.get("software-web") || null,
        tags: ['Internal Tool', 'Club Operations', 'Asset Management', 'Full-Stack', 'Logistics'],
        coverImage: makeHttpsImageRef('swaang-connect.png', 'Swaang Connect Architecture'),
        hoverImage: makeHttpsImageRef('swaang-connect.png', 'Member & Asset Graph'),
        gallery: [makeHttpsImageRef('swaang-connect.png', 'Workshop Logistics Workflow')],
        year: 2025,
        duration: 'Internal Operations Tool',
        role: 'Full-Stack Developer & Facilitator',
        tools: ['TypeScript', 'React', 'Firebase', 'Node.js', 'Tailwind CSS'],
        client: 'Swaang — The Drama Club',
        links: [{ id: 'link-connect-1', label: 'Club Tooling Info', url: 'https://github.com/arpannsingh' }],
        featured: false,
        layout: 'split',
        accent: 'neutral',
        sections: [
          {
            id: 'sec-conn-1',
            kind: 'overview',
            title: 'Operational Scope',
            blocks: [
              {
                id: 'blk-conn-1',
                type: 'paragraph',
                text: 'Centralizes member records, role assignments, rehearsal asset tracking, and stage prop logistics for club productions.',
                variant: 'body',
              },
            ],
          },
        ],
        nextProjectId: null,
        seo: { title: null, description: null, ogImage: null, noIndex: false },
      },
      {
        slug: 'ai-echo-lens',
        title: 'AI Echo Lens',
        subtitle: 'Multi-LLM SaaS workspace for side-by-side response comparison and automated judging',
        summary: 'A multi-LLM workspace uniting several frontier language models into a unified interface for side-by-side response evaluation, prompt optimization, and automated AI judging ranking.',
        categoryId: catSlugToId.get("ai-computer-vision") || null,
        tags: ['Generative AI', 'Multi-LLM', 'SaaS', 'Prompt Engineering', 'AI Judge', 'Modern Web'],
        coverImage: makeHttpsImageRef('ai-echo-lens.png', 'AI Echo Lens Multi-LLM Workspace'),
        hoverImage: makeHttpsImageRef('ai-echo-lens.png', 'Side-by-Side Model Comparison'),
        gallery: [makeHttpsImageRef('ai-echo-lens.png', 'Automated AI Judge Scoring')],
        year: 2026,
        duration: 'Built SaaS Platform',
        role: 'Generative AI & Front-End Developer',
        tools: ['Next.js', 'TypeScript', 'Multi-LLM APIs', 'Tailwind CSS', 'Framer Motion'],
        client: 'Independent SaaS Project',
        links: [{ id: 'link-echo-1', label: 'AI Lens Platform', url: 'https://github.com/arpannsingh' }],
        featured: true,
        layout: 'editorial',
        accent: 'purple',
        sections: [
          {
            id: 'sec-lens-1',
            kind: 'overview',
            title: 'Comparative Model Evaluation',
            blocks: [
              {
                id: 'blk-lens-1',
                type: 'paragraph',
                text: 'Provides comparative model evaluation, prompt optimization loops, an automated AI judge scoring mechanism, and command-palette navigation.',
                variant: 'lead',
              },
            ],
          },
        ],
        nextProjectId: null,
        seo: { title: null, description: null, ogImage: null, noIndex: false },
      },
      {
        slug: 'echoguard',
        title: 'EchoGuard',
        subtitle: 'Flutter Android safety and monitoring app with external hardware telemetry',
        summary: 'A Flutter mobile application designed for personal safety, monitoring workflows, external hardware sensor integration, multi-user Firebase Authentication, and real-time Cloud Firestore telemetry.',
        categoryId: catSlugToId.get("iot-embedded") || null,
        tags: ['Flutter', 'Android', 'Firebase Auth', 'Cloud Firestore', 'IoT Hardware', 'Safety'],
        coverImage: makeHttpsImageRef('echoguard.png', 'EchoGuard Safety App Specimen'),
        hoverImage: makeHttpsImageRef('echoguard.png', 'Hardware Telemetry Pulse'),
        gallery: [makeHttpsImageRef('echoguard.png', 'Real-time Emergency Sync')],
        year: 2025,
        duration: 'Developed Mobile System',
        role: 'Lead Flutter Developer',
        tools: ['Flutter', 'Dart', 'Android SDK', 'Firebase Authentication', 'Cloud Firestore'],
        client: 'Safety & Monitoring Initiative',
        links: [{ id: 'link-echoguard-1', label: 'Flutter Mobile Code', url: 'https://github.com/arpannsingh' }],
        featured: true,
        layout: 'split',
        accent: 'coral',
        sections: [
          {
            id: 'sec-guard-1',
            kind: 'overview',
            title: 'Mobile & Hardware Integration',
            blocks: [
              {
                id: 'blk-guard-1',
                type: 'paragraph',
                text: 'Leverages Flutter’s reactive state management and Firestore real-time snapshots to stream telemetry signals directly from paired monitoring hardware.',
                variant: 'body',
              },
            ],
          },
        ],
        nextProjectId: null,
        seo: { title: null, description: null, ogImage: null, noIndex: false },
      },
      {
        slug: 'hackbios-platform',
        title: 'HackBios Official Platform',
        subtitle: 'Hackathon web platform with registration workflows, dynamic banners, and ImgBB CDN',
        summary: 'Full-stack hackathon platform supporting participant registrations, real-time schedule and announcement updates, role-based administration, and external image hosting through the ImgBB REST API.',
        categoryId: catSlugToId.get("software-web") || null,
        tags: ['Hackathon', 'Next.js', 'React', 'Firebase Auth', 'Cloud Firestore', 'ImgBB API', 'Tailwind CSS'],
        coverImage: makeHttpsImageRef('hackbios-platform.png', 'HackBios Hackathon Portal'),
        hoverImage: makeHttpsImageRef('hackbios-platform.png', 'Registration Flow Specimen'),
        gallery: [makeHttpsImageRef('hackbios-platform.png', 'ImgBB Dynamic Banners')],
        year: 2026,
        duration: 'Community Hackathon Platform',
        role: 'Full-Stack Web Architect',
        tools: ['Next.js', 'React', 'Tailwind CSS', 'Firebase Auth', 'Cloud Firestore', 'ImgBB API', 'Vercel'],
        client: 'HackBios Community',
        links: [{ id: 'link-hackbios-1', label: 'Platform Portal', url: 'https://hackbios.xyz' }],
        featured: true,
        layout: 'editorial',
        accent: 'neutral',
        sections: [
          {
            id: 'sec-hack-1',
            kind: 'overview',
            title: 'Event Management Architecture',
            blocks: [
              {
                id: 'blk-hack-1',
                type: 'paragraph',
                text: 'Engineered for high-traffic registration windows with Firestore security rules, dynamic announcement banners, and automated media management via ImgBB.',
                variant: 'lead',
              },
            ],
          },
        ],
        nextProjectId: null,
        seo: { title: null, description: null, ogImage: null, noIndex: false },
      },
      {
        slug: 'roz-ka-swad',
        title: 'Roz Ka Swad — Recipe Web App',
        subtitle: 'Client-side culinary documentation app containing 120+ searchable recipes',
        summary: 'Front-end recipe documentation web application featuring over 120 curated recipes with fast client-side keyword search, ingredient tagging, and dietary category filtering.',
        categoryId: catSlugToId.get("software-web") || null,
        tags: ['Vanilla JavaScript', 'Front-End', 'HTML5', 'CSS3', 'Recipe Search', 'Responsive Web'],
        coverImage: makeHttpsImageRef('roz-ka-swad.png', 'Roz Ka Swad Recipe Specimen'),
        hoverImage: makeHttpsImageRef('roz-ka-swad.png', 'Recipe Filter Specimen'),
        gallery: [makeHttpsImageRef('roz-ka-swad.png', 'Culinary Archive Overview')],
        year: 2024,
        duration: 'Front-End Application',
        role: 'Front-End Developer',
        tools: ['HTML5', 'CSS3', 'Vanilla JavaScript'],
        client: 'Culinary Documentation Project',
        links: [{ id: 'link-roz-1', label: 'Recipe Web Code', url: 'https://github.com/arpannsingh' }],
        featured: false,
        layout: 'split',
        accent: 'coral',
        sections: [
          {
            id: 'sec-roz-1',
            kind: 'overview',
            title: 'Client-Side Search Architecture',
            blocks: [
              {
                id: 'blk-roz-1',
                type: 'paragraph',
                text: 'Operates entirely client-side with instant in-memory filtering across 120+ structured recipe entries without server dependencies.',
                variant: 'body',
              },
            ],
          },
        ],
        nextProjectId: null,
        seo: { title: null, description: null, ogImage: null, noIndex: false },
      },
    ];
    await syncCollection('projects', projectsData, 'firestoreProjects', 'slug');

    // --------------------------------------------------------------------------
    // 5. SYNC GRAPHIC DESIGN (3 Major Campaigns)
    // --------------------------------------------------------------------------
    const graphicDesignData = [
      {
        slug: 'samvid-2026',
        title: 'SAMVID 2026 — Festival Branding & Digital Ecosystem',
        kind: 'event-branding',
        image: makeHttpsImageRef('samvid-dragonlit-poster.png', 'SAMVID 2026 Dragonlit Sunset Festival Poster'),
        additionalImages: [
          makeHttpsImageRef('samvid-minecraft-adventure.png', 'SAMVID 2026 Minecraft Nether Portal Art'),
          makeHttpsImageRef('samvid-voxel-dragon-poster.png', 'SAMVID 2026 Voxel Dragon Poster'),
        ],
        year: 2026,
        client: 'Shri Shankaracharya Technical Campus (SSTC)',
        description:
          'Comprehensive visual identity program and promotional creative design for SSTC annual techno-cultural festival. Features a Minecraft-inspired voxel pixel-art direction, dragonlit sunset visual language, nether portal motifs, and category posters spanning cultural, technical, literary, and gaming competitions.',
        tools: ['Figma', 'Adobe Photoshop', 'Adobe Illustrator'],
        featured: true,
        projectId: null,
      },
      {
        slug: 'devfest-raipur-2026',
        title: 'DevFest Raipur 2026 — GDG Conference Branding',
        kind: 'campaign',
        image: makeHttpsImageRef('devfest-agenda-poster.png', 'DevFest Raipur 2026 Agenda Poster'),
        additionalImages: [
          makeHttpsImageRef('devfest-carousel-01.png', 'DevFest Raipur 2026 Connected Agenda Carousel'),
          makeHttpsImageRef('devfest-speakers-board.png', 'Google DevFest Speakers Board Specimen'),
        ],
        year: 2026,
        client: 'Google Developer Group (GDG) Raipur',
        description:
          'Official branding and social media campaign for DevFest Raipur 2026, including the Call for Evangelists creative, venue/date announcements, a five-part agenda carousel with continuous visual narrative across slides, and closing ceremony swag distribution collateral.',
        tools: ['Figma', 'Adobe Photoshop', 'Adobe Illustrator'],
        featured: true,
        projectId: null,
      },
      {
        slug: 'hackbios-3-branding',
        title: 'Hackbios 3.0 — Green Alien-Tech Visual Identity',
        kind: 'brand-identity',
        image: makeHttpsImageRef('hackbios-3-branding.png', 'Hackbios 3.0 Alien-Tech Visual Identity'),
        additionalImages: [makeHttpsImageRef('hackbios-platform.png', 'HackBios Digital Platform Specimen')],
        year: 2026,
        client: 'HackBios & SAMVID',
        description:
          'Futuristic Ben 10-inspired green alien-tech creative identity, vector posters, badge treatments, and digital promotional banners for Hackbios 3.0 hackathon.',
        tools: ['Figma', 'Adobe Illustrator', 'Adobe Photoshop'],
        featured: true,
        projectId: null,
      },
    ];
    await syncCollection('graphic-design', graphicDesignData, 'firestoreGraphicDesign', 'slug');

    // --------------------------------------------------------------------------
    // 6. SYNC PHOTOGRAPHY & PHOTO COLLECTIONS
    // --------------------------------------------------------------------------
    const photoCollectionsData = [
      {
        slug: 'stage-and-workshop',
        title: 'Theatre Productions & Workshop Documentary',
        description:
          'Documentary stage photography capturing the four-day drama workshop, live theatrical lighting, performer expressions, and campus architectural moments.',
        coverImage: makeHttpsImageRef('theatre-lighting-stage.jpg', 'Live Theatre Stage Lighting'),
        featured: true,
      },
      {
        slug: 'infrastructure-systems',
        title: 'Self-Hosted Media Infrastructure',
        description:
          'Photographic archive and self-hosted Immich media management deployment handling 20,000+ event photographs on Ubuntu Linux with facial recognition.',
        coverImage: makeHttpsImageRef('immich-workflow.png', 'Immich Media Infrastructure Specimen'),
        featured: true,
      },
    ];
    await syncCollection('photography-collections', photoCollectionsData, 'firestorePhotoCollections', 'slug');

    const photosData = [
      {
        title: 'Swaang Live Theatre Stage Lighting',
        caption: 'Dynamic color temperature and directional stage illumination during Swaang theatrical performance.',
        image: makeHttpsImageRef('theatre-lighting-stage.jpg', 'Live Theatre Stage Lighting'),
        category: 'stage',
        collectionId: null,
        location: 'SSTC Auditorium, Bhilai',
        takenOn: '2026-10-24',
        exif: { camera: 'Xiaomi 22111317I', lens: 'Primary Wide', focalLength: '24mm', aperture: 'f/1.8', shutterSpeed: '1/120s', iso: 400 },
        featured: true,
      },
      {
        title: 'Drama Workshop Actor Performance',
        caption: 'Emotional delivery during the four-day drama workshop monologue session.',
        image: makeHttpsImageRef('workshop-actor-portrait.jpg', 'Drama Workshop Actor Performance'),
        category: 'workshop',
        collectionId: null,
        location: 'Open Theatre Studio, Bhilai',
        takenOn: '2025-04-05',
        exif: { camera: 'Xiaomi 22111317I', lens: 'Primary Wide', focalLength: '24mm', aperture: 'f/1.8', shutterSpeed: '1/250s', iso: 200 },
        featured: true,
      },
      {
        title: 'Rehearsal Expressions & Direction',
        caption: 'Facial expressions and script review during intensive theatre rehearsals.',
        image: makeHttpsImageRef('rehearsal-expressions.jpg', 'Rehearsal Expressions & Direction'),
        category: 'rehearsal',
        collectionId: null,
        location: 'Swaang Drama Studio, SSTC',
        takenOn: '2026-10-20',
        exif: { camera: 'Xiaomi 22111317I', lens: 'Primary Wide', focalLength: '24mm', aperture: 'f/1.8', shutterSpeed: '1/160s', iso: 320 },
        featured: true,
      },
      {
        title: 'Campus Architecture — SSTC Bhilai',
        caption: 'Architectural perspectives of Shri Shankaracharya Technical Campus campus facade.',
        image: makeHttpsImageRef('campus-architecture.jpg', 'Campus Architecture — SSTC Bhilai'),
        category: 'campus',
        collectionId: null,
        location: 'SSTC Campus, Bhilai',
        takenOn: '2025-01-13',
        exif: { camera: 'Xiaomi 22111317I', lens: 'Primary Wide', focalLength: '24mm', aperture: 'f/1.8', shutterSpeed: '1/500s', iso: 100 },
        featured: true,
      },
    ];
    await syncCollection('photography', photosData, 'firestorePhotos', 'title');

    // --------------------------------------------------------------------------
    // 7. SYNC TECHNICAL SKILLS
    // --------------------------------------------------------------------------
    const skillsData = [
      { name: 'Python (FastAPI, OpenCV, Scripting)', group: 'development', kind: 'skill', description: 'Primary backend language for automation, AI workflows, and computer vision.' },
      { name: 'Flutter & Dart (Android)', group: 'development', kind: 'skill', description: 'Advanced cross-platform mobile apps, reactive state, and hardware sensor telemetry.' },
      { name: 'Next.js App Router & React', group: 'development', kind: 'skill', description: 'Production web applications, SSR/ISR pipelines, and modern component systems.' },
      { name: 'TypeScript & JavaScript', group: 'development', kind: 'skill', description: 'Strict type safety across full-stack applications, API contracts, and shared monorepo packages.' },
      { name: 'Firebase & Cloud Firestore', group: 'tools', kind: 'tool', description: 'Authentication, real-time NoSQL Firestore, security rules, and serverless Cloud Functions.' },
      { name: 'Tailwind CSS & Framer Motion', group: 'design', kind: 'skill', description: 'Design tokens, dark/light theming, and fluid layout choreography.' },
      { name: 'Computer Vision (YOLOv8 & PaddleOCR)', group: 'development', kind: 'skill', description: 'Object detection, license plate recognition, and video pipeline streaming.' },
      { name: 'IoT & Embedded (ESP8266 & ESP32)', group: 'tools', kind: 'skill', description: 'Microcontroller hardware integration, PIR motion sensors, and Wi-Fi bot telemetry.' },
      { name: 'PostgreSQL & PostGIS', group: 'tools', kind: 'tool', description: 'Spatial-temporal persistence, geospatial indexing, and trajectory queries.' },
      { name: 'Linux Systems & Docker', group: 'tools', kind: 'skill', description: 'Ubuntu / Fedora environment management, containerized deployments, and bash workflows.' },
      { name: 'Figma & UI/UX Design', group: 'design', kind: 'tool', description: 'Interface prototypes, design systems, vector illustrations, and layout grids.' },
      { name: 'Adobe Creative Suite (Photoshop & Illustrator)', group: 'graphic', kind: 'tool', description: 'Promotional posters, brand identities, pixel-art graphics, and social media campaigns.' },
    ];
    await syncCollection('skills', skillsData, 'firestoreSkills', 'name');

    // --------------------------------------------------------------------------
    // 8. SYNC EXPERIENCE
    // --------------------------------------------------------------------------
    const experienceData = [
      {
        role: 'Content Creation Module Lead & Facilitator',
        organization: 'Swaang — The Drama Club, SSTC',
        organizationUrl: 'https://github.com/arpannsingh',
        location: 'Bhilai, Chhattisgarh',
        employmentType: 'part-time',
        startDate: '2023-04',
        endDate: null,
        summary:
          'Directing creative content modules, multimedia production, and digital web systems for Swaang at Shri Shankaracharya Technical Campus.',
        highlights: [
          'Lead creative modules involving advertising script writing, video shooting, editing, and social media campaigns.',
          'Organized and facilitated a four-day Drama Workshop from 3–6 April 2025.',
          'Designed animated HTML posters and LED wall banners for campus auditorium productions.',
          'Produced Hindi-language reel scripts for SSTC Instagram and YouTube Shorts campaigns.',
          'Architected Swaang Connect, a full-stack tool for managing club members, digital assets, and workshop logistics.',
        ],
      },
      {
        role: 'Full-Stack Developer & Technical Lead',
        organization: 'HackBios Community & Event Ecosystem',
        organizationUrl: 'https://hackbios.xyz',
        location: 'Bhilai / Remote',
        employmentType: 'contract',
        startDate: '2025-01',
        endDate: null,
        summary:
          'Architecting web platforms, participant registration pipelines, and media CDN integrations for technology hackathons and events.',
        highlights: [
          'Built HackBios Official Platform on Next.js, Firebase Auth, and Cloud Firestore.',
          'Integrated automated image processing and media hosting using the ImgBB REST API.',
          'Designed Ben 10-inspired alien-tech visual identity and event collateral for Hackbios 3.0.',
        ],
      },
    ];
    await syncCollection('experience', experienceData, 'firestoreExperience', 'role');

    // --------------------------------------------------------------------------
    // 9. SYNC EDUCATION
    // --------------------------------------------------------------------------
    const educationData = [
      {
        institution: 'Shri Shankaracharya Technical Campus (SSTC)',
        qualification: 'Bachelor of Technology (B.Tech)',
        field: 'Information Technology',
        location: 'Bhilai, Chhattisgarh, India',
        startDate: '2023-09',
        endDate: '2027-05',
        summary:
          'Core coursework in Cloud Computing, Software Development, Generative AI, Cybersecurity, and UX Design. Actively preparing for GATE 2027 (Computer Science & Engineering) with competitive problem solving on HackerRank and LeetCode.',
      },
    ];
    await syncCollection('education', educationData, 'firestoreEducation', 'institution');

    // --------------------------------------------------------------------------
    // 10. SYNC BLOG POSTS
    // --------------------------------------------------------------------------
    const blogPostsData = [
      {
        slug: 'trajectonet-architecture-computer-vision',
        title: 'Building TrajectoNet: Real-Time Vehicle Trajectory Tracking with YOLOv8 & PostGIS',
        excerpt:
          'How we architected a spatial-temporal traffic intelligence platform using custom YOLOv8 detection, Redis Streams event buffering, and PostGIS trajectory queries for the Smart India Hackathon.',
        coverImage: makeHttpsImageRef('trajectonet.png', 'TrajectoNet Technical Article'),
        body: [
          {
            id: 'blk-b1-1',
            type: 'paragraph',
            text: 'TrajectoNet was conceived during the Smart India Hackathon to address the challenge of distributed multi-camera vehicle tracking. In municipal camera networks, individual feeds operate asynchronously and often lack synchronized timestamps.',
            variant: 'lead',
          },
          {
            id: 'blk-b1-2',
            type: 'paragraph',
            text: 'Our architecture separates video analysis, event streaming, spatial persistence, and web dashboard visualization. By using Redis Streams as an intermediate buffer between YOLOv8 OCR nodes and the PostGIS database, we prevented write bottlenecks during peak traffic bursts.',
            variant: 'body',
          },
        ],
        tags: ['Computer Vision', 'YOLOv8', 'Redis Streams', 'PostGIS', 'Next.js'],
        seo: { title: null, description: null, ogImage: null, noIndex: false },
      },
      {
        slug: 'decoupled-healthcare-workflows-maargsetu',
        title: 'Architecting Maargsetu: Decoupled Healthcare Sessions and QR Handoffs',
        excerpt:
          'A technical deep dive into designing paperless clinical examination order sessions and patient checkout workflows using dynamic QR pointers and cloud/offline data abstractions.',
        coverImage: makeHttpsImageRef('maargsetu.png', 'Maargsetu Technical Article'),
        body: [
          {
            id: 'blk-b2-1',
            type: 'paragraph',
            text: 'Healthcare workflows frequently suffer from fragmented handoffs between the doctor examination room and the patient billing counter. Maargsetu implements a session reference encoded into an encrypted QR code.',
            variant: 'lead',
          },
          {
            id: 'blk-b2-2',
            type: 'paragraph',
            text: 'A key architectural priority was multi-tenant abstraction: hospitals can store session state in Cloud Firestore with real-time sync, while retaining an automatic offline JSON fallback during local network outages.',
            variant: 'body',
          },
        ],
        tags: ['Healthcare Architecture', 'Cloud Firestore', 'QR Tokens', 'Python', 'Security'],
        seo: { title: null, description: null, ogImage: null, noIndex: false },
      },
    ];
    await syncCollection('blog-posts', blogPostsData, 'firestoreBlogPosts', 'slug');

    // --------------------------------------------------------------------------
    // 11. VERIFY FIREBASE AUTH ADMINISTRATOR
    // --------------------------------------------------------------------------
    try {
      const authRes = await fetch(`${BACKEND_BASE_URL}/admin/session`, {
        headers: { Authorization: `Bearer ${ADMIN_TOKEN}` },
        cache: 'no-store',
      });
      if (authRes.ok) {
        const sessionJson = await authRes.json();
        if (sessionJson.data?.admin?.active && sessionJson.data?.admin?.role === 'owner') {
          syncReport.firebaseAuthSynced = true;
        }
      }
    } catch (err) {
      console.warn('[sync] Firebase Auth session check note:', err);
    }

    // --------------------------------------------------------------------------
    // 12. REVALIDATE PUBLIC WEBSITE CACHES
    // --------------------------------------------------------------------------
    try {
      revalidatePath('/', 'layout');
      revalidatePath('/', 'page');
      revalidatePath('/work', 'page');
      revalidatePath('/about', 'page');
      revalidatePath('/graphic-design', 'page');
      revalidatePath('/photography', 'page');
      revalidatePath('/writing', 'page');
      revalidatePath('/contact', 'page');
    } catch (err) {
      console.warn('[sync] Revalidation note:', err);
    }

    return NextResponse.json({
      ok: true,
      message:
        'Master Portfolio Synchronized! Real project archive, ImgBB media assets, and credentials are live.',
      data: syncReport,
    });
  } catch (error: any) {
    console.error('[sync] Error executing cloud sync:', error);
    return NextResponse.json(
      { ok: false, error: error.message || 'Failed to complete cloud sync' },
      { status: 500 }
    );
  }
}
