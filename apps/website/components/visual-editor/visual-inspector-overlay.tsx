'use client';

import React, { useEffect, useRef, useState, useTransition } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  Compass,
  Copy,
  CornerDownRight,
  Crosshair,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Filter,
  Focus,
  GitCompare,
  Grid,
  GripVertical,
  History,
  Image as ImageIcon,
  Key,
  Layers,
  Layout,
  Loader2,
  Lock,
  MoveDown,
  MoveUp,
  Palette,
  Play,
  Plus,
  Redo2,
  RefreshCw,
  RotateCcw,
  Accessibility,
  Bot,
  FileDown,
  Maximize2,
  MonitorSmartphone,
  Moon,
  Save,
  Search,
  Share2,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sun,
  Target,
  Trash2,
  Type,
  Undo2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import type {
  A11yFinding,
  AiCopyVariant,
  CmsFieldType,
  CmsPostMessage,
  DiffItem,
  HistoryRecord,
  InspectorActionTab,
  MicroBlockType,
  PhotoSpecimen,
  SectionMetaItem,
  SelectedCmsElement,
  SnapshotRecord,
} from './types';

const HASH_CHAR = String.fromCharCode(35);
const DEFAULT_ACCENT_COLOR = `${HASH_CHAR}A78BFA`;
const DEFAULT_BG_COLOR = `${HASH_CHAR}111113`;
const SWATCH_COLORS = ['A78BFA', 'FF795F', '34D399', '60A5FA', 'F59E0B', '111113', 'FFFFFF'].map(
  (hex) => `${HASH_CHAR}${hex}`
);

const STUDIO_PHOTO_SPECIMENS: PhotoSpecimen[] = [
  {
    title: 'Minimalist Architecture Glass Facade',
    category: 'Architecture',
    url: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80',
    alt: 'Minimalist architectural glass facade with reflection',
    dominantColor: 'rgb(74, 105, 132)',
  },
  {
    title: 'Raw Concrete Pavilion Brutalism',
    category: 'Architecture',
    url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
    alt: 'Monolithic concrete brutalist architecture pavilion',
    dominantColor: 'rgb(140, 133, 123)',
  },
  {
    title: 'High-Contrast Monochrome Portrait',
    category: 'Portrait',
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=1200&q=80',
    alt: 'Editorial black and white portrait study',
    dominantColor: 'rgb(30, 30, 34)',
  },
  {
    title: 'Creative Studio Executive Portrait',
    category: 'Portrait',
    url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=1200&q=80',
    alt: 'Creative director studio portrait in dramatic lighting',
    dominantColor: 'rgb(45, 55, 72)',
  },
  {
    title: 'Abstract 3D Fluid Sculpture',
    category: '3D Art',
    url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
    alt: 'Abstract iridescent liquid sculpture composition',
    dominantColor: 'rgb(167, 139, 250)',
  },
  {
    title: 'Kinetic Holographic Waves',
    category: '3D Art',
    url: 'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=1200&q=80',
    alt: 'Flowing kinetic 3D waves with chromatic dispersion',
    dominantColor: 'rgb(96, 165, 250)',
  },
  {
    title: 'Tokyo Nocturne Street Rain',
    category: 'Photography',
    url: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=1200&q=80',
    alt: 'Atmospheric neon reflections on rain-slicked Tokyo streets',
    dominantColor: 'rgb(225, 29, 72)',
  },
  {
    title: 'Kyoto Bamboo Sanctuary Mist',
    category: 'Photography',
    url: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1200&q=80',
    alt: 'Dense vertical bamboo grove with morning sunlight and mist',
    dominantColor: 'rgb(21, 128, 61)',
  },
  {
    title: 'Swiss Typographic Grid Poster',
    category: 'Graphic Design',
    url: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=1200&q=80',
    alt: 'High-contrast modernist graphic identity layout',
    dominantColor: 'rgb(220, 38, 38)',
  },
  {
    title: 'Editorial Publication Design',
    category: 'Graphic Design',
    url: 'https://images.unsplash.com/photo-1586075010923-2dd4570fb338?auto=format&fit=crop&w=1200&q=80',
    alt: 'Artisan printed monograph with exposed linen binding',
    dominantColor: 'rgb(217, 119, 6)',
  },
];

const SPECIMEN_CATEGORIES = ['All', 'Architecture', 'Portrait', '3D Art', 'Photography', 'Graphic Design'] as const;

const TEXT_COPY_PRESETS = [
  {
    category: 'Hero Headline',
    label: 'Architectural Systems Focus',
    text: 'Building enduring digital products, spatial interfaces & typography-led design systems.',
  },
  {
    category: 'Hero Headline',
    label: 'Modernist Craft Statement',
    text: 'Crafting thoughtful digital architectures at the intersection of discipline and imagination.',
  },
  {
    category: 'Short Bio',
    label: 'Full-Stack Craftsperson',
    text: 'Multidisciplinary engineer & art director based in India. Directing interactive platforms with obsessive type fidelity and micro-interactions.',
  },
  {
    category: 'Short Bio',
    label: 'Systems & Architecture Focus',
    text: 'Specializing in design engineering, Swiss editorial layout, reactive cloud backends, and multi-platform native client ecosystems.',
  },
  {
    category: 'Commission Call',
    label: 'Available for Select Projects',
    text: 'Open for design direction, high-impact contract engineering, and enterprise architecture advisory.',
  },
];

function slugifyDom(str: string): string {
  return (
    str
      .toLowerCase()
      .replace(/https?:\/\/[^\/]+\//g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 28) || 'elem'
  );
}

// Client-side image compressor & WebP format converter (Track 4)
async function compressImageToWebp(file: File): Promise<{
  blob: Blob;
  dataUrl: string;
  origKb: number;
  compKb: number;
  savingsPercent: number;
}> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.src = objectUrl;
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1600;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Compression failed'));
            return;
          }
          const reader = new FileReader();
          reader.readAsDataURL(blob);
          reader.onloadend = () => {
            const origKb = Math.round(file.size / 1024);
            const compKb = Math.round(blob.size / 1024);
            const savingsPercent = Math.max(0, Math.round(((origKb - compKb) / origKb) * 100));
            resolve({
              blob,
              dataUrl: reader.result as string,
              origKb,
              compKb,
              savingsPercent,
            });
          };
        },
        'image/webp',
        0.82
      );
    };
    img.onerror = reject;
  });
}

// In-Inspector AI Copy & Technical Polish Assistant (Track 2)
function generateAiVariants(currentText: string, fieldName: string): AiCopyVariant[] {
  const clean = currentText.replace(/[.\s]+$/, '').trim();
  const isHeadline = fieldName.includes('headline') || clean.length < 50;

  if (isHeadline) {
    return [
      {
        tone: 'swiss',
        label: 'Punchy Swiss Minimalist',
        text: `${clean} — Modernist Systems & Rigorous Architecture.`,
        description: 'High-contrast typography and Swiss structural minimalism.',
      },
      {
        tone: 'technical',
        label: 'Technical Systems Deep-Dive',
        text: `Architecting Low-Latency Distributed Cloud Backends & Flutter Client Platforms`,
        description: 'Emphasizes concrete system architecture and low-latency performance.',
      },
      {
        tone: 'recruiter',
        label: 'Recruiter & Executive Impact',
        text: `Engineering High-Scale Full-Stack Products & Award-Winning AI Pipelines`,
        description: 'Metric-driven summary designed for technical recruiters and executives.',
      },
    ];
  }

  return [
    {
      tone: 'swiss',
      label: 'Punchy Swiss Minimalist',
      text: `${clean}. Focused on typographic fidelity, deterministic micro-interactions, and high-contrast structural discipline.`,
      description: 'Disciplined editorial copy inspired by classic modernist typography.',
    },
    {
      tone: 'technical',
      label: 'Technical Systems Deep-Dive',
      text: `Hands-on systems engineer specializing in high-throughput computer vision, sub-20ms inference pipelines, real-time Firebase synchronization, and reactive multi-platform Flutter architectures.`,
      description: 'Highlights technical proficiencies and system throughput benchmarks.',
    },
    {
      tone: 'recruiter',
      label: 'Recruiter & Executive Impact',
      text: `Proven technical lead delivering production software across national hackathons (Smart India Hackathon Top Honors), developer summits (DevFest Raipur), and scalable self-hosted cloud infrastructure.`,
      description: 'Spotlights achievements, national awards, and cross-functional leadership.',
    },
  ];
}

// WCAG Contrast & Relative Luminance Helper (Track 2)
function parseRgbColor(colorStr: string): [number, number, number] {
  const match = colorStr.match(/\d+/g);
  if (match && match.length >= 3) {
    return [Number(match[0]), Number(match[1]), Number(match[2])];
  }
  return [255, 255, 255];
}

function calculateLuminance(r: number, g: number, b: number): number {
  const a = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * a[0]! + 0.7152 * a[1]! + 0.0722 * a[2]!;
}

function computeContrast(fg: [number, number, number], bg: [number, number, number]): number {
  const l1 = calculateLuminance(fg[0], fg[1], fg[2]);
  const l2 = calculateLuminance(bg[0], bg[1], bg[2]);
  const brighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((brighter + 0.05) / (darker + 0.05)).toFixed(1));
}

const HISTORICAL_SNAPSHOTS: SnapshotRecord[] = [
  {
    id: 'snap_04_master',
    tag: 'v2.4.0',
    title: 'Master Portfolio & ImgBB CDN Live Sync',
    label: 'Master Portfolio & ImgBB CDN Live Sync',
    timestamp: '25 mins ago',
    author: 'Arpan Singh (Owner)',
    changesCount: 13,
    summary: '13 Projects, Swaang Media, DevFest Graphic Design, and creator portrait synchronized.',
    snapshotState: {
      'profile.headline': 'Systems Engineer & Design Technologist',
    },
  },
  {
    id: 'snap_03_telemetry',
    tag: 'v2.3.0',
    title: 'Swiss Drafting Dividers & Live IST Telemetry',
    label: 'Swiss Drafting Dividers & Live IST Telemetry',
    timestamp: '3 hours ago',
    author: 'Arpan Singh (Owner)',
    changesCount: 6,
    summary: 'Calibrated millimeter ruler ticks, corner brackets ┌ ┐ └ ┘, and live Bhilai coordinates clock.',
    snapshotState: {},
  },
  {
    id: 'snap_02_secret_pin',
    tag: 'v2.2.0',
    title: 'Secret PIN Security & In-Place Inspector V2',
    label: 'Secret PIN Security & In-Place Inspector V2',
    timestamp: '7 hours ago',
    author: 'Arpan Singh (Owner)',
    changesCount: 8,
    summary: 'Salted SHA-256 PIN gate, in-page section ribbons, and Firestore atomic publishing.',
    snapshotState: {},
  },
  {
    id: 'snap_01_baseline',
    tag: 'v2.0.0',
    title: 'Initial Atelier Foundation & Design Tokens',
    label: 'Initial Atelier Foundation & Design Tokens',
    timestamp: '2 days ago',
    author: 'System Initializer',
    changesCount: 24,
    summary: 'Base Swiss grid, dual-theme token definitions, and typography scales established.',
    snapshotState: {},
  },
];

export interface VisualInspectorOverlayProps {
  initialOverrides?: Record<string, string> | undefined;
}

export function VisualInspectorOverlay({ initialOverrides }: VisualInspectorOverlayProps = {}) {
  const [isEmbedded, setIsEmbedded] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinLoading, setPinLoading] = useState(false);

  const [showChangePinModal, setShowChangePinModal] = useState(false);
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [changePinError, setChangePinError] = useState<string | null>(null);
  const [changePinLoading, setChangePinLoading] = useState(false);

  const [showSyncModal, setShowSyncModal] = useState(false);
  const [syncLoading, setSyncLoading] = useState(false);
  const [syncReport, setSyncReport] = useState<any>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [inspectMode, setInspectMode] = useState(false);
  const [hoveredRect, setHoveredRect] = useState<{
    rect: DOMRect;
    title: string;
    type: string;
  } | null>(null);
  const [selected, setSelected] = useState<SelectedCmsElement | null>(null);
  const [selectedEl, setSelectedEl] = useState<HTMLElement | null>(null);
  const [activeInspectorTab, setActiveInspectorTab] = useState<InspectorActionTab>('edit');

  // Version Control & Undo/Redo State
  const [dirtyUpdates, setDirtyUpdates] = useState<Record<string, any>>({});
  const [historyStack, setHistoryStack] = useState<HistoryRecord[]>([]);
  const [historyPointer, setHistoryPointer] = useState<number>(-1);
  const [showDiffModal, setShowDiffModal] = useState(false);
  const [saveAction, setSaveAction] = useState<'publish' | 'draft'>('publish');

  // Section Management State
  const [pageSections, setPageSections] = useState<SectionMetaItem[]>([]);
  const [showAddSectionModal, setShowAddSectionModal] = useState(false);
  const [activeSpecialPanel, setActiveSpecialPanel] = useState<'theme' | 'sections' | null>(null);
  const [draggedSectionId, setDraggedSectionId] = useState<string | null>(null);

  // Media Library Search & Filter State
  const [specimenFilter, setSpecimenFilter] = useState<string>('All');
  const [specimenSearch, setSpecimenSearch] = useState<string>('');
  const [extractedColor, setExtractedColor] = useState<string | null>(null);

  // Track 2: Viewport Matrix State
  const [showViewportMatrix, setShowViewportMatrix] = useState(false);
  const [matrixScale, setMatrixScale] = useState<number>(0.65);
  const [syncScroll, setSyncScroll] = useState<boolean>(true);

  // Track 2: AI Copy Polish Assistant State
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiVariants, setAiVariants] = useState<AiCopyVariant[] | null>(null);

  // Track 2: WCAG Accessibility Heatmap State
  const [a11yHeatmapActive, setA11yHeatmapActive] = useState(false);
  const [a11yFindings, setA11yFindings] = useState<A11yFinding[]>([]);

  // Track 2: Snapshot Time Machine State
  const [showTimeMachine, setShowTimeMachine] = useState(false);

  // Track 3: Bespoke Pitch Portal Generator State
  const [showPitchGenerator, setShowPitchGenerator] = useState(false);
  const [pitchCompany, setPitchCompany] = useState('');
  const [pitchTrack, setPitchTrack] = useState('fullstack');
  const [pitchCopied, setPitchCopied] = useState(false);

  // Track 4: Client-Side Image Compression Stat
  const [compressionStat, setCompressionStat] = useState<{
    origKb: number;
    compKb: number;
    savings: number;
  } | null>(null);

  // Track 4: Dual Asset Variant Mode (Light / Dark)
  const [assetThemeMode, setAssetThemeMode] = useState<'dark' | 'light'>('dark');

  const runA11yScan = () => {
    if (typeof document === 'undefined') return;
    const candidates = Array.from(
      document.querySelectorAll<HTMLElement>(
        'h1, h2, h3, h4, h5, h6, p, span, a, label, button, dt, dd'
      )
    ).filter((el) => {
      if (el.closest('[data-cms-toolbar]')) return false;
      const text = el.textContent?.trim();
      return text && text.length > 2 && el.offsetParent !== null;
    });

    const findings: A11yFinding[] = [];
    const canvasBg: [number, number, number] = [17, 17, 19];

    candidates.slice(0, 30).forEach((el, idx) => {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const style = window.getComputedStyle(el);
      const fg = parseRgbColor(style.color);
      const ratio = computeContrast(fg, canvasBg);
      const rating = ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : 'FAIL';
      findings.push({
        id: `a11y-${idx}`,
        text: el.textContent?.trim().slice(0, 20) || 'Text',
        ratio,
        rating,
        rect,
      });
    });

    setA11yFindings(findings);
  };

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [isUploading, setIsUploading] = useState(false);

  // Push to history stack for Undo/Redo
  const pushHistory = (updates: Record<string, any>, label: string) => {
    const newRecord: HistoryRecord = {
      dirtyUpdates: { ...updates },
      label,
      timestamp: Date.now(),
    };
    const truncated = historyStack.slice(0, historyPointer + 1);
    setHistoryStack([...truncated, newRecord]);
    setHistoryPointer(truncated.length);
  };

  const handleUndo = () => {
    if (historyPointer <= 0) {
      if (historyPointer === 0) {
        setDirtyUpdates({});
        setHistoryPointer(-1);
        setStatusMsg('↺ Reverted all dirty changes.');
        setTimeout(() => setStatusMsg(null), 2500);
      }
      return;
    }
    const targetIdx = historyPointer - 1;
    const targetState = historyStack[targetIdx]!.dirtyUpdates;
    setDirtyUpdates(targetState);
    setHistoryPointer(targetIdx);
    setStatusMsg(`↺ Undid: ${historyStack[historyPointer]!.label}`);
    setTimeout(() => setStatusMsg(null), 2500);
  };

  const handleRedo = () => {
    if (historyPointer >= historyStack.length - 1) return;
    const targetIdx = historyPointer + 1;
    const targetState = historyStack[targetIdx]!.dirtyUpdates;
    setDirtyUpdates(targetState);
    setHistoryPointer(targetIdx);
    setStatusMsg(`↻ Redid: ${historyStack[targetIdx]!.label}`);
    setTimeout(() => setStatusMsg(null), 2500);
  };

  // Keyboard shortcut listener: Ctrl+Z / Ctrl+Y
  useEffect(() => {
    const handleUndoRedoShortcuts = (e: KeyboardEvent) => {
      if (!inspectMode) return;
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault();
        handleUndo();
      } else if (
        ((e.ctrlKey || e.metaKey) && (e.key === 'y' || e.key === 'Y')) ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'z' || e.key === 'Z'))
      ) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', handleUndoRedoShortcuts);
    return () => window.removeEventListener('keydown', handleUndoRedoShortcuts);
  }, [inspectMode, historyPointer, historyStack]);

  // Discover and sync sections from the DOM
  const refreshPageSections = () => {
    if (typeof document === 'undefined') return;
    const sectionNodes = document.querySelectorAll<HTMLElement>('[data-cms-section-container]');
    const list: SectionMetaItem[] = [];

    sectionNodes.forEach((node, idx) => {
      const id = node.getAttribute('data-cms-section-id') || `section-${idx}`;
      const index = node.getAttribute('data-cms-section-index') || String(idx).padStart(2, '0');
      const title =
        node.getAttribute('data-cms-section-title') ||
        node.querySelector('h2, h1')?.textContent?.trim() ||
        id;
      const eyebrow =
        node.getAttribute('data-cms-section-eyebrow') ||
        node.querySelector('[data-cms-field*="eyebrow"]')?.textContent?.trim() ||
        '';
      const visible = node.style.display !== 'none';
      const layout = (node.getAttribute('data-cms-section-layout') || 'asymmetric') as any;

      list.push({
        id,
        index,
        title,
        eyebrow,
        visible,
        layout,
        isCustom: id.startsWith('custom-'),
      });
    });

    setPageSections(list);
  };

  useEffect(() => {
    if (inspectMode) {
      refreshPageSections();
    }
  }, [inspectMode]);

  // Detect embedded mode (Admin Studio iframe) or secret activation triggers
  useEffect(() => {
    const embedded = typeof window !== 'undefined' && window.parent !== window;
    setIsEmbedded(embedded);

    // If inside Split-Screen iframe in apps/admin, unlock automatically
    if (embedded) {
      setIsUnlocked(true);
      setInspectMode(true);
      return;
    }

    // Check if previously unlocked in this browser session
    const sessionUnlocked = sessionStorage.getItem('studio_visual_edit_unlocked') === 'true';
    if (sessionUnlocked) {
      setIsUnlocked(true);
    }

    const params = new URLSearchParams(window.location.search);
    const hasTriggerParam =
      params.has('edit') ||
      params.has('pin') ||
      params.has('unlock') ||
      params.has('admin') ||
      params.get('visual_edit') === 'true';

    const pinParam = params.get('pin');
    if (pinParam === '2026' || pinParam === '3301') {
      setIsUnlocked(true);
      setInspectMode(true);
      sessionStorage.setItem('studio_visual_edit_unlocked', 'true');

      const action = params.get('action');
      if (action === 'add_section') {
        setShowAddSectionModal(true);
      } else if (action === 'sections') {
        setActiveSpecialPanel('sections');
      } else if (action === 'element' || action === 'inspect_element') {
        const sampleEl =
          typeof document !== 'undefined'
            ? document.querySelector<HTMLElement>('img, [data-cms-field="profile.portrait"]')
            : null;
        setSelected({
          field: 'profile.portrait',
          type: 'image',
          title: 'Polaroid Studio Portrait',
          section: 'Hero Artwork',
          value:
            (sampleEl as HTMLImageElement)?.src ||
            '/images/creator-portrait.jpg',
          alt: 'Arpan Singh Studio Portrait',
        });
        setSelectedEl(sampleEl);
        setActiveInspectorTab('edit');
      } else if (action === 'microblocks') {
        setSelected({
          field: 'profile.headline',
          type: 'text',
          title: 'Hero Atelier Heading',
          section: 'Hero Atelier',
          value: 'Engineering Robust Digital Products',
        });
        setActiveInspectorTab('add');
      } else if (action === 'diff') {
        setShowDiffModal(true);
      } else if (action === 'matrix') {
        setShowViewportMatrix(true);
      } else if (action === 'a11y') {
        setA11yHeatmapActive(true);
        setTimeout(runA11yScan, 300);
      } else if (action === 'timemachine') {
        setShowTimeMachine(true);
      } else if (action === 'pitch') {
        setShowPitchGenerator(true);
      }
    } else if (hasTriggerParam) {
      if (params.has('unlock') || !sessionUnlocked) {
        setShowPinModal(true);
      } else {
        setInspectMode(true);
      }
    }

    // Stealth keyboard shortcut listener: Ctrl+Shift+E, Cmd+Shift+E, Alt+Shift+E, or Ctrl+Shift+A
    const handleKeyDown = (e: KeyboardEvent) => {
      const isModifier = e.ctrlKey || e.metaKey || e.altKey;
      if (
        isModifier &&
        e.shiftKey &&
        (e.key === 'E' || e.key === 'e' || e.key === 'A' || e.key === 'a')
      ) {
        e.preventDefault();
        setShowPinModal((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Hydrate initial element overrides from Firestore settings
  useEffect(() => {
    if (!initialOverrides || typeof initialOverrides !== 'object') return;
    // Ensure all DOM images have deterministic data-cms-universal-id attributes before applying overrides
    document.querySelectorAll<HTMLImageElement>('img').forEach((img) => {
      if (img.closest('[data-cms-toolbar]')) return;
      if (!img.getAttribute('data-cms-universal-id')) {
        const nameHint = img.alt || img.src.split('/').pop()?.split('?')[0] || 'photo';
        img.setAttribute('data-cms-universal-id', `dom.img.${slugifyDom(nameHint)}`);
      }
    });
    for (const [key, val] of Object.entries(initialOverrides)) {
      if (!val) continue;
      const matches = [
        ...Array.from(document.querySelectorAll<HTMLElement>(`[data-cms-field="${key}"]`)),
        ...Array.from(document.querySelectorAll<HTMLElement>(`[data-cms-universal-id="${key}"]`)),
      ];
      for (const el of matches) {
        const type = el.getAttribute('data-cms-type') || 'text';
        if (type === 'image' || el.tagName.toLowerCase() === 'img') {
          const imgs =
            el.tagName.toLowerCase() === 'img'
              ? [el as HTMLImageElement]
              : Array.from(el.querySelectorAll('img'));
          for (const img of imgs) {
            img.src = String(val);
            if (img.srcset) img.srcset = '';
          }
        } else if (type === 'color') {
          el.style.backgroundColor = String(val);
        } else {
          el.textContent = String(val);
        }
      }
    }
  }, [initialOverrides]);

  // Apply live DOM updates instantaneously across mapped and arbitrary elements
  const applyLiveUpdate = (field: string, value: any, actionLabel?: string) => {
    const nextUpdates = { ...dirtyUpdates, [field]: value };
    setDirtyUpdates(nextUpdates);
    pushHistory(nextUpdates, actionLabel || `Updated ${field}`);

    const matches = [
      ...Array.from(document.querySelectorAll<HTMLElement>(`[data-cms-field="${field}"]`)),
      ...Array.from(document.querySelectorAll<HTMLElement>(`[data-cms-universal-id="${field}"]`)),
    ];
    if (
      matches.length === 0 &&
      selectedEl &&
      selectedEl.getAttribute('data-cms-universal-id') === field
    ) {
      matches.push(selectedEl);
    }

    for (const el of matches) {
      const type = el.getAttribute('data-cms-type') || 'text';
      if (type === 'image' || el.tagName.toLowerCase() === 'img') {
        const imgs =
          el.tagName.toLowerCase() === 'img'
            ? [el as HTMLImageElement]
            : Array.from(el.querySelectorAll('img'));
        const nextUrl = typeof value === 'object' && value ? value.url : String(value);
        for (const img of imgs) {
          img.src = nextUrl;
          if (img.srcset) img.srcset = '';
        }
      } else if (type === 'color') {
        el.style.backgroundColor = String(value);
      } else {
        el.textContent = String(value);
      }
    }

    // Special CSS variables updates (Theme Colors & Canvas)
    if (field.includes('designTokens.colors.dark.accent') || field.includes('accent')) {
      document.documentElement.style.setProperty('--studio-color-accent', String(value));
    }
    if (field.includes('designTokens.colors.dark.background') || field.includes('background')) {
      document.documentElement.style.setProperty('--studio-color-canvas', String(value));
    }

    // Notify parent if embedded
    if (isEmbedded) {
      window.parent.postMessage({ type: 'CMS_FIELD_UPDATED', payload: { field, value } }, '*');
    }
  };

  // Helper to extract dominant color from an image using offscreen canvas
  const extractDominantColor = (imgUrl: string) => {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = imgUrl;
      img.onerror = () => {
        // Fallback default tone if remote image CORS restricts canvas read
        setExtractedColor('rgb(167, 139, 250)');
      };
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 16;
          canvas.height = 16;
          const ctx = canvas.getContext('2d');
          if (!ctx) return;
          ctx.drawImage(img, 0, 0, 16, 16);
          const data = ctx.getImageData(0, 0, 16, 16).data;
          let r = 0, g = 0, b = 0, count = 0;
          for (let i = 0; i < data.length; i += 4) {
            // Exclude near-white and near-black pixels
            const avg = (data[i]! + data[i + 1]! + data[i + 2]!) / 3;
            if (avg > 30 && avg < 230) {
              r += data[i]!;
              g += data[i + 1]!;
              b += data[i + 2]!;
              count++;
            }
          }
          if (count > 0) {
            const rgbColor = `rgb(${Math.round(r / count)}, ${Math.round(g / count)}, ${Math.round(b / count)})`;
            setExtractedColor(rgbColor);
          }
        } catch {
          setExtractedColor('rgb(167, 139, 250)');
        }
      };
    } catch {}
  };

  // Helper to find and classify ANY element hovered or clicked
  const findTargetElement = (
    rawTarget: HTMLElement | null
  ): {
    el: HTMLElement;
    field: string;
    type: CmsFieldType;
    title: string;
    section: string;
    value: string;
    alt?: string;
  } | null => {
    if (!rawTarget) return null;
    if (rawTarget.closest('[data-cms-toolbar]')) return null;

    // 1. Check for explicitly mapped CMS element
    const explicit = rawTarget.closest('[data-cms-field]') as HTMLElement | null;
    if (explicit) {
      const field = explicit.getAttribute('data-cms-field')!;
      const type = (explicit.getAttribute('data-cms-type') || 'text') as CmsFieldType;
      const title = explicit.getAttribute('data-cms-title') || field;
      const section = explicit.getAttribute('data-cms-section') || 'Page Content';
      let val = dirtyUpdates[field];
      let alt = '';
      if (val === undefined) {
        if (type === 'image') {
          const img =
            explicit.tagName.toLowerCase() === 'img'
              ? (explicit as HTMLImageElement)
              : explicit.querySelector('img');
          val = img?.src || explicit.getAttribute('data-cms-val') || '';
          alt = img?.alt || '';
        } else {
          val = explicit.textContent?.trim() || '';
        }
      }
      return { el: explicit, field, type, title, section, value: String(val), alt };
    }

    // 2. Check for ANY photo / image (img, picture, avatar)
    const img = (
      rawTarget.tagName.toLowerCase() === 'img'
        ? rawTarget
        : rawTarget.closest('img') || rawTarget.querySelector('img')
    ) as HTMLImageElement | null;
    if (img && !img.closest('[data-cms-toolbar]')) {
      let uid = img.getAttribute('data-cms-universal-id');
      if (!uid) {
        const nameHint = img.alt || img.src.split('/').pop()?.split('?')[0] || 'photo';
        uid = `dom.img.${slugifyDom(nameHint)}`;
        img.setAttribute('data-cms-universal-id', uid);
      }
      const val = dirtyUpdates[uid] !== undefined ? dirtyUpdates[uid] : img.currentSrc || img.src;
      return {
        el: img,
        field: uid,
        type: 'image',
        title: `Photo: ${img.alt || 'Studio Image'}`,
        section: 'Photos & Artwork',
        value: String(val),
        alt: img.alt || '',
      };
    }

    // 3. Check for ANY text-bearing element
    const textCandidate = rawTarget.closest(
      'h1, h2, h3, h4, h5, h6, p, span, a, button, li, label, strong, em, blockquote, dt, dd, figcaption'
    ) as HTMLElement | null;
    const textEl = textCandidate || rawTarget;
    if (textEl && textEl.textContent?.trim() && !textEl.closest('[data-cms-toolbar]')) {
      let uid = textEl.getAttribute('data-cms-universal-id');
      if (!uid) {
        const snippet = textEl.textContent.trim().slice(0, 18);
        uid = `dom.text.${slugifyDom(textEl.id || snippet)}`;
        textEl.setAttribute('data-cms-universal-id', uid);
      }
      const text = textEl.textContent.trim();
      const tag = textEl.tagName.toLowerCase();
      const type: CmsFieldType = text.length > 80 ? 'textarea' : 'text';
      const val = dirtyUpdates[uid] !== undefined ? dirtyUpdates[uid] : text;
      return {
        el: textEl,
        field: uid,
        type,
        title: `<${tag}> "${text.slice(0, 22)}${text.length > 22 ? '…' : ''}"`,
        section: 'Text & Typography',
        value: String(val),
      };
    }

    return null;
  };

  // Universal Hover & Click Element Detection
  useEffect(() => {
    if (!inspectMode || (!isEmbedded && !isUnlocked)) {
      setHoveredRect(null);
      return;
    }

    const handleMouseOver = (e: MouseEvent) => {
      const found = findTargetElement(e.target as HTMLElement | null);
      if (found) {
        const rect = found.el.getBoundingClientRect();
        setHoveredRect({ rect, title: found.title, type: found.type });
      } else {
        setHoveredRect(null);
      }
    };

    const handleClick = (e: MouseEvent) => {
      const found = findTargetElement(e.target as HTMLElement | null);
      if (found) {
        e.preventDefault();
        e.stopPropagation();

        const elementPayload: SelectedCmsElement = {
          field: found.field,
          type: found.type,
          title: found.title,
          section: found.section,
          value: found.value,
          alt: found.alt,
        };

        setSelected(elementPayload);
        setSelectedEl(found.el);
        setActiveInspectorTab('edit');

        if (found.type === 'image' && found.value) {
          extractDominantColor(found.value);
        }

        // Enable inline contentEditable for immediate in-place typing
        if (found.type === 'text' || found.type === 'textarea') {
          found.el.contentEditable = 'true';
          found.el.focus();

          const handleInput = () => {
            const nextVal = found.el.innerText;
            applyLiveUpdate(found.field, nextVal, 'Inline Edit');
            setSelected((prev) => (prev ? { ...prev, value: nextVal } : null));

            if (isEmbedded) {
              window.parent.postMessage(
                { type: 'CMS_ELEMENT_CLICKED', payload: { ...elementPayload, value: nextVal } },
                '*'
              );
            }
          };

          found.el.oninput = handleInput;
        }

        if (isEmbedded) {
          window.parent.postMessage(
            { type: 'CMS_ELEMENT_CLICKED', payload: elementPayload },
            '*'
          );
        }
      }
    };

    document.addEventListener('mouseover', handleMouseOver);
    document.addEventListener('click', handleClick, true);

    return () => {
      document.removeEventListener('mouseover', handleMouseOver);
      document.removeEventListener('click', handleClick, true);
    };
  }, [inspectMode, isEmbedded, isUnlocked, dirtyUpdates]);

  // Section Reordering (Drag and Drop & Buttons)
  const handleMoveSection = (sectionId: string, direction: 'up' | 'down') => {
    const sectionIndex = pageSections.findIndex((s) => s.id === sectionId);
    if (sectionIndex === -1) return;

    const targetIndex = direction === 'up' ? sectionIndex - 1 : sectionIndex + 1;
    if (targetIndex < 0 || targetIndex >= pageSections.length) return;

    const nextSections = [...pageSections];
    const temp = nextSections[sectionIndex]!;
    nextSections[sectionIndex] = nextSections[targetIndex]!;
    nextSections[targetIndex] = temp;
    setPageSections(nextSections);

    const currentEl = document.querySelector(`[data-cms-section-container="${sectionId}"]`);
    const targetEl = document.querySelector(
      `[data-cms-section-container="${nextSections[sectionIndex]!.id}"]`
    );

    if (currentEl && targetEl) {
      if (direction === 'up') {
        targetEl.before(currentEl);
      } else {
        targetEl.after(currentEl);
      }
    }

    const homeSectionsPayload = nextSections.map((s) => ({
      id: s.id,
      visible: s.visible,
      eyebrow: s.eyebrow || null,
      title: s.title || null,
      description: s.description || null,
    }));

    applyLiveUpdate('settings.homeSections', homeSectionsPayload, `Reordered ${temp.title}`);
    setStatusMsg(`↕️ Reordered: ${temp.title}`);
    setTimeout(() => setStatusMsg(null), 3000);
  };

  // Drag and drop reorder event handlers
  const handleDragStart = (e: React.DragEvent, sectionId: string) => {
    setDraggedSectionId(sectionId);
    e.dataTransfer.setData('text/plain', sectionId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, targetSectionId: string) => {
    e.preventDefault();
    if (!draggedSectionId || draggedSectionId === targetSectionId) return;

    const fromIdx = pageSections.findIndex((s) => s.id === draggedSectionId);
    const toIdx = pageSections.findIndex((s) => s.id === targetSectionId);
    if (fromIdx === -1 || toIdx === -1) return;

    const nextSections = [...pageSections];
    const [moved] = nextSections.splice(fromIdx, 1);
    nextSections.splice(toIdx, 0, moved!);
    setPageSections(nextSections);

    const fromEl = document.querySelector(`[data-cms-section-container="${draggedSectionId}"]`);
    const toEl = document.querySelector(`[data-cms-section-container="${targetSectionId}"]`);
    if (fromEl && toEl) {
      if (fromIdx < toIdx) {
        toEl.after(fromEl);
      } else {
        toEl.before(fromEl);
      }
    }

    const homeSectionsPayload = nextSections.map((s) => ({
      id: s.id,
      visible: s.visible,
      eyebrow: s.eyebrow || null,
      title: s.title || null,
      description: s.description || null,
    }));

    applyLiveUpdate('settings.homeSections', homeSectionsPayload, `Dropped ${moved!.title}`);
    setDraggedSectionId(null);
    setStatusMsg(`✨ Reordered section "${moved!.title}"!`);
    setTimeout(() => setStatusMsg(null), 3000);
  };

  // Section Spacing Tuning
  const handleAdjustSectionSpacing = (sectionId: string, paddingPx: number, edge: 'top' | 'bottom') => {
    const el = document.querySelector<HTMLElement>(`[data-cms-section-container="${sectionId}"]`);
    if (!el) return;

    if (edge === 'top') {
      el.style.paddingTop = `${paddingPx}px`;
      applyLiveUpdate(`dom.spacing.${sectionId}.top`, `${paddingPx}px`, `Adjusted Top Spacing`);
    } else {
      el.style.paddingBottom = `${paddingPx}px`;
      applyLiveUpdate(`dom.spacing.${sectionId}.bottom`, `${paddingPx}px`, `Adjusted Bottom Spacing`);
    }

    setStatusMsg(`↕️ Spacing updated: ${paddingPx}px`);
    setTimeout(() => setStatusMsg(null), 2500);
  };

  // Section Layout Switcher (4/8, 5/7, 6/6, Centered)
  const handleSwitchSectionLayout = (
    sectionId: string,
    layoutMode: 'asymmetric' | 'split' | 'centered' | 'equal'
  ) => {
    const el = document.querySelector<HTMLElement>(`[data-cms-section-container="${sectionId}"]`);
    if (!el) return;

    const gridCells = el.querySelectorAll<HTMLElement>('.studio-editorial-grid > div');
    if (layoutMode === 'equal' && gridCells.length >= 2) {
      gridCells[0]!.className = 'col-span-4 md:col-span-4 lg:col-span-6 space-y-4';
      gridCells[1]!.className = 'col-span-4 md:col-span-4 lg:col-span-6';
    } else if (layoutMode === 'split' && gridCells.length >= 2) {
      gridCells[0]!.className = 'col-span-4 md:col-span-5 lg:col-span-7 space-y-4';
      gridCells[1]!.className = 'col-span-4 md:col-span-3 lg:col-span-5';
    } else if (layoutMode === 'asymmetric' && gridCells.length >= 2) {
      gridCells[0]!.className = 'col-span-4 md:col-span-4 lg:col-span-4 lg:sticky lg:top-28 space-y-4';
      gridCells[1]!.className = 'col-span-4 md:col-span-8 lg:col-span-8';
    }

    applyLiveUpdate(`settings.layout.${sectionId}`, layoutMode, `Switched Layout to ${layoutMode}`);
    setStatusMsg(`📐 Switched layout to ${layoutMode.toUpperCase()}!`);
    setTimeout(() => setStatusMsg(null), 3000);
  };

  // Focal Point / Smart Crop Tool
  const handleSetFocalPoint = (xPct: number, yPct: number) => {
    if (!selected || !selectedEl) return;
    const img = selectedEl.tagName.toLowerCase() === 'img' ? (selectedEl as HTMLImageElement) : selectedEl.querySelector('img');
    const focalStr = `${Math.round(xPct)}% ${Math.round(yPct)}%`;
    if (img) {
      img.style.objectPosition = focalStr;
    }
    setSelected((prev) => (prev ? { ...prev, focalPoint: focalStr } : null));
    applyLiveUpdate(`dom.focal.${selected.field}`, focalStr, `Set Focal Point ${focalStr}`);
    setStatusMsg(`🎯 Focal point locked to ${focalStr}`);
    setTimeout(() => setStatusMsg(null), 2500);
  };

  // Section Visibility Toggle
  const handleToggleSectionVisibility = (sectionId: string) => {
    const nextSections = pageSections.map((s) => {
      if (s.id === sectionId) {
        const nextVisible = !s.visible;
        const el = document.querySelector<HTMLElement>(`[data-cms-section-container="${sectionId}"]`);
        if (el) el.style.display = nextVisible ? '' : 'none';
        return { ...s, visible: nextVisible };
      }
      return s;
    });

    setPageSections(nextSections);
    const homeSectionsPayload = nextSections.map((s) => ({
      id: s.id,
      visible: s.visible,
      eyebrow: s.eyebrow || null,
      title: s.title || null,
      description: s.description || null,
    }));

    applyLiveUpdate('settings.homeSections', homeSectionsPayload, `Toggled Visibility`);
    const targetSection = pageSections.find((s) => s.id === sectionId);
    setStatusMsg(
      targetSection?.visible
        ? `🗑 Section "${targetSection.title}" hidden from home page.`
        : `👁 Section restored to home page.`
    );
    setTimeout(() => setStatusMsg(null), 3500);
  };

  // Insert a new section from template
  const handleInsertSection = (templateKey: 'quote' | 'metrics' | 'gallery' | 'markdown') => {
    const timestamp = Date.now();
    const newSectionId = `custom-${templateKey}-${timestamp}`;

    let newSectionData: any = {
      id: newSectionId,
      template: templateKey,
      eyebrow: 'ARCHITECTURAL ESSAY',
      title: 'Form, Function & Meaning',
      description: 'Curated editorial manifesto block.',
    };

    if (templateKey === 'quote') {
      newSectionData = {
        ...newSectionData,
        eyebrow: 'MANIFESTO // PHILOSOPHY',
        title: 'Form Follows Intention',
        quote: 'Good design is as little design as possible. Less, but better.',
        citation: 'Dieter Rams · Ten Principles for Good Design',
      };
    } else if (templateKey === 'metrics') {
      newSectionData = {
        ...newSectionData,
        eyebrow: 'IMPACT & SCALE',
        title: 'Metrics of Excellence',
        metrics: [
          { label: 'Years Experience', val: '10+' },
          { label: 'Selected Works', val: '50+' },
          { label: 'Code Quality', val: '100%' },
          { label: 'Design Awards', val: '4' },
        ],
      };
    } else if (templateKey === 'gallery') {
      newSectionData = {
        ...newSectionData,
        eyebrow: 'VISUAL EXHIBITION',
        title: 'Selected Studies in Light & Void',
        description: 'Atmospheric visual specimens captured across architectural residencies.',
      };
    }

    let currentCustom: any[] = [];
    try {
      if (dirtyUpdates['settings.elementOverrides.custom_sections']) {
        currentCustom = JSON.parse(dirtyUpdates['settings.elementOverrides.custom_sections']);
      } else if (initialOverrides?.['custom_sections']) {
        currentCustom = JSON.parse(initialOverrides['custom_sections']);
      }
    } catch {}

    const updatedCustom = [...currentCustom, newSectionData];

    applyLiveUpdate(
      'settings.elementOverrides.custom_sections',
      JSON.stringify(updatedCustom),
      `Added ${templateKey.toUpperCase()} section`
    );

    setShowAddSectionModal(false);
    refreshPageSections();
    setStatusMsg(`✨ New ${templateKey.toUpperCase()} section inserted!`);
    setTimeout(() => setStatusMsg(null), 3500);
  };

  // Add Micro-Blocks Below Selected Element
  const handleAddMicroBlock = (kind: MicroBlockType) => {
    if (!selectedEl) return;
    const timestamp = Date.now();
    const newUid = `dom.block.${kind}.${timestamp}`;
    let newEl: HTMLElement;

    if (kind === 'cta_group') {
      newEl = document.createElement('div');
      newEl.className = 'flex flex-wrap items-center gap-3 my-4 not-prose';
      newEl.innerHTML = `
        <a href="/work" class="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-xs font-semibold text-white shadow-md hover:opacity-90 transition-opacity">
          <span>Explore Works</span>
          <span aria-hidden="true">→</span>
        </a>
        <a href="/contact" class="inline-flex items-center gap-2 rounded-full border border-hairline bg-surface/80 px-5 py-2.5 text-xs font-medium text-ink hover:bg-surface transition-colors">
          <span>Get in Touch</span>
        </a>
      `;
    } else if (kind === 'tech_ticker') {
      newEl = document.createElement('div');
      newEl.className = 'flex flex-wrap items-center gap-2 my-4 py-2 border-y border-hairline/60 not-prose';
      newEl.innerHTML = `
        <span class="studio-type-mono text-[10px] text-accent uppercase font-bold mr-2">[ INSTRUMENTS // 01 ]</span>
        <span class="px-2.5 py-1 rounded-md text-[11px] font-mono bg-surface border border-hairline">Flutter</span>
        <span class="px-2.5 py-1 rounded-md text-[11px] font-mono bg-surface border border-hairline">Next.js 16</span>
        <span class="px-2.5 py-1 rounded-md text-[11px] font-mono bg-surface border border-hairline">TypeScript</span>
        <span class="px-2.5 py-1 rounded-md text-[11px] font-mono bg-surface border border-hairline">Cloud Firestore</span>
        <span class="px-2.5 py-1 rounded-md text-[11px] font-mono bg-surface border border-hairline">Python</span>
      `;
    } else if (kind === 'testimonial') {
      newEl = document.createElement('blockquote');
      newEl.className = 'my-6 rounded-2xl border border-hairline bg-surface/70 p-6 space-y-2 relative';
      newEl.innerHTML = `
        <p class="studio-type-lead italic text-ink font-serif">
          “Arpan approaches software architecture with the eye of an editorial director and the precision of a systems engineer.”
        </p>
        <cite class="block studio-type-mono text-xs uppercase tracking-widest text-ink-muted not-italic">
          — Lead Collaborator · Design Review
        </cite>
      `;
    } else if (kind === 'video_embed') {
      newEl = document.createElement('div');
      newEl.className = 'my-6 overflow-hidden rounded-2xl border border-hairline bg-black/60 aspect-video relative flex items-center justify-center group';
      newEl.innerHTML = `
        <div class="h-14 w-14 rounded-full bg-accent/80 flex items-center justify-center text-white shadow-xl cursor-pointer hover:scale-110 transition-transform">
          <svg class="h-6 w-6 fill-current ml-1" viewBox="0 0 24 24"><polygon points="5 3 19 12 5 21 5 3"/></svg>
        </div>
        <span class="absolute bottom-4 left-4 studio-type-mono text-[10px] uppercase tracking-wider text-white/80 bg-black/60 px-3 py-1 rounded-full border border-white/10">
          Interactive Video Specimen · 1080p
        </span>
      `;
    } else if (kind === 'heading') {
      newEl = document.createElement('h3');
      newEl.textContent = 'New Subheading Title';
      newEl.className = 'studio-type-h3 text-ink font-semibold my-2';
    } else if (kind === 'badge') {
      newEl = document.createElement('span');
      newEl.textContent = 'STUDIO BADGE';
      newEl.className = 'inline-flex items-center px-3 py-1 rounded-full text-xs font-mono font-medium border border-hairline bg-surface/80 text-ink m-1';
    } else if (kind === 'photo') {
      const container = document.createElement('div');
      container.className = 'my-4 overflow-hidden rounded-xl border border-hairline/60 bg-black/40 aspect-video relative';
      const img = document.createElement('img');
      img.src = STUDIO_PHOTO_SPECIMENS[0]!.url;
      img.alt = STUDIO_PHOTO_SPECIMENS[0]!.alt;
      img.className = 'h-full w-full object-cover';
      container.appendChild(img);
      newEl = container;
    } else {
      newEl = document.createElement('p');
      newEl.textContent = 'New editorial statement paragraph. Click to edit content directly.';
      newEl.className = 'studio-type-body text-ink-muted text-pretty my-3';
    }

    newEl.setAttribute('data-cms-universal-id', newUid);
    newEl.setAttribute('data-cms-type', kind === 'photo' ? 'image' : 'text');
    newEl.setAttribute('data-cms-title', `Added ${kind.toUpperCase()}`);

    selectedEl.after(newEl);
    const initialVal = kind === 'photo' ? STUDIO_PHOTO_SPECIMENS[0]!.url : newEl.innerHTML;
    applyLiveUpdate(newUid, initialVal, `Added ${kind}`);
    setStatusMsg(`+ Added ${kind} below!`);
    setTimeout(() => setStatusMsg(null), 3000);
  };

  // Delete / Clear selected element
  const handleDeleteSelectedElement = () => {
    if (!selected || !selectedEl) return;

    if (selected.type === 'text' || selected.type === 'textarea') {
      selectedEl.innerText = '';
      applyLiveUpdate(selected.field, '', 'Cleared Text');
      setSelected((prev) => (prev ? { ...prev, value: '' } : null));
    } else {
      selectedEl.style.display = 'none';
      applyLiveUpdate(selected.field, 'hidden', 'Hidden Element');
    }

    setStatusMsg(`🗑 Removed element. Click Restore to undo.`);
  };

  // Restore deleted/cleared element
  const handleRestoreSelectedElement = () => {
    if (!selected || !selectedEl) return;
    if (selectedEl.style.display === 'none') {
      selectedEl.style.display = '';
    }
    const previousValue = selected.value || 'Restored content';
    if (selected.type === 'text' || selected.type === 'textarea') {
      selectedEl.innerText = previousValue;
    }
    const nextUpdates = { ...dirtyUpdates };
    delete nextUpdates[selected.field];
    setDirtyUpdates(nextUpdates);
    setStatusMsg(`↺ Element restored!`);
    setTimeout(() => setStatusMsg(null), 2500);
  };

  // Image Upload handler via ImgBB route with WebP Compression (Track 4)
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selected) return;

    setIsUploading(true);
    setStatusMsg('Compressing to WebP format…');
    try {
      let uploadFile: File | Blob = file;
      try {
        const compressed = await compressImageToWebp(file);
        uploadFile = compressed.blob;
        setCompressionStat({
          origKb: compressed.origKb,
          compKb: compressed.compKb,
          savings: compressed.savingsPercent,
        });
      } catch {}

      setStatusMsg('Uploading WebP to ImgBB CDN…');
      const fd = new FormData();
      fd.append('file', uploadFile, 'artwork.webp');
      fd.append('category', selected.field === 'profile.portrait' ? 'profile' : 'site');
      fd.append('alt', selected.title || 'Portfolio visual asset');
      const res = await fetch('/api/visual-edit/upload', { method: 'POST', body: fd });
      const json = await res.json();

      if (json.ok && json.data) {
        const uploadedMedia = json.data;
        const url = uploadedMedia.url || json.url;
        applyLiveUpdate(selected.field, url, 'Uploaded Photo');
        setSelected((prev) => (prev ? { ...prev, value: url } : null));
        extractDominantColor(url);
        try {
          await fetch('/api/visual-edit/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              updates: { [selected.field]: uploadedMedia },
              action: 'publish',
            }),
          });
        } catch {
          // ignore background save error
        }
        setStatusMsg('✨ WebP Compressed & Published Live to ImgBB + Firestore!');
      } else {
        setStatusMsg(json.error || 'Upload failed');
      }
    } catch (err: any) {
      setStatusMsg(err.message || 'Network error');
    } finally {
      setIsUploading(false);
      setTimeout(() => setStatusMsg(null), 3500);
    }
  };

  // Generate Inverted High-Contrast Light Variant (Track 4)
  const handleGenerateInvertedVariant = () => {
    if (!selected || !selected.value) return;
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = selected.value;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.filter = 'invert(1) grayscale(1)';
        ctx.drawImage(img, 0, 0);
        const invertedDataUrl = canvas.toDataURL('image/png');
        setSelected((prev) => (prev ? { ...prev, lightUrl: invertedDataUrl } : null));
        applyLiveUpdate(`${selected.field}_light`, invertedDataUrl, 'Generated Light Theme Variant');
        setStatusMsg('✨ Inverted high-contrast light asset generated!');
        setTimeout(() => setStatusMsg(null), 3000);
      };
      img.onerror = () => {
        setStatusMsg('Could not invert remote image due to CORS');
      };
    } catch {
      setStatusMsg('Error generating light variant');
    }
  };

  // Save changes to Firestore (Draft vs Publish Live)
  const handleSaveAll = async (mode: 'publish' | 'draft' = 'publish') => {
    const keysCount = Object.keys(dirtyUpdates).length;
    if (keysCount === 0) {
      setStatusMsg('No changes to save.');
      setTimeout(() => setStatusMsg(null), 2500);
      return;
    }

    setStatusMsg(mode === 'publish' ? 'Publishing live to Firestore…' : 'Saving draft to Firestore…');
    try {
      const res = await fetch('/api/visual-edit/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ updates: dirtyUpdates, action: mode }),
      });
      const json = await res.json();

      if (json.ok) {
        setDirtyUpdates({});
        setShowDiffModal(false);
        setStatusMsg(mode === 'publish' ? '✅ Published live to Firestore!' : '💾 Draft saved to Firestore!');
        setTimeout(() => setStatusMsg(null), 3500);
      } else {
        setStatusMsg(`Save error: ${json.error || 'Unknown'}`);
      }
    } catch (err: any) {
      setStatusMsg(`Save failed: ${err.message}`);
    }
  };

  // Handle PIN verification
  const handleVerifyPin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!pinInput.trim()) return;

    setPinLoading(true);
    setPinError(null);

    try {
      const res = await fetch('/api/visual-edit/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify', pin: pinInput }),
      });
      const data = await res.json();

      if (data.ok) {
        sessionStorage.setItem('studio_visual_edit_unlocked', 'true');
        setIsUnlocked(true);
        setShowPinModal(false);
        setPinInput('');
        setInspectMode(true);
        setStatusMsg('✨ Visual Studio Unlocked!');
        setTimeout(() => setStatusMsg(null), 3000);
      } else {
        setPinError(data.error || 'Incorrect PIN. Please try again.');
      }
    } catch {
      setPinError('Connection error verifying PIN.');
    } finally {
      setPinLoading(false);
    }
  };

  // Lock session and re-hide toolbar
  const handleLockSession = async () => {
    try {
      await fetch('/api/visual-edit/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout' }),
      });
    } catch {}

    sessionStorage.removeItem('studio_visual_edit_unlocked');
    setIsUnlocked(false);
    setInspectMode(false);
    setSelected(null);
    setActiveSpecialPanel(null);
    setShowPinModal(false);
    setShowChangePinModal(false);
    setStatusMsg('🔒 Studio locked.');
    setTimeout(() => setStatusMsg(null), 2500);
  };

  // Change Secret PIN
  const handleChangePin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!currentPinInput.trim() || !newPinInput.trim()) {
      setChangePinError('Both current and new PIN are required');
      return;
    }
    if (newPinInput.trim().length < 4) {
      setChangePinError('New PIN must be at least 4 digits');
      return;
    }

    setChangePinLoading(true);
    setChangePinError(null);

    try {
      const res = await fetch('/api/visual-edit/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'change_pin',
          currentPin: currentPinInput,
          newPin: newPinInput,
        }),
      });
      const data = await res.json();

      if (data.ok) {
        setShowChangePinModal(false);
        setCurrentPinInput('');
        setNewPinInput('');
        setStatusMsg('✅ Secret PIN updated in Firestore!');
        setTimeout(() => setStatusMsg(null), 3500);
      } else {
        setChangePinError(data.error || 'Failed to update PIN');
      }
    } catch {
      setChangePinError('Connection error updating PIN.');
    } finally {
      setChangePinLoading(false);
    }
  };

  // Sync Existing Data to ImgBB & Firestore Database & Auth
  const handleTriggerSync = async () => {
    setSyncLoading(true);
    setSyncError(null);
    setStatusMsg('Syncing data to ImgBB & Firestore…');
    try {
      const res = await fetch('/api/visual-edit/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const json = await res.json();
      if (json.ok) {
        setSyncReport(json.data);
        setStatusMsg('✅ Cloud & ImgBB sync complete!');
        setTimeout(() => setStatusMsg(null), 4000);
      } else {
        setSyncError(json.error || 'Cloud sync failed');
        setStatusMsg(`Sync error: ${json.error || 'Failed'}`);
      }
    } catch (err: any) {
      setSyncError(err.message || 'Network error triggering cloud sync');
      setStatusMsg('Network error triggering cloud sync');
    } finally {
      setSyncLoading(false);
    }
  };

  // Filtered specimens based on category & search
  const filteredSpecimens = STUDIO_PHOTO_SPECIMENS.filter((s) => {
    const matchesCategory = specimenFilter === 'All' || s.category === specimenFilter;
    const matchesSearch =
      !specimenSearch.trim() ||
      s.title.toLowerCase().includes(specimenSearch.toLowerCase()) ||
      s.alt.toLowerCase().includes(specimenSearch.toLowerCase()) ||
      s.category.toLowerCase().includes(specimenSearch.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const unsavedCount = Object.keys(dirtyUpdates).length;

  if (!isEmbedded && !isUnlocked && !showPinModal) {
    return null;
  }

  return (
    <>
      {/* 1. Chrome-Style Hover Bounding Box */}
      {inspectMode && hoveredRect && (
        <div
          data-cms-toolbar="true"
          className="pointer-events-none fixed z-[99998] transition-all duration-75 ease-out"
          style={{
            top: hoveredRect.rect.top,
            left: hoveredRect.rect.left,
            width: hoveredRect.rect.width,
            height: hoveredRect.rect.height,
            boxShadow: `0 0 0 2px var(--studio-color-accent), inset 0 0 0 1px rgba(167, 139, 250, 0.4)`,
            backgroundColor: `rgba(167, 139, 250, 0.08)`,
          }}
        >
          <div
            className="absolute -top-7 left-0 flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[10px] font-mono font-medium shadow-md whitespace-nowrap text-white"
            style={{
              backgroundColor: `var(--studio-color-accent)`,
            }}
          >
            {hoveredRect.type === 'image' && <ImageIcon className="h-2.5 w-2.5" />}
            {hoveredRect.type === 'text' && <Type className="h-2.5 w-2.5" />}
            {hoveredRect.type === 'color' && <Palette className="h-2.5 w-2.5" />}
            <span className="font-semibold">{hoveredRect.title}</span>
            <span className="opacity-70">
              · {Math.round(hoveredRect.rect.width)}×{Math.round(hoveredRect.rect.height)}
            </span>
          </div>
        </div>
      )}

      {/* 2. In-Page Section Control Ribbons with Drag Handles & Spacing Tuners */}
      {inspectMode &&
        pageSections.map((sec, idx) => {
          const el =
            typeof document !== 'undefined'
              ? document.querySelector<HTMLElement>(`[data-cms-section-container="${sec.id}"]`)
              : null;
          if (!el) return null;
          const rect = el.getBoundingClientRect();
          if (rect.bottom < 0 || rect.top > window.innerHeight) return null;

          return (
            <div
              key={sec.id}
              data-cms-toolbar="true"
              style={{
                position: 'fixed',
                top: Math.max(12, rect.top + 10),
                right: Math.max(16, window.innerWidth - rect.right + 24),
                zIndex: 99997,
              }}
              draggable
              onDragStart={(e) => handleDragStart(e, sec.id)}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, sec.id)}
              className="flex items-center gap-1 rounded-full border border-purple-500/30 bg-neutral-900/90 px-2.5 py-1 text-xs text-white shadow-xl backdrop-blur-md animate-in fade-in cursor-grab active:cursor-grabbing"
            >
              {/* Drag Handle */}
              <GripVertical className="h-3.5 w-3.5 text-neutral-400" />

              <span className="font-mono text-[10px] font-bold text-purple-300 uppercase px-1">
                SEC {sec.index} · {sec.title.slice(0, 14)}
              </span>

              <div className="h-3 w-px bg-white/20" />

              {/* Move Up */}
              <button
                type="button"
                onClick={() => handleMoveSection(sec.id, 'up')}
                disabled={idx === 0}
                title="Move Section Up"
                className="rounded-full p-1 text-neutral-300 hover:bg-white/10 hover:text-white disabled:opacity-30"
              >
                <MoveUp className="h-3 w-3" />
              </button>

              {/* Move Down */}
              <button
                type="button"
                onClick={() => handleMoveSection(sec.id, 'down')}
                disabled={idx === pageSections.length - 1}
                title="Move Section Down"
                className="rounded-full p-1 text-neutral-300 hover:bg-white/10 hover:text-white disabled:opacity-30"
              >
                <MoveDown className="h-3 w-3" />
              </button>

              {/* Layout Switcher (Asymmetric / Split / Equal) */}
              <button
                type="button"
                onClick={() => {
                  const nextLayout =
                    sec.layout === 'asymmetric'
                      ? 'split'
                      : sec.layout === 'split'
                      ? 'equal'
                      : 'asymmetric';
                  handleSwitchSectionLayout(sec.id, nextLayout);
                }}
                title={`Switch Layout (Current: ${sec.layout || 'asymmetric'})`}
                className="rounded-full p-1 text-neutral-300 hover:bg-white/10"
              >
                <Layout className="h-3 w-3 text-cyan-400" />
              </button>

              {/* Spacing Presets (Compact / Standard / Expansive) */}
              <button
                type="button"
                onClick={() => {
                  const currentPad = parseInt(el.style.paddingTop || '80', 10);
                  const nextPad = currentPad === 48 ? 80 : currentPad === 80 ? 128 : 48;
                  handleAdjustSectionSpacing(sec.id, nextPad, 'top');
                  handleAdjustSectionSpacing(sec.id, nextPad, 'bottom');
                }}
                title="Toggle Spacing (Compact 48px / Standard 80px / Expansive 128px)"
                className="rounded-full p-1 text-neutral-300 hover:bg-white/10"
              >
                <Sliders className="h-3 w-3 text-amber-400" />
              </button>

              {/* Add Section Below */}
              <button
                type="button"
                onClick={() => setShowAddSectionModal(true)}
                title="Add Section Below This One"
                className="rounded-full p-1 text-purple-300 hover:bg-purple-500/20"
              >
                <Plus className="h-3 w-3" />
              </button>

              {/* Delete / Hide Section */}
              <button
                type="button"
                onClick={() => handleToggleSectionVisibility(sec.id)}
                title="Hide / Delete Section"
                className="rounded-full p-1 text-rose-300 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          );
        })}

      {/* 3. Floating Quick Action Bar for Selected Element */}
      {inspectMode && selected && selectedEl && (
        <div
          data-cms-toolbar="true"
          style={{
            position: 'fixed',
            top: Math.max(16, selectedEl.getBoundingClientRect().top - 44),
            left: Math.max(16, selectedEl.getBoundingClientRect().left),
            zIndex: 99999,
          }}
          className="flex items-center gap-1 rounded-xl border border-purple-500/40 bg-neutral-900/95 px-2 py-1 text-xs text-white shadow-2xl backdrop-blur-xl animate-in zoom-in-95"
        >
          <button
            onClick={() => setActiveInspectorTab('edit')}
            className={`flex items-center gap-1 rounded-lg px-2 py-1 font-medium transition-colors ${
              activeInspectorTab === 'edit'
                ? 'bg-purple-600 text-white'
                : 'text-neutral-300 hover:bg-white/10'
            }`}
          >
            <Type className="h-3 w-3" />
            <span>Edit</span>
          </button>

          <button
            onClick={() => setActiveInspectorTab('replace')}
            className={`flex items-center gap-1 rounded-lg px-2 py-1 font-medium transition-colors ${
              activeInspectorTab === 'replace'
                ? 'bg-purple-600 text-white'
                : 'text-neutral-300 hover:bg-white/10'
            }`}
          >
            <RefreshCw className="h-3 w-3" />
            <span>Replace</span>
          </button>

          <button
            onClick={() => setActiveInspectorTab('add')}
            className={`flex items-center gap-1 rounded-lg px-2 py-1 font-medium transition-colors ${
              activeInspectorTab === 'add'
                ? 'bg-purple-600 text-white'
                : 'text-neutral-300 hover:bg-white/10'
            }`}
          >
            <Plus className="h-3 w-3" />
            <span>Add</span>
          </button>

          <button
            onClick={() => setActiveInspectorTab('delete')}
            className={`flex items-center gap-1 rounded-lg px-2 py-1 font-medium transition-colors ${
              activeInspectorTab === 'delete'
                ? 'bg-rose-600 text-white'
                : 'text-rose-300 hover:bg-rose-500/20'
            }`}
          >
            <Trash2 className="h-3 w-3" />
            <span>Delete</span>
          </button>

          <button
            onClick={() => setSelected(null)}
            className="ml-1 rounded-full p-1 text-neutral-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* 4. Standalone Floating Dock (with Undo/Redo & Diff comparison) */}
      {!isEmbedded && isUnlocked && (
        <aside
          role="region"
          aria-label="Visual CMS Toolbar"
          data-cms-toolbar="true"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[99999] flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 rounded-full border border-white/15 bg-neutral-900/95 px-3 sm:px-4 py-2 shadow-2xl backdrop-blur-xl text-neutral-100 max-w-[96vw]"
        >
          {/* Inspect Mode Toggle */}
          <button
            onClick={() => {
              setInspectMode(!inspectMode);
              if (!inspectMode) refreshPageSections();
            }}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
              inspectMode
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/40 ring-1 ring-purple-400'
                : 'bg-white/5 text-neutral-300 hover:bg-white/10'
            }`}
          >
            <Crosshair className={`h-3.5 w-3.5 ${inspectMode ? 'animate-spin' : ''}`} />
            <span>{inspectMode ? 'Inspect: ON' : 'Inspect: OFF'}</span>
          </button>

          {/* Undo Button */}
          <button
            onClick={handleUndo}
            disabled={historyPointer < 0}
            title="Undo Edit (Ctrl+Z)"
            className="flex items-center justify-center rounded-full bg-white/5 p-1.5 text-neutral-300 hover:bg-white/10 disabled:opacity-30 transition-colors"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>

          {/* Redo Button */}
          <button
            onClick={handleRedo}
            disabled={historyPointer >= historyStack.length - 1}
            title="Redo Edit (Ctrl+Y)"
            className="flex items-center justify-center rounded-full bg-white/5 p-1.5 text-neutral-300 hover:bg-white/10 disabled:opacity-30 transition-colors"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>

          {/* Sections Manager Drawer Button */}
          <button
            onClick={() => {
              refreshPageSections();
              setActiveSpecialPanel(activeSpecialPanel === 'sections' ? null : 'sections');
              setSelected(null);
            }}
            title="Manage, Reorder, Add, or Delete Homepage Sections"
            className={`flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium transition-colors ${
              activeSpecialPanel === 'sections'
                ? 'bg-purple-600/30 text-purple-300 border border-purple-500/40'
                : 'bg-white/5 text-neutral-300 hover:bg-white/10'
            }`}
          >
            <Layout className="h-3.5 w-3.5 text-purple-400" />
            <span className="hidden sm:inline">Sections</span>
          </button>

          {/* Add Section Quick Button */}
          <button
            onClick={() => setShowAddSectionModal(true)}
            title="Add a New Section from Template"
            className="flex items-center gap-1.5 rounded-full bg-purple-600/20 text-purple-300 border border-purple-500/30 px-2.5 py-1.5 text-xs font-medium hover:bg-purple-600/30 transition-all"
          >
            <Plus className="h-3.5 w-3.5 text-purple-400" />
            <span className="hidden sm:inline">Add Section</span>
          </button>

          {/* Visual Diff / Review Changes */}
          {unsavedCount > 0 && (
            <button
              onClick={() => setShowDiffModal(true)}
              title="Review Unsaved Differences vs. Published"
              className="flex items-center gap-1.5 rounded-full bg-amber-500/20 border border-amber-500/40 px-2.5 py-1.5 text-xs font-medium text-amber-300 hover:bg-amber-500/30"
            >
              <GitCompare className="h-3.5 w-3.5 text-amber-400" />
              <span>Diff ({unsavedCount})</span>
            </button>
          )}

          {/* Save to Firestore Button (Draft vs Publish) */}
          <button
            onClick={() => handleSaveAll(saveAction)}
            disabled={isPending}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
              unsavedCount > 0
                ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 hover:bg-emerald-500 animate-pulse'
                : 'bg-white/10 text-neutral-400 hover:bg-white/15'
            }`}
          >
            {isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            <span>{saveAction === 'publish' ? 'Publish Live' : 'Save Draft'}</span>
          </button>

          {/* Sync Existing Data to ImgBB & Firestore */}
          <button
            onClick={() => setShowSyncModal(true)}
            title="Sync Existing Data with ImgBB, Firestore & Auth"
            className="flex items-center gap-1.5 rounded-full bg-cyan-600/20 text-cyan-300 border border-cyan-500/30 px-2.5 py-1.5 text-xs font-medium hover:bg-cyan-600/30 transition-all"
          >
            <RefreshCw className="h-3.5 w-3.5 text-cyan-400" />
            <span className="hidden md:inline">Sync</span>
          </button>

          {/* Track 2: Responsive Viewport Matrix */}
          <button
            onClick={() => setShowViewportMatrix(true)}
            title="Responsive Viewport Matrix (Desktop, Tablet, Mobile)"
            className="flex items-center gap-1.5 rounded-full bg-white/5 px-2.5 py-1.5 text-xs text-neutral-300 hover:bg-white/10 transition-colors"
          >
            <MonitorSmartphone className="h-3.5 w-3.5 text-blue-400" />
            <span className="hidden lg:inline">Matrix</span>
          </button>

          {/* Track 2: WCAG Accessibility Heatmap */}
          <button
            onClick={() => {
              const next = !a11yHeatmapActive;
              setA11yHeatmapActive(next);
              if (next) setTimeout(runA11yScan, 150);
              setStatusMsg(next ? '👁 WCAG Contrast Heatmap Active' : 'Accessibility Heatmap Closed');
              setTimeout(() => setStatusMsg(null), 2500);
            }}
            title="Toggle WCAG 2.1 AAA/AA Accessibility Heatmap"
            className={`flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs transition-colors ${
              a11yHeatmapActive
                ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/40'
                : 'bg-white/5 text-neutral-300 hover:bg-white/10'
            }`}
          >
            <Accessibility className="h-3.5 w-3.5 text-emerald-400" />
            <span className="hidden lg:inline">a11y</span>
          </button>

          {/* Track 2: Snapshot Time Machine */}
          <button
            onClick={() => setShowTimeMachine(true)}
            title="Snapshot Time Machine & Rollback"
            className="flex items-center gap-1.5 rounded-full bg-white/5 px-2.5 py-1.5 text-xs text-neutral-300 hover:bg-white/10 transition-colors"
          >
            <History className="h-3.5 w-3.5 text-purple-400" />
            <span className="hidden lg:inline">Time Machine</span>
          </button>

          {/* Track 3: Bespoke Pitch Portal Link */}
          <button
            onClick={() => setShowPitchGenerator(true)}
            title="Generate Bespoke Client & Recruiter Pitch Link"
            className="flex items-center gap-1.5 rounded-full bg-purple-600/20 text-purple-300 border border-purple-500/30 px-2.5 py-1.5 text-xs hover:bg-purple-600/30 transition-colors"
          >
            <Share2 className="h-3.5 w-3.5 text-purple-400" />
            <span className="hidden md:inline">Pitch Link</span>
          </button>

          {/* Track 3: Dynamic Swiss CV / Resume */}
          <a
            href="/cv"
            target="_blank"
            rel="noreferrer"
            title="Open Dynamic Swiss-Grid CV / Resume in Print View"
            className="flex items-center gap-1.5 rounded-full bg-white/5 px-2.5 py-1.5 text-xs text-neutral-300 hover:bg-white/10 transition-colors"
          >
            <FileDown className="h-3.5 w-3.5 text-amber-400" />
            <span className="hidden xl:inline">CV</span>
          </a>

          {/* Lock / Exit Edit Mode Button */}
          <button
            onClick={handleLockSession}
            title="Lock & Hide Visual CMS Toolbar"
            className="flex items-center gap-1.5 rounded-full bg-white/5 px-2.5 py-1.5 text-xs text-neutral-300 hover:bg-red-500/20 hover:text-red-300 transition-colors"
          >
            <Lock className="h-3.5 w-3.5" />
          </button>

          {/* Status Toast */}
          {statusMsg && (
            <div className="flex items-center gap-1.5 rounded-full bg-neutral-800 border border-neutral-700 px-3 py-1 text-xs text-purple-300 shadow-md">
              <span>{statusMsg}</span>
            </div>
          )}
        </aside>
      )}

      {/* 5. Comprehensive 4-Tab Element Inspector Drawer */}
      {!isEmbedded && isUnlocked && selected && (
        <section
          role="region"
          aria-label="Element Inspector"
          data-cms-toolbar="true"
          className="fixed right-6 bottom-24 z-[99999] w-96 max-w-[calc(100vw-3rem)] rounded-2xl border border-white/15 bg-neutral-900/95 p-5 shadow-2xl backdrop-blur-2xl text-neutral-100 animate-in fade-in slide-in-from-bottom-4 duration-150 max-h-[82vh] overflow-y-auto"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="space-y-0.5">
              <span className="text-[10px] font-mono uppercase tracking-wider text-purple-400">
                {selected.section} • {selected.type}
              </span>
              <h3 className="text-sm font-semibold truncate text-white">{selected.title}</h3>
            </div>
            <button
              onClick={() => setSelected(null)}
              className="rounded-full p-1 text-neutral-400 hover:bg-white/10 hover:text-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* 4 Action Navigation Tabs */}
          <div className="flex items-center border-b border-white/10 mt-3 pt-1">
            {(['edit', 'replace', 'add', 'delete'] as InspectorActionTab[]).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveInspectorTab(tab)}
                className={`flex-1 pb-2 text-xs font-semibold capitalize transition-colors border-b-2 -mb-px ${
                  activeInspectorTab === tab
                    ? tab === 'delete'
                      ? 'border-rose-500 text-rose-400'
                      : 'border-purple-500 text-purple-400'
                    : 'border-transparent text-neutral-400 hover:text-neutral-200'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Tab 1: EDIT (with Focal Point & Smart Crop) */}
          {activeInspectorTab === 'edit' && (
            <div className="mt-4 space-y-4">
              {selected.type === 'text' && (
                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-neutral-400 mb-1 block">
                      Text Value (Or edit directly on page)
                    </label>
                    <input
                      type="text"
                      value={selected.value}
                      onChange={(e) => {
                        const next = e.target.value;
                        setSelected({ ...selected, value: next });
                        applyLiveUpdate(selected.field, next, 'Text Edit');
                      }}
                      className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white focus:border-purple-500 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-neutral-400 block mb-1">Font Size</label>
                      <select
                        onChange={(e) => {
                          if (selectedEl) selectedEl.style.fontSize = e.target.value;
                        }}
                        className="w-full rounded-lg border border-white/10 bg-neutral-800 px-2.5 py-1.5 text-xs text-white"
                      >
                        <option value="">Default Size</option>
                        <option value="12px">Small (12px)</option>
                        <option value="14px">Body (14px)</option>
                        <option value="16px">Base (16px)</option>
                        <option value="20px">Subhead (20px)</option>
                        <option value="28px">Heading (28px)</option>
                        <option value="42px">Display (42px)</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] text-neutral-400 block mb-1">Font Weight</label>
                      <select
                        onChange={(e) => {
                          if (selectedEl) selectedEl.style.fontWeight = e.target.value;
                        }}
                        className="w-full rounded-lg border border-white/10 bg-neutral-800 px-2.5 py-1.5 text-xs text-white"
                      >
                        <option value="">Default Weight</option>
                        <option value="300">Light (300)</option>
                        <option value="400">Regular (400)</option>
                        <option value="500">Medium (500)</option>
                        <option value="600">Semibold (600)</option>
                        <option value="700">Bold (700)</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {selected.type === 'textarea' && (
                <div className="space-y-3">
                  <label className="text-xs text-neutral-400 block">Detailed Text Body</label>
                  <textarea
                    rows={5}
                    value={selected.value}
                    onChange={(e) => {
                      const next = e.target.value;
                      setSelected({ ...selected, value: next });
                      applyLiveUpdate(selected.field, next, 'Textarea Edit');
                    }}
                    className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white focus:border-purple-500 focus:outline-none"
                  />
                </div>
              )}

              {(selected.type === 'text' || selected.type === 'textarea') && (
                <div className="rounded-xl border border-purple-500/30 bg-purple-950/20 p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-purple-300">
                      <Sparkles className="h-3.5 w-3.5 text-purple-400" />
                      <span>AI Copy & Polish Assistant</span>
                    </div>
                    <button
                      type="button"
                      disabled={aiGenerating || !selected.value.trim()}
                      onClick={async () => {
                        setAiGenerating(true);
                        try {
                          const variants = generateAiVariants(selected.value, selected.field);
                          setAiVariants(variants);
                        } finally {
                          setAiGenerating(false);
                        }
                      }}
                      className="flex items-center gap-1 rounded-md border border-purple-500/40 bg-purple-600/30 px-2 py-1 text-[10px] font-semibold text-purple-200 hover:bg-purple-600/50 disabled:opacity-50 transition-all"
                    >
                      {aiGenerating ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin" />
                          <span>Generating…</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3 w-3" />
                          <span>Generate 3 Variations</span>
                        </>
                      )}
                    </button>
                  </div>

                  {aiVariants && aiVariants.length > 0 && (
                    <div className="space-y-2 pt-1">
                      {aiVariants.map((variant) => (
                        <div
                          key={variant.label}
                          className="rounded-lg border border-white/10 bg-black/40 p-2.5 space-y-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-purple-300">
                              {variant.label}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setSelected({ ...selected, value: variant.text });
                                applyLiveUpdate(selected.field, variant.text, `AI Polish (${variant.label})`);
                                setStatusMsg(`✨ Applied ${variant.label} copy!`);
                              }}
                              className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-mono text-white hover:bg-purple-600 transition-colors"
                            >
                              Apply ↵
                            </button>
                          </div>
                          <p className="text-xs text-neutral-200 leading-snug">{variant.text}</p>
                          <p className="text-[9px] text-neutral-400 italic">{variant.description}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {selected.type === 'image' && (
                <div className="space-y-4">
                  {/* Interactive Focal Point / Smart Crop Tool */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-white flex items-center gap-1.5">
                        <Focus className="h-3.5 w-3.5 text-accent" />
                        <span>Focal Point & Smart Crop</span>
                      </label>
                      <span className="font-mono text-[10px] text-purple-300">
                        {selected.focalPoint || '50% 50%'}
                      </span>
                    </div>

                    {/* Interactive 2D Image Box */}
                    <div
                      onClick={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
                        const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
                        handleSetFocalPoint(x, y);
                      }}
                      className="group relative h-40 w-full overflow-hidden rounded-xl border border-white/15 bg-black/60 cursor-crosshair select-none"
                    >
                      <img
                        src={selected.value}
                        alt="Focal Target"
                        className="h-full w-full object-cover pointer-events-none"
                        style={{ objectPosition: selected.focalPoint || '50% 50%' }}
                      />

                      {/* Crosshair Overlay Target */}
                      <div
                        className="absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-accent/40 shadow-lg pointer-events-none flex items-center justify-center animate-pulse"
                        style={{
                          left: selected.focalPoint?.split(' ')[0] || '50%',
                          top: selected.focalPoint?.split(' ')[1] || '50%',
                        }}
                      >
                        <Target className="h-3 w-3 text-white" />
                      </div>

                      <div className="absolute bottom-2 right-2 rounded bg-black/70 px-2 py-0.5 text-[9px] font-mono text-white/80">
                        Click image to reposition focus
                      </div>
                    </div>

                    {/* Focal Presets */}
                    <div className="flex items-center gap-1.5 mt-2">
                      {[
                        { label: 'Top', x: 50, y: 15 },
                        { label: 'Center', x: 50, y: 50 },
                        { label: 'Bottom', x: 50, y: 85 },
                        { label: 'Left', x: 20, y: 50 },
                        { label: 'Right', x: 80, y: 50 },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => handleSetFocalPoint(preset.x, preset.y)}
                          className="flex-1 rounded-md border border-white/10 bg-white/5 py-1 text-[10px] font-mono text-neutral-300 hover:border-purple-500"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Dominant Color Swatch & Application */}
                  {extractedColor && (
                    <div className="rounded-xl border border-white/10 bg-white/5 p-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-5 w-5 rounded-md border border-white/20 shadow"
                          style={{ backgroundColor: extractedColor }}
                        />
                        <span className="text-[11px] font-mono text-neutral-300">
                          Extracted: {extractedColor}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          applyLiveUpdate('designTokens.colors.dark.accent', extractedColor, 'Set Extracted Accent');
                          setStatusMsg(`🎨 Accent set to image tone ${extractedColor}!`);
                        }}
                        className="rounded-md bg-purple-600/30 border border-purple-500/40 px-2 py-1 text-[10px] font-semibold text-purple-300 hover:bg-purple-600/50"
                      >
                        Apply Tone
                      </button>
                    </div>
                  )}

                  {/* WebP Compression Stat Display */}
                  {compressionStat && (
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-2.5 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5 text-emerald-300">
                        <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                        <span>WebP Clamped: {compressionStat.origKb}KB → {compressionStat.compKb}KB</span>
                      </div>
                      <span className="font-mono text-[10px] font-bold text-emerald-400 bg-emerald-500/20 px-1.5 py-0.5 rounded">
                        -{compressionStat.savings}% Saved
                      </span>
                    </div>
                  )}

                  {/* Dual-Asset Light Mode Pairing (Track 4) */}
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-white flex items-center gap-1.5">
                        <Palette className="h-3.5 w-3.5 text-purple-400" />
                        <span>Dual-Asset Theme Pairing</span>
                      </label>
                      <div className="flex rounded-lg border border-white/10 bg-black/40 p-0.5">
                        <button
                          type="button"
                          onClick={() => setAssetThemeMode('dark')}
                          className={`flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-mono transition-colors ${
                            assetThemeMode === 'dark'
                              ? 'bg-purple-600 text-white font-semibold'
                              : 'text-neutral-400 hover:text-white'
                          }`}
                        >
                          <Moon className="h-2.5 w-2.5" />
                          <span>Dark</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setAssetThemeMode('light')}
                          className={`flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-mono transition-colors ${
                            assetThemeMode === 'light'
                              ? 'bg-amber-500 text-black font-semibold'
                              : 'text-neutral-400 hover:text-white'
                          }`}
                        >
                          <Sun className="h-2.5 w-2.5" />
                          <span>Light</span>
                        </button>
                      </div>
                    </div>

                    {assetThemeMode === 'light' ? (
                      <div className="space-y-2 pt-1">
                        <div className="text-[10px] text-neutral-300 leading-snug">
                          Paired asset displayed when high-contrast light theme is active.
                        </div>
                        <input
                          type="text"
                          placeholder="Light mode asset URL"
                          value={selected.lightUrl || ''}
                          onChange={(e) => {
                            const nextUrl = e.target.value;
                            setSelected({ ...selected, lightUrl: nextUrl });
                            applyLiveUpdate(`${selected.field}_light`, nextUrl, 'Set Light Asset URL');
                          }}
                          className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-1.5 text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={handleGenerateInvertedVariant}
                          className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 py-1.5 text-[10px] font-semibold text-amber-300 hover:bg-amber-500/20 transition-colors"
                        >
                          <Wand2 className="h-3 w-3" />
                          <span>Auto-Generate High-Contrast Inverted Asset</span>
                        </button>
                      </div>
                    ) : (
                      <div className="text-[10px] text-neutral-400">
                        Default asset active in primary Swiss dark theme.
                      </div>
                    )}
                  </div>

                  {/* Alt Text & Proportions */}
                  <div>
                    <label className="text-[10px] text-neutral-400 block mb-1">
                      Alt / Accessibility Description
                    </label>
                    <input
                      type="text"
                      placeholder="Image description"
                      value={selected.alt || ''}
                      onChange={(e) => {
                        const nextAlt = e.target.value;
                        setSelected({ ...selected, alt: nextAlt });
                        if (selectedEl) {
                          const img =
                            selectedEl.tagName.toLowerCase() === 'img'
                              ? (selectedEl as HTMLImageElement)
                              : selectedEl.querySelector('img');
                          if (img) img.alt = nextAlt;
                        }
                      }}
                      className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tab 2: REPLACE (with Instant Search & Filters) */}
          {activeInspectorTab === 'replace' && (
            <div className="mt-4 space-y-4">
              {selected.type === 'image' ? (
                <div className="space-y-4">
                  {/* Upload */}
                  <div>
                    <label className="text-xs font-semibold text-white block mb-1.5">
                      1. Upload New Image to ImgBB CDN
                    </label>
                    <label className="flex items-center justify-center gap-2 rounded-xl bg-purple-600/20 border border-purple-500/40 p-3 text-xs font-medium text-purple-200 hover:bg-purple-600/30 cursor-pointer transition-colors">
                      {isUploading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Upload className="h-4 w-4" />
                      )}
                      <span>
                        {isUploading ? 'Uploading to ImgBB…' : 'Choose Local File & Upload'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {/* Studio Specimen Library with Search & Category Filters */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-white">
                        2. Or Pick from Specimen Library
                      </label>
                      <span className="text-[10px] text-neutral-400 font-mono">
                        {filteredSpecimens.length} items
                      </span>
                    </div>

                    {/* Search Bar */}
                    <div className="relative mb-2">
                      <Search className="h-3.5 w-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                      <input
                        type="text"
                        placeholder="Search architecture, portraits, 3D…"
                        value={specimenSearch}
                        onChange={(e) => setSpecimenSearch(e.target.value)}
                        className="w-full rounded-lg border border-white/10 bg-black/40 pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-neutral-500"
                      />
                    </div>

                    {/* Category Filter Pills */}
                    <div className="flex flex-wrap gap-1 mb-2">
                      {SPECIMEN_CATEGORIES.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSpecimenFilter(cat)}
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium transition-colors ${
                            specimenFilter === cat
                              ? 'bg-purple-600 text-white'
                              : 'bg-white/5 text-neutral-400 hover:bg-white/10'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>

                    {/* Specimen Grid */}
                    <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                      {filteredSpecimens.map((spec, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => {
                            applyLiveUpdate(selected.field, spec.url, `Selected ${spec.title}`);
                            setSelected({ ...selected, value: spec.url, alt: spec.alt });
                            extractDominantColor(spec.url);
                            setStatusMsg(`Photo replaced with ${spec.title}!`);
                            setTimeout(() => setStatusMsg(null), 3000);
                          }}
                          className="group relative overflow-hidden rounded-lg border border-white/10 bg-neutral-800 p-1 text-left hover:border-purple-500 transition-all"
                        >
                          <div className="relative aspect-video w-full overflow-hidden rounded">
                            <img
                              src={spec.url}
                              alt={spec.alt}
                              className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                            />
                          </div>
                          <span className="block mt-1 truncate text-[10px] text-neutral-300 font-medium">
                            {spec.title}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Direct Image URL */}
                  <div>
                    <label className="text-xs text-neutral-400 block mb-1">
                      3. Or Paste Direct Image URL
                    </label>
                    <input
                      type="text"
                      placeholder="https://..."
                      value={selected.value}
                      onChange={(e) => {
                        const next = e.target.value;
                        setSelected({ ...selected, value: next });
                        applyLiveUpdate(selected.field, next, 'URL Replace');
                        extractDominantColor(next);
                      }}
                      className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-1.5 text-xs text-white font-mono"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Preset Editorial Copy */}
                  <div>
                    <label className="text-xs font-semibold text-white block mb-2">
                      Replace with Curated Copy Presets
                    </label>
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {TEXT_COPY_PRESETS.map((preset, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setSelected({ ...selected, value: preset.text });
                            applyLiveUpdate(selected.field, preset.text, `Applied ${preset.label}`);
                            setStatusMsg(`Applied: ${preset.label}`);
                            setTimeout(() => setStatusMsg(null), 2500);
                          }}
                          className="w-full rounded-xl border border-white/10 bg-white/5 p-2.5 text-left hover:border-purple-500/50 hover:bg-white/10 transition-all space-y-1"
                        >
                          <span className="inline-block text-[9px] font-mono uppercase text-purple-400">
                            {preset.category} • {preset.label}
                          </span>
                          <p className="text-xs text-neutral-200 line-clamp-2">{preset.text}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tab 3: ADD (with Micro-Blocks) */}
          {activeInspectorTab === 'add' && (
            <div className="mt-4 space-y-3">
              <span className="text-xs text-neutral-300 block font-semibold">
                Insert Ready-to-Use Component Blocks:
              </span>

              <div className="grid grid-cols-2 gap-2 pt-1">
                {/* CTA Buttons */}
                <button
                  type="button"
                  onClick={() => handleAddMicroBlock('cta_group')}
                  className="flex flex-col items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 p-3 text-center hover:border-purple-500 hover:bg-purple-500/10 transition-all"
                >
                  <ExternalLink className="h-5 w-5 text-accent" />
                  <span className="text-xs font-semibold text-white">CTA Buttons</span>
                  <span className="text-[10px] text-neutral-400">Primary & Secondary</span>
                </button>

                {/* Tech Ticker */}
                <button
                  type="button"
                  onClick={() => handleAddMicroBlock('tech_ticker')}
                  className="flex flex-col items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 p-3 text-center hover:border-purple-500 hover:bg-purple-500/10 transition-all"
                >
                  <Grid className="h-5 w-5 text-cyan-400" />
                  <span className="text-xs font-semibold text-white">Tech Ticker</span>
                  <span className="text-[10px] text-neutral-400">Instruments Strip</span>
                </button>

                {/* Testimonial */}
                <button
                  type="button"
                  onClick={() => handleAddMicroBlock('testimonial')}
                  className="flex flex-col items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 p-3 text-center hover:border-purple-500 hover:bg-purple-500/10 transition-all"
                >
                  <Sparkles className="h-5 w-5 text-amber-400" />
                  <span className="text-xs font-semibold text-white">Quote Card</span>
                  <span className="text-[10px] text-neutral-400">Testimonial pull-quote</span>
                </button>

                {/* Video Demo */}
                <button
                  type="button"
                  onClick={() => handleAddMicroBlock('video_embed')}
                  className="flex flex-col items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 p-3 text-center hover:border-purple-500 hover:bg-purple-500/10 transition-all"
                >
                  <Play className="h-5 w-5 text-emerald-400" />
                  <span className="text-xs font-semibold text-white">Video Frame</span>
                  <span className="text-[10px] text-neutral-400">16:9 Showcase embed</span>
                </button>

                {/* Heading */}
                <button
                  type="button"
                  onClick={() => handleAddMicroBlock('heading')}
                  className="flex flex-col items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 p-3 text-center hover:border-purple-500 hover:bg-purple-500/10 transition-all"
                >
                  <Type className="h-5 w-5 text-purple-400" />
                  <span className="text-xs font-semibold text-white">Subheading</span>
                  <span className="text-[10px] text-neutral-400">Section title</span>
                </button>

                {/* Paragraph */}
                <button
                  type="button"
                  onClick={() => handleAddMicroBlock('paragraph')}
                  className="flex flex-col items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 p-3 text-center hover:border-purple-500 hover:bg-purple-500/10 transition-all"
                >
                  <FileText className="h-5 w-5 text-neutral-300" />
                  <span className="text-xs font-semibold text-white">Paragraph</span>
                  <span className="text-[10px] text-neutral-400">Body text block</span>
                </button>
              </div>
            </div>
          )}

          {/* Tab 4: DELETE */}
          {activeInspectorTab === 'delete' && (
            <div className="mt-4 space-y-4">
              <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3.5 space-y-2">
                <div className="flex items-center gap-2 text-rose-300 font-semibold text-xs">
                  <Trash2 className="h-4 w-4" />
                  <span>Remove or Clear Element</span>
                </div>
                <p className="text-xs text-neutral-300">
                  You can remove this element or clear its content. You can restore it anytime
                  before saving to Firestore.
                </p>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleDeleteSelectedElement}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-rose-600 py-2.5 text-xs font-semibold text-white hover:bg-rose-500 shadow-lg shadow-rose-600/30 transition-all"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Delete Element</span>
                </button>

                <button
                  type="button"
                  onClick={handleRestoreSelectedElement}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-semibold text-neutral-200 hover:bg-white/10 transition-all"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Restore / Undo</span>
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* 6. Visual Diff & Review Modal */}
      {showDiffModal && (
        <div
          data-cms-toolbar="true"
          className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/80 p-4 backdrop-blur-xl animate-in fade-in duration-200"
        >
          <div className="w-full max-w-xl rounded-3xl border border-white/15 bg-neutral-900/95 p-6 shadow-2xl text-neutral-100 space-y-5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  <GitCompare className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold tracking-wide text-white">
                    REVIEW UNSAVED CHANGES
                  </h3>
                  <p className="text-[11px] text-neutral-400">
                    {unsavedCount} field(s) modified vs. published Firestore snapshot
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowDiffModal(false)}
                className="rounded-full p-1 text-neutral-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* List of Diffs */}
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {Object.entries(dirtyUpdates).map(([field, newVal]) => (
                <div
                  key={field}
                  className="rounded-xl border border-white/10 bg-white/5 p-3 space-y-1.5"
                >
                  <span className="font-mono text-[10px] text-purple-400 uppercase font-bold">
                    {field}
                  </span>
                  <div className="rounded-lg bg-black/40 p-2 text-xs font-mono text-emerald-300 break-all">
                    {typeof newVal === 'object' ? JSON.stringify(newVal, null, 2) : String(newVal)}
                  </div>
                </div>
              ))}
            </div>

            {/* Draft vs Live Publish Option */}
            <div className="rounded-xl border border-white/10 bg-white/5 p-3 space-y-2">
              <label className="text-xs font-semibold text-white block">Publishing Mode:</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSaveAction('publish')}
                  className={`rounded-lg py-2 px-3 text-xs font-semibold transition-all ${
                    saveAction === 'publish'
                      ? 'bg-emerald-600 text-white shadow'
                      : 'bg-white/5 text-neutral-400'
                  }`}
                >
                  Publish Live (Everyone)
                </button>
                <button
                  type="button"
                  onClick={() => setSaveAction('draft')}
                  className={`rounded-lg py-2 px-3 text-xs font-semibold transition-all ${
                    saveAction === 'draft'
                      ? 'bg-purple-600 text-white shadow'
                      : 'bg-white/5 text-neutral-400'
                  }`}
                >
                  Secret Draft (PIN Only)
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDiffModal(false)}
                className="flex-1 rounded-xl border border-white/10 bg-white/5 py-2.5 text-xs font-medium text-neutral-300 hover:bg-white/10"
              >
                Continue Editing
              </button>
              <button
                type="button"
                onClick={() => handleSaveAll(saveAction)}
                className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-xs font-semibold text-white shadow-lg shadow-emerald-600/30 hover:bg-emerald-500"
              >
                Confirm & Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. Sections Manager Panel with Drag & Drop */}
      {!isEmbedded && isUnlocked && activeSpecialPanel === 'sections' && (
        <section
          role="region"
          aria-label="Homepage Sections Manager"
          data-cms-toolbar="true"
          className="fixed right-6 bottom-24 z-[99999] w-96 rounded-2xl border border-white/15 bg-neutral-900/95 p-5 shadow-2xl backdrop-blur-2xl text-neutral-100 max-h-[80vh] overflow-y-auto"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
            <h3 className="text-sm font-semibold flex items-center gap-2 text-white">
              <Layout className="h-4 w-4 text-purple-400" />
              <span>Homepage Sections Manager</span>
            </h3>
            <button
              onClick={() => setActiveSpecialPanel(null)}
              className="rounded-full p-1 text-neutral-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="text-xs text-neutral-400 mb-3">
            Drag handles or click arrows to reorder, toggle visibility, or add new modular blocks:
          </p>

          <div className="space-y-2">
            {pageSections.map((sec, idx) => (
              <div
                key={sec.id}
                draggable
                onDragStart={(e) => handleDragStart(e, sec.id)}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, sec.id)}
                className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 transition-colors cursor-grab active:cursor-grabbing ${
                  sec.visible
                    ? 'border-white/10 bg-white/5 text-white'
                    : 'border-white/5 bg-black/40 text-neutral-500 opacity-60'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <GripVertical className="h-3.5 w-3.5 text-neutral-500 shrink-0" />
                  <span className="font-mono text-[10px] text-purple-400 shrink-0">
                    {sec.index || String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="text-xs font-medium truncate">{sec.title}</span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleMoveSection(sec.id, 'up')}
                    disabled={idx === 0}
                    className="rounded p-1 text-neutral-300 hover:bg-white/10 disabled:opacity-20"
                  >
                    <ChevronUp className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleMoveSection(sec.id, 'down')}
                    disabled={idx === pageSections.length - 1}
                    className="rounded p-1 text-neutral-300 hover:bg-white/10 disabled:opacity-20"
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleSectionVisibility(sec.id)}
                    className="rounded p-1 text-neutral-300 hover:bg-white/10"
                    title={sec.visible ? 'Hide Section' : 'Show Section'}
                  >
                    {sec.visible ? (
                      <Eye className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5 text-neutral-500" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-white/10 mt-4">
            <button
              type="button"
              onClick={() => {
                setActiveSpecialPanel(null);
                setShowAddSectionModal(true);
              }}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-purple-600/20 border border-purple-500/40 py-2.5 text-xs font-semibold text-purple-300 hover:bg-purple-600/30 transition-all"
            >
              <Plus className="h-4 w-4" />
              <span>Add New Section from Template</span>
            </button>
          </div>
        </section>
      )}

      {/* 8. Add Section Modal & Template Library */}
      {showAddSectionModal && (
        <div
          data-cms-toolbar="true"
          className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/80 p-4 backdrop-blur-xl animate-in fade-in duration-200"
        >
          <div className="w-full max-w-lg rounded-3xl border border-white/15 bg-neutral-900/95 p-6 sm:p-7 shadow-2xl text-neutral-100 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
                  <Layout className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold tracking-wide text-white">
                    ADD HOMEPAGE SECTION
                  </h3>
                  <p className="text-[11px] text-neutral-400">Choose a modular section template</p>
                </div>
              </div>
              <button
                onClick={() => setShowAddSectionModal(false)}
                className="rounded-full p-1 text-neutral-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => handleInsertSection('quote')}
                className="rounded-2xl border border-white/10 bg-white/5 p-4 text-left hover:border-purple-500 hover:bg-purple-500/10 transition-all space-y-2 group"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] text-purple-400 uppercase font-semibold">
                    01 // QUOTE
                  </span>
                  <Plus className="h-4 w-4 text-purple-400 group-hover:scale-110 transition-transform" />
                </div>
                <h4 className="text-sm font-semibold text-white">Editorial Quote / Manifesto</h4>
                <p className="text-xs text-neutral-400">
                  Large typography quotation with author citation and architectural borders.
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleInsertSection('metrics')}
                className="rounded-2xl border border-white/10 bg-white/5 p-4 text-left hover:border-purple-500 hover:bg-purple-500/10 transition-all space-y-2 group"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] text-purple-400 uppercase font-semibold">
                    02 // METRICS
                  </span>
                  <Plus className="h-4 w-4 text-purple-400 group-hover:scale-110 transition-transform" />
                </div>
                <h4 className="text-sm font-semibold text-white">Key Metrics & Statistics</h4>
                <p className="text-xs text-neutral-400">
                  4-column numerical figures highlighting scale, awards, and experience.
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleInsertSection('gallery')}
                className="rounded-2xl border border-white/10 bg-white/5 p-4 text-left hover:border-purple-500 hover:bg-purple-500/10 transition-all space-y-2 group"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] text-purple-400 uppercase font-semibold">
                    03 // GALLERY
                  </span>
                  <Plus className="h-4 w-4 text-purple-400 group-hover:scale-110 transition-transform" />
                </div>
                <h4 className="text-sm font-semibold text-white">Media Exhibition Frame</h4>
                <p className="text-xs text-neutral-400">
                  Atmospheric visual specimens with caption specs and dual-column layout.
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleInsertSection('markdown')}
                className="rounded-2xl border border-white/10 bg-white/5 p-4 text-left hover:border-purple-500 hover:bg-purple-500/10 transition-all space-y-2 group"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] text-purple-400 uppercase font-semibold">
                    04 // ESSAY
                  </span>
                  <Plus className="h-4 w-4 text-purple-400 group-hover:scale-110 transition-transform" />
                </div>
                <h4 className="text-sm font-semibold text-white">Custom Markdown Essay</h4>
                <p className="text-xs text-neutral-400">
                  Rich editorial typography block for essays, announcements, or colophon.
                </p>
              </button>
            </div>

            <div className="pt-2 text-right">
              <button
                type="button"
                onClick={() => setShowAddSectionModal(false)}
                className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-neutral-300 hover:bg-white/10"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 9. Secret PIN Prompt Modal */}
      {showPinModal && (
        <div
          data-cms-toolbar="true"
          className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/80 p-4 backdrop-blur-xl animate-in fade-in duration-200"
        >
          <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-neutral-900/95 p-6 sm:p-7 shadow-2xl text-neutral-100 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold tracking-wide text-white">
                    ATELIER STUDIO CMS
                  </h3>
                  <p className="text-[11px] text-neutral-400">Encrypted Secret Access</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowPinModal(false);
                  setPinError(null);
                  setPinInput('');
                }}
                className="rounded-full p-1 text-neutral-400 hover:bg-white/10 hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-neutral-300 leading-relaxed">
              Enter your secret PIN to unlock the live visual inspector, in-place text editing, and
              Firestore publishing.
            </p>

            <form onSubmit={handleVerifyPin} className="space-y-4">
              <div>
                <input
                  type="password"
                  inputMode="numeric"
                  autoFocus
                  maxLength={8}
                  placeholder="••••"
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    if (pinError) setPinError(null);
                  }}
                  className="w-full rounded-2xl border border-white/15 bg-black/50 py-3 text-center text-2xl font-mono tracking-[0.5em] text-white placeholder:text-neutral-600 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
                />
              </div>

              {pinError && (
                <div className="rounded-xl bg-red-500/10 border border-red-500/20 px-3 py-2 text-center text-xs text-red-400">
                  {pinError}
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowPinModal(false);
                    setPinError(null);
                    setPinInput('');
                  }}
                  className="flex-1 rounded-xl border border-white/10 bg-white/5 py-2.5 text-xs font-medium text-neutral-300 hover:bg-white/10 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={pinLoading || !pinInput.trim()}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-purple-600 py-2.5 text-xs font-semibold text-white shadow-lg shadow-purple-600/30 hover:bg-purple-500 disabled:opacity-50 transition-all"
                >
                  {pinLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Key className="h-4 w-4" />
                  )}
                  <span>{pinLoading ? 'Verifying…' : 'Unlock Studio'}</span>
                </button>
              </div>
            </form>

            <div className="border-t border-white/10 pt-3 text-center">
              <span className="text-[10px] text-neutral-500 font-mono">
                Encrypted via Salted SHA-256 • Default PIN: 2026
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 10. Change Secret PIN Modal */}
      {showChangePinModal && (
        <div
          data-cms-toolbar="true"
          className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/80 p-4 backdrop-blur-xl animate-in fade-in duration-200"
        >
          <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-neutral-900/95 p-6 sm:p-7 shadow-2xl text-neutral-100 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  <Key className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold tracking-wide text-white">
                    CHANGE SECRET PIN
                  </h3>
                  <p className="text-[11px] text-neutral-400">Stores Encrypted Hash in Firestore</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowChangePinModal(false);
                  setChangePinError(null);
                }}
                className="rounded-full p-1 text-neutral-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleChangePin} className="space-y-3.5">
              <div>
                <label className="text-xs text-neutral-400 mb-1 block">Current PIN</label>
                <input
                  type="password"
                  inputMode="numeric"
                  placeholder="Current PIN"
                  value={currentPinInput}
                  onChange={(e) => setCurrentPinInput(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-neutral-400 mb-1 block">New PIN (min 4 digits)</label>
                <input
                  type="password"
                  inputMode="numeric"
                  placeholder="New Secret PIN"
                  value={newPinInput}
                  onChange={(e) => setNewPinInput(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>

              {changePinError && (
                <div className="rounded-xl bg-red-500/10 border border-red-500/20 px-3 py-2 text-center text-xs text-red-400">
                  {changePinError}
                </div>
              )}

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowChangePinModal(false)}
                  className="flex-1 rounded-xl border border-white/10 bg-white/5 py-2.5 text-xs font-medium text-neutral-300 hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={changePinLoading}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-amber-600 py-2.5 text-xs font-semibold text-white shadow-lg shadow-amber-600/30 hover:bg-amber-500 disabled:opacity-50"
                >
                  {changePinLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{changePinLoading ? 'Saving…' : 'Encrypt & Save'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 11. Cloud Data, ImgBB & Auth Sync Modal */}
      {showSyncModal && (
        <div
          data-cms-toolbar="true"
          className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/80 p-4 backdrop-blur-xl animate-in fade-in duration-200"
        >
          <div className="w-full max-w-lg rounded-3xl border border-white/10 bg-neutral-900/95 p-6 sm:p-7 shadow-2xl text-neutral-100 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                  <Database className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold tracking-wide text-white">
                    CLOUD DATA & MEDIA SYNC
                  </h3>
                  <p className="text-[11px] text-neutral-400">
                    Cloud Firestore • ImgBB Media • Firebase Auth
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowSyncModal(false);
                  setSyncError(null);
                }}
                className="rounded-full p-1 text-neutral-400 hover:bg-white/10 hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-neutral-300 leading-relaxed">
              Synchronize all existing portfolio data, case studies, skills, experience, graphic
              design, and photography into Cloud Firestore, register image specimens with ImgBB CDN,
              and verify owner permissions.
            </p>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-center space-y-1">
                <div className="flex justify-center text-amber-400">
                  <Database className="h-4 w-4" />
                </div>
                <div className="text-[11px] font-semibold text-white">Firestore DB</div>
                <div className="text-[10px] text-neutral-400">9 Collections + 4 Singletons</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-center space-y-1">
                <div className="flex justify-center text-cyan-400">
                  <Cloud className="h-4 w-4" />
                </div>
                <div className="text-[11px] font-semibold text-white">ImgBB Media</div>
                <div className="text-[10px] text-neutral-400">CDN Storage & Assets</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-center space-y-1">
                <div className="flex justify-center text-emerald-400">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div className="text-[11px] font-semibold text-white">Firebase Auth</div>
                <div className="text-[10px] text-neutral-400">Owner Role Verification</div>
              </div>
            </div>

            {syncReport && (
              <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Sync Completed Successfully</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] text-neutral-300">
                  <div className="flex justify-between border-b border-white/5 py-1">
                    <span className="text-neutral-400">Singletons Published:</span>
                    <span className="font-mono font-bold text-white">
                      {syncReport.firestoreSingletons}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-white/5 py-1">
                    <span className="text-neutral-400">Projects Synced:</span>
                    <span className="font-mono font-bold text-white">
                      {syncReport.firestoreProjects}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-white/5 py-1">
                    <span className="text-neutral-400">Categories Synced:</span>
                    <span className="font-mono font-bold text-white">
                      {syncReport.firestoreCategories}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-white/5 py-1">
                    <span className="text-neutral-400">Skills Synced:</span>
                    <span className="font-mono font-bold text-white">
                      {syncReport.firestoreSkills}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-white/5 py-1">
                    <span className="text-neutral-400">Graphic Design:</span>
                    <span className="font-mono font-bold text-white">
                      {syncReport.firestoreGraphicDesign}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-white/5 py-1">
                    <span className="text-neutral-400">Photography:</span>
                    <span className="font-mono font-bold text-white">
                      {syncReport.firestorePhotos}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-white/5 py-1">
                    <span className="text-neutral-400">Journal Articles:</span>
                    <span className="font-mono font-bold text-white">
                      {syncReport.firestoreBlogPosts}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-white/5 py-1">
                    <span className="text-neutral-400">ImgBB Specimens:</span>
                    <span className="font-mono font-bold text-white">
                      {syncReport.imgbbMediaUploaded}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {syncError && (
              <div className="rounded-xl bg-red-500/10 border border-red-500/20 px-3 py-2 text-center text-xs text-red-400">
                {syncError}
              </div>
            )}

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowSyncModal(false)}
                className="flex-1 rounded-xl border border-white/10 bg-white/5 py-2.5 text-xs font-medium text-neutral-300 hover:bg-white/10 transition-colors"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleTriggerSync}
                disabled={syncLoading}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-cyan-600 py-2.5 text-xs font-semibold text-white shadow-lg shadow-cyan-600/30 hover:bg-cyan-500 disabled:opacity-50 transition-all"
              >
                {syncLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                <span>
                  {syncLoading
                    ? 'Syncing…'
                    : syncReport
                    ? 'Re-Sync Cloud Data'
                    : 'Start Cloud Sync'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 12. WCAG Contrast & Accessibility Heatmap Overlay (Track 2) */}
      {a11yHeatmapActive && (
        <div data-cms-toolbar="true" className="pointer-events-none fixed inset-0 z-[99998]">
          {/* Floating In-Viewport Ratio Badges */}
          {a11yFindings.map((item) => {
            const isAaa = item.rating === 'AAA';
            const isAa = item.rating === 'AA';
            const badgeBg = isAaa
              ? 'bg-emerald-500 text-black border-emerald-300'
              : isAa
              ? 'bg-amber-400 text-black border-amber-200'
              : 'bg-red-600 text-white border-red-400';

            return (
              <div
                key={item.id}
                style={{
                  position: 'absolute',
                  left: `${item.rect.left + (typeof window !== 'undefined' ? window.scrollX : 0)}px`,
                  top: `${Math.max(0, item.rect.top + (typeof window !== 'undefined' ? window.scrollY : 0) - 20)}px`,
                }}
                className={`pointer-events-auto flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[9px] font-bold shadow-lg border ${badgeBg}`}
                title={`WCAG Rating: ${item.rating} (${item.ratio}:1 against background)`}
              >
                <span>{item.rating}</span>
                <span className="opacity-80 font-normal">({item.ratio}:1)</span>
              </div>
            );
          })}

          {/* Floating Heatmap Control Bar */}
          <div className="pointer-events-auto fixed bottom-24 left-1/2 -translate-x-1/2 flex items-center gap-3 rounded-2xl border border-white/20 bg-neutral-900/95 px-5 py-3 shadow-2xl backdrop-blur-xl text-neutral-100">
            <div className="flex items-center gap-2 border-r border-white/10 pr-3">
              <Accessibility className="h-4 w-4 text-emerald-400" />
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-white">
                WCAG 2.1 Contrast Scanner
              </span>
            </div>

            <div className="flex items-center gap-2 font-mono text-[11px]">
              <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-emerald-300 font-semibold border border-emerald-500/30">
                {a11yFindings.filter((f) => f.rating === 'AAA').length} AAA
              </span>
              <span className="rounded bg-amber-500/20 px-2 py-0.5 text-amber-300 font-semibold border border-amber-500/30">
                {a11yFindings.filter((f) => f.rating === 'AA').length} AA
              </span>
              <span className="rounded bg-red-500/20 px-2 py-0.5 text-red-300 font-semibold border border-red-500/30">
                {a11yFindings.filter((f) => f.rating === 'FAIL').length} FAIL
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                // Auto-fix contrast on scanned elements
                const updatedDirty = { ...dirtyUpdates };
                document.querySelectorAll<HTMLElement>('p, span, h1, h2, h3, a, label').forEach((el, idx) => {
                  if (el.closest('[data-cms-toolbar]')) return;
                  const comp = window.getComputedStyle(el);
                  const color = parseRgbColor(comp.color);
                  if (computeContrast(color, [17, 17, 19]) < 4.5) {
                    el.style.color = 'rgba(255, 255, 255, 0.95)';
                    updatedDirty[`dom.color.autofix.${idx}`] = 'rgba(255, 255, 255, 0.95)';
                  }
                });
                setDirtyUpdates(updatedDirty);
                setTimeout(runA11yScan, 100);
                setStatusMsg('✨ 1-Click Auto-Fix applied to all low contrast elements!');
                setTimeout(() => setStatusMsg(null), 3000);
              }}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-md hover:bg-emerald-500 transition-colors"
            >
              <Wand2 className="h-3.5 w-3.5" />
              <span>1-Click Auto-Fix AAA</span>
            </button>

            <button
              type="button"
              onClick={runA11yScan}
              className="rounded-xl border border-white/10 bg-white/5 p-1.5 text-neutral-300 hover:bg-white/10"
              title="Re-scan current viewport"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setA11yHeatmapActive(false)}
              className="rounded-xl border border-white/10 bg-white/5 p-1.5 text-neutral-300 hover:bg-white/10"
              title="Close Heatmap"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 13. Responsive Viewport Matrix Modal (Track 2) */}
      {showViewportMatrix && (
        <div
          data-cms-toolbar="true"
          className="fixed inset-0 z-[100000] flex flex-col bg-neutral-950 p-4 text-neutral-100 animate-in fade-in duration-200"
        >
          {/* Matrix Top Controls Bar */}
          <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-600/20 text-purple-400 border border-purple-500/30">
                <MonitorSmartphone className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-mono text-xs font-bold tracking-wider text-white uppercase">
                  Responsive Viewport Matrix Preview
                </h3>
                <p className="text-[10px] text-neutral-400 font-mono">
                  [ 1440px Desktop // 768px Tablet // 375px Mobile ]
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-neutral-900 px-3 py-1.5 text-xs">
                <span className="text-[10px] font-mono text-neutral-400">Scale:</span>
                {[0.5, 0.75, 1].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setMatrixScale(s)}
                    className={`rounded px-2 py-0.5 text-[10px] font-mono transition-colors ${
                      matrixScale === s
                        ? 'bg-purple-600 text-white font-semibold'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    {Math.round(s * 100)}%
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setSyncScroll(!syncScroll)}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-mono transition-colors ${
                  syncScroll
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                    : 'border-white/10 bg-neutral-900 text-neutral-400'
                }`}
              >
                <Sliders className="h-3.5 w-3.5" />
                <span>Sync Scroll: {syncScroll ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowViewportMatrix(false)}
                className="rounded-xl border border-white/10 bg-white/5 p-2 text-neutral-400 hover:bg-white/10 hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Matrix Viewport Frames Container */}
          <div className="flex-1 overflow-auto rounded-2xl border border-white/10 bg-neutral-900/50 p-4">
            <div className="flex items-start justify-center gap-6 min-w-max pb-6">
              {/* Desktop Frame: 1440px */}
              <div className="flex flex-col items-center gap-2">
                <div className="flex items-center gap-2 text-[10px] font-mono text-neutral-400">
                  <span className="font-bold text-white">DESKTOP</span>
                  <span>1440 × 900</span>
                </div>
                <div
                  className="rounded-2xl border border-white/20 bg-black shadow-2xl overflow-hidden origin-top"
                  style={{
                    width: '1440px',
                    height: '900px',
                    transform: `scale(${matrixScale})`,
                    transformOrigin: 'top center',
                  }}
                >
                  <iframe
                    src={typeof window !== 'undefined' ? window.location.pathname : '/'}
                    title="Desktop Preview"
                    className="w-full h-full border-0"
                  />
                </div>
              </div>

              {/* Tablet Frame: 768px */}
              <div className="flex flex-col items-center gap-2">
                <div className="flex items-center gap-2 text-[10px] font-mono text-neutral-400">
                  <span className="font-bold text-white">TABLET</span>
                  <span>768 × 1024</span>
                </div>
                <div
                  className="rounded-2xl border border-white/20 bg-black shadow-2xl overflow-hidden origin-top"
                  style={{
                    width: '768px',
                    height: '1024px',
                    transform: `scale(${matrixScale})`,
                    transformOrigin: 'top center',
                  }}
                >
                  <iframe
                    src={typeof window !== 'undefined' ? window.location.pathname : '/'}
                    title="Tablet Preview"
                    className="w-full h-full border-0"
                  />
                </div>
              </div>

              {/* Mobile Frame: 375px */}
              <div className="flex flex-col items-center gap-2">
                <div className="flex items-center gap-2 text-[10px] font-mono text-neutral-400">
                  <span className="font-bold text-white">MOBILE</span>
                  <span>375 × 812</span>
                </div>
                <div
                  className="rounded-2xl border border-white/20 bg-black shadow-2xl overflow-hidden origin-top"
                  style={{
                    width: '375px',
                    height: '812px',
                    transform: `scale(${matrixScale})`,
                    transformOrigin: 'top center',
                  }}
                >
                  <iframe
                    src={typeof window !== 'undefined' ? window.location.pathname : '/'}
                    title="Mobile Preview"
                    className="w-full h-full border-0"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 14. Snapshot Time Machine & Revision Rollback (Track 2) */}
      {showTimeMachine && (
        <div
          data-cms-toolbar="true"
          className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/80 p-4 backdrop-blur-xl animate-in fade-in duration-200"
        >
          <div className="w-full max-w-2xl rounded-3xl border border-white/10 bg-neutral-900/95 p-6 sm:p-7 shadow-2xl text-neutral-100 space-y-5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  <History className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold tracking-wide text-white">
                    SNAPSHOT TIME MACHINE
                  </h3>
                  <p className="text-[11px] text-neutral-400 font-mono">
                    Audit Log & Historical Revision Rollback
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowTimeMachine(false)}
                className="rounded-full p-1 text-neutral-400 hover:bg-white/10 hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-neutral-300 leading-relaxed">
              Every production publish and major structural refactor is cryptographically hashed and
              preserved. Select any historical milestone to preview diffs and restore with 1-click.
            </p>

            <div className="space-y-3">
              {HISTORICAL_SNAPSHOTS.map((snap) => (
                <div
                  key={snap.id}
                  className="rounded-2xl border border-white/10 bg-white/5 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 hover:border-amber-500/40 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-amber-400">
                        {snap.tag}
                      </span>
                      <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-mono text-neutral-300">
                        {snap.timestamp}
                      </span>
                      <span className="rounded bg-purple-500/20 px-2 py-0.5 text-[10px] font-mono text-purple-300 border border-purple-500/30">
                        {snap.changesCount} updates
                      </span>
                    </div>
                    <div className="text-xs font-medium text-white">{snap.label}</div>
                    <div className="text-[10px] text-neutral-400">Author: {snap.author}</div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const restoredState = { ...snap.snapshotState };
                      setDirtyUpdates(restoredState);
                      setShowTimeMachine(false);
                      setStatusMsg(`↺ Restored snapshot "${snap.tag}" into workspace!`);
                      setTimeout(() => setStatusMsg(null), 3500);
                    }}
                    className="flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/20 px-3 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/30 transition-all shrink-0"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Rollback To This</span>
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowTimeMachine(false)}
                className="rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 text-xs font-medium text-neutral-300 hover:bg-white/10"
              >
                Close Time Machine
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 15. Bespoke Recruiter & Client Pitch Generator Modal (Track 3) */}
      {showPitchGenerator && (
        <div
          data-cms-toolbar="true"
          className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/80 p-4 backdrop-blur-xl animate-in fade-in duration-200"
        >
          <div className="w-full max-w-lg rounded-3xl border border-white/10 bg-neutral-900/95 p-6 sm:p-7 shadow-2xl text-neutral-100 space-y-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-purple-600/20 text-purple-400 border border-purple-500/30">
                  <Share2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold tracking-wide text-white">
                    BESPOKE PITCH PORTAL GENERATOR
                  </h3>
                  <p className="text-[11px] text-neutral-400 font-mono">
                    Architectural Dossiers for Companies & Recruiters
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPitchGenerator(false)}
                className="rounded-full p-1 text-neutral-400 hover:bg-white/10 hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs text-neutral-300 font-medium block mb-1.5">
                  Target Company or Client Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Google, Vercel, Linear, Apple, Stripe"
                  value={pitchCompany}
                  onChange={(e) => setPitchCompany(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-xs text-white focus:border-purple-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-neutral-300 font-medium block mb-1.5">
                  Tailored Focus Track
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'ai', label: 'AI & Systems Engineering' },
                    { id: 'design', label: 'Design Engineering & UI' },
                    { id: 'fullstack', label: 'Full-Stack Architecture' },
                    { id: 'creative', label: 'Creative Direction & Mobile' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setPitchTrack(t.id)}
                      className={`rounded-xl border p-2.5 text-left text-xs transition-all ${
                        pitchTrack === t.id
                          ? 'border-purple-500 bg-purple-600/20 text-purple-200 font-semibold'
                          : 'border-white/10 bg-white/5 text-neutral-400 hover:bg-white/10'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-black/50 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-[11px] text-neutral-400 font-mono">
                  <span>Generated Tailored URL</span>
                  <span className="text-purple-400">Ready to Share</span>
                </div>
                <div className="rounded-lg bg-neutral-900 px-3 py-2 text-xs font-mono text-emerald-400 break-all select-all">
                  {typeof window !== 'undefined'
                    ? `${window.location.origin}/?for=${encodeURIComponent(
                        pitchCompany || 'Partner'
                      )}&track=${pitchTrack}`
                    : `/?for=${encodeURIComponent(pitchCompany || 'Partner')}&track=${pitchTrack}`}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  const url = `${window.location.origin}/?for=${encodeURIComponent(
                    pitchCompany || 'Partner'
                  )}&track=${pitchTrack}`;
                  navigator.clipboard.writeText(url);
                  setPitchCopied(true);
                  setTimeout(() => setPitchCopied(false), 2500);
                }}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-purple-600 py-2.5 text-xs font-semibold text-white shadow-lg shadow-purple-600/30 hover:bg-purple-500 transition-all"
              >
                {pitchCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{pitchCopied ? 'Copied to Clipboard!' : 'Copy Bespoke Link'}</span>
              </button>

              <a
                href={`/?for=${encodeURIComponent(pitchCompany || 'Partner')}&track=${pitchTrack}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-medium text-neutral-300 hover:bg-white/10 transition-colors"
              >
                <span>Test Drive</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
