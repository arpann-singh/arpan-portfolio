'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import Link from 'next/link';
import {
  Terminal as TerminalIcon,
  X,
  Maximize2,
  Minimize2,
  Sparkles,
  ArrowRight,
  Send,
  CornerDownLeft,
} from 'lucide-react';
import { useStudioCli } from './studio-cli-context';
import {
  DEMO_PROJECTS,
  DEMO_ARTWORKS,
  DEMO_PHOTOS,
  DEMO_SKILLS,
  DEMO_EXPERIENCE,
  DEMO_EDUCATION,
} from '@/lib/demo-data';

type TerminalTheme = 'mono' | 'matrix' | 'amber' | 'cyan';

interface OutputLine {
  id: string;
  type: 'input' | 'output' | 'error' | 'success' | 'system' | 'banner';
  text: string;
  link?: string | undefined;
  linkText?: string | undefined;
}

interface ContactState {
  step: 'idle' | 'name' | 'email' | 'message' | 'confirm';
  name: string;
  email: string;
  message: string;
}

const COMMAND_CATALOG = [
  'help',
  'projects',
  'design',
  'photos',
  'skills',
  'bio',
  'contact',
  'ping',
  'sudo hire',
  'cv',
  'theme',
  'clear',
  'exit',
  'gui',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
];

const THEME_STYLES: Record<
  TerminalTheme,
  {
    bg: string;
    text: string;
    prompt: string;
    accent: string;
    border: string;
    pillBg: string;
    cursor: string;
  }
> = {
  mono: {
    bg: 'bg-zinc-950',
    text: 'text-zinc-100',
    prompt: 'text-zinc-400',
    accent: 'text-white font-bold',
    border: 'border-zinc-800',
    pillBg: 'bg-zinc-900',
    cursor: 'bg-zinc-100',
  },
  matrix: {
    bg: 'bg-black',
    text: 'text-emerald-400',
    prompt: 'text-emerald-600',
    accent: 'text-emerald-200 font-bold',
    border: 'border-emerald-900/60',
    pillBg: 'bg-emerald-950/60',
    cursor: 'bg-emerald-400',
  },
  amber: {
    bg: 'bg-stone-950',
    text: 'text-amber-400',
    prompt: 'text-amber-600',
    accent: 'text-amber-200 font-bold',
    border: 'border-amber-900/60',
    pillBg: 'bg-amber-950/60',
    cursor: 'bg-amber-400',
  },
  cyan: {
    bg: 'bg-slate-950',
    text: 'text-cyan-300',
    prompt: 'text-cyan-600',
    accent: 'text-cyan-100 font-bold',
    border: 'border-cyan-900/60',
    pillBg: 'bg-cyan-950/60',
    cursor: 'bg-cyan-300',
  },
};

export function StudioCliMode() {
  const { isOpen, closeCli } = useStudioCli();
  const [theme, setTheme] = useState<TerminalTheme>('mono');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [inputVal, setInputVal] = useState('');
  const [contactState, setContactState] = useState<ContactState>({
    step: 'idle',
    name: '',
    email: '',
    message: '',
  });

  const [lines, setLines] = useState<OutputLine[]>(() => [
    {
      id: 'banner-1',
      type: 'banner',
      text: [
        '┌─────────────────────────────────────────────────────────────────────────────┐',
        '│  ARPAN SINGH // CREATIVE SYSTEMS & FULL-STACK ENGINEERING CLI [v2.4.0]     │',
        '│  21.19° N // 81.38° E · BHILAI · NEXT.JS 16 · TURBOPACK · 18ms EDGE PING    │',
        '└─────────────────────────────────────────────────────────────────────────────┘',
      ].join('\n'),
    },
    {
      id: 'banner-2',
      type: 'system',
      text: [
        'Welcome to the Swiss Studio CLI Operating System.',
        'Type [help] or enter a number [1-6] for direct section index.',
        'Press [Tab] for autocompletion · [↑/↓] for history · [Esc] to return to GUI.',
        '',
        'QUICK INDEX:',
        '  [1] projects   Selected Systems & Full-Stack Works (9 entries)',
        '  [2] design     Graphic Systems, Typography & 3D Specimens (12 entries)',
        '  [3] photos     35mm Analog & Digital Photography (8 entries)',
        '  [4] skills     Engineering Competency & Systems Matrix',
        '  [5] bio        Philosophy, Academic Foundation & Colophon',
        '  [6] contact    Interactive In-Terminal Direct Dispatch Wizard',
        '',
      ].join('\n'),
    },
  ]);

  const terminalEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Auto-focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  // Auto-scroll on new output
  useEffect(() => {
    if (isOpen) {
      terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [lines, isOpen]);

  const addLine = useCallback((line: Omit<OutputLine, 'id'>) => {
    setLines((prev) => [
      ...prev,
      {
        ...line,
        id: `line-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      },
    ]);
  }, []);

  const handleCommand = useCallback(
    async (rawCmd: string) => {
      const trimmed = rawCmd.trim();
      if (!trimmed && contactState.step === 'idle') return;

      // Add to command history
      if (trimmed) {
        setHistory((prev) => [trimmed, ...prev.slice(0, 50)]);
        setHistoryIndex(-1);
      }

      // 1. Handle Contact Wizard in progress
      if (contactState.step !== 'idle') {
        addLine({ type: 'input', text: `> ${trimmed}` });

        if (trimmed.toLowerCase() === 'cancel' || trimmed.toLowerCase() === 'exit') {
          setContactState({ step: 'idle', name: '', email: '', message: '' });
          addLine({
            type: 'system',
            text: '[*] Contact dispatch wizard cancelled. Returned to standard shell.',
          });
          return;
        }

        if (contactState.step === 'name') {
          if (trimmed.length < 2) {
            addLine({ type: 'error', text: '[!] Name must be at least 2 characters. Try again:' });
            return;
          }
          setContactState((prev) => ({ ...prev, name: trimmed, step: 'email' }));
          addLine({ type: 'system', text: `[✓] Name set: "${trimmed}"` });
          addLine({ type: 'prompt' as unknown as OutputLine['type'], text: 'Step 2/3: Enter your email address (e.g. name@company.com):' });
          return;
        }

        if (contactState.step === 'email') {
          if (!trimmed.includes('@') || !trimmed.includes('.')) {
            addLine({ type: 'error', text: '[!] Invalid email format. Please enter a valid email:' });
            return;
          }
          setContactState((prev) => ({ ...prev, email: trimmed, step: 'message' }));
          addLine({ type: 'system', text: `[✓] Email set: "${trimmed}"` });
          addLine({ type: 'prompt' as unknown as OutputLine['type'], text: 'Step 3/3: Enter your project brief or message (min 10 chars):' });
          return;
        }

        if (contactState.step === 'message') {
          if (trimmed.length < 10) {
            addLine({ type: 'error', text: '[!] Message must be at least 10 characters. Try again:' });
            return;
          }
          setContactState((prev) => ({ ...prev, message: trimmed, step: 'confirm' }));
          addLine({ type: 'system', text: `[✓] Message brief recorded (${trimmed.length} chars).` });
          addLine({
            type: 'prompt' as unknown as OutputLine['type'],
            text: `Confirm dispatch to arpans7@outlook.in?\nName: ${contactState.name}\nEmail: ${contactState.email}\nSend now? (y/n):`,
          });
          return;
        }

        if (contactState.step === 'confirm') {
          if (trimmed.toLowerCase() === 'y' || trimmed.toLowerCase() === 'yes') {
            addLine({
              type: 'system',
              text: '[*] Relaying dispatch to edge gateway (asia-south1)...',
            });

            try {
              const res = await fetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  name: contactState.name,
                  email: contactState.email,
                  subject: 'Inquiry via Studio CLI Terminal',
                  message: contactState.message,
                  inquiryType: null,
                  website: '',
                  formStartedAt: Date.now() - 5000,
                }),
              });

              if (res.ok) {
                addLine({
                  type: 'success',
                  text: [
                    '┌─────────────────────────────────────────────────────────────┐',
                    '│ [✓] DISPATCH TRANSMITTED SUCCESSFULLY!                       │',
                    '│ Direct message routed to Arpan Singh (arpans7@outlook.in).   │',
                    '│ Expected response turnaround: < 24 hours.                   │',
                    '└─────────────────────────────────────────────────────────────┘',
                  ].join('\n'),
                });
              } else {
                addLine({
                  type: 'error',
                  text: '[!] Gateway reported an error. Please email directly at arpans7@outlook.in.',
                });
              }
            } catch {
              addLine({
                type: 'error',
                text: '[!] Network unreachable. Please reach out to arpans7@outlook.in.',
              });
            }

            setContactState({ step: 'idle', name: '', email: '', message: '' });
          } else {
            addLine({ type: 'system', text: '[*] Dispatch aborted by user.' });
            setContactState({ step: 'idle', name: '', email: '', message: '' });
          }
          return;
        }
      }

      // 2. Normal Shell Command Processing
      addLine({ type: 'input', text: `arpan@studio:~$ ${trimmed}` });

      const parts = trimmed.split(' ');
      const cmd = parts[0]?.toLowerCase() ?? '';
      const arg = parts.slice(1).join(' ').trim();

      switch (cmd) {
        case 'clear':
        case 'cls':
          setLines([]);
          break;

        case 'exit':
        case 'q':
        case ':q':
        case 'gui':
          addLine({ type: 'system', text: 'Returning to Graphical Studio Viewport...' });
          setTimeout(() => {
            closeCli();
          }, 300);
          break;

        case 'help':
        case '?':
          addLine({
            type: 'system',
            text: [
              'AVAILABLE COMMANDS:',
              '  1, projects        List selected software & architecture projects',
              '  view <slug>        Inspect deep architectural details of a project',
              '  2, design          Browse graphic design systems & brand identities',
              '  3, photos          View analog 35mm & digital photography portfolio',
              '  4, skills          Inspect technology matrix & competencies',
              '  5, bio             View background, education, and studio manifesto',
              '  6, contact         Launch interactive terminal message dispatch',
              '  ping [host]        Simulate network edge ping & telemetry to Bhilai',
              '  sudo hire          Fast-track recruiter direct scheduling',
              '  cv                 View summary & curriculum vitae links',
              '  theme <name>       Set CRT theme (mono, matrix, amber, cyan)',
              '  clear              Clear the terminal buffer',
              '  exit, q, gui       Close terminal and return to standard GUI',
            ].join('\n'),
          });
          break;

        case '1':
        case 'projects':
        case 'ls': {
          if (cmd === 'ls' && arg && arg !== 'projects') {
            addLine({
              type: 'system',
              text: `Directories: projects/  design/  photos/  skills/  bio.md  contact.sh`,
            });
            break;
          }

          const projectList = DEMO_PROJECTS.map((p, idx) => {
            const num = String(idx + 1).padStart(2, '0');
            const tags = p.tags.slice(0, 3).join(', ');
            const categoryName = p.categoryId?.replace('cat-', '').toUpperCase() || 'SYS';
            return `  [${num}] ${p.title.padEnd(28)} | ${categoryName.padEnd(16)} | ${tags} (Type 'view ${p.slug}')`;
          }).join('\n');

          addLine({
            type: 'system',
            text: [
              'SELECTED WORKS & ARCHITECTURE (9 ENTRIES):',
              '───────────────────────────────────────────────────────────────────────────────',
              projectList,
              '───────────────────────────────────────────────────────────────────────────────',
              'Tip: Type "view <slug>" (e.g. "view edge-cv-inference") for architectural specs.',
            ].join('\n'),
          });
          break;
        }

        case 'view':
        case 'cat': {
          const targetSlug = (arg.replace('projects/', '') || '').trim();
          const found = DEMO_PROJECTS.find(
            (p) => p.slug === targetSlug || p.title.toLowerCase().includes(targetSlug.toLowerCase()),
          );

          if (!found) {
            addLine({
              type: 'error',
              text: `[!] Project "${arg}" not found. Type "projects" to view available slugs.`,
            });
            break;
          }

          const sectionSummary =
            found.subtitle ? `${found.subtitle}\n\n${found.summary}` : found.summary;

          addLine({
            type: 'system',
            text: [
              `┌── PROJECT // ${found.title.toUpperCase()} ─────────────────────────────┐`,
              `│ Category:   ${found.categoryId || 'Systems Architecture'}`,
              `│ Client:     ${found.client || 'Open Source / Independent'}`,
              `│ Stack:      ${found.tools.length > 0 ? found.tools.join(' · ') : found.tags.join(' · ')}`,
              `│ Summary:    ${found.summary}`,
              `└───────────────────────────────────────────────────────────────────────┘`,
              '',
              `ARCHITECTURAL SPECIFICATION:`,
              sectionSummary,
              '',
              `Direct GUI Link: /work/${found.slug}`,
            ].join('\n'),
            link: `/work/${found.slug}`,
            linkText: `[ Open /work/${found.slug} in GUI ↗ ]`,
          });
          break;
        }

        case '2':
        case 'design': {
          const designList = DEMO_ARTWORKS.map((a, idx) => {
            const num = String(idx + 1).padStart(2, '0');
            const kind = a.kind.toUpperCase();
            return `  [${num}] ${a.title.padEnd(28)} | ${kind.padEnd(18)} | ${a.year ?? 2026}`;
          }).join('\n');

          addLine({
            type: 'system',
            text: [
              'GRAPHIC SYSTEMS, TYPOGRAPHY & 3D (12 ENTRIES):',
              '───────────────────────────────────────────────────────────────────────────────',
              designList,
              '───────────────────────────────────────────────────────────────────────────────',
              'Direct GUI Link: /graphic-design',
            ].join('\n'),
            link: '/graphic-design',
            linkText: '[ Browse Graphic Design Gallery in GUI ↗ ]',
          });
          break;
        }

        case '3':
        case 'photos': {
          const photoList = DEMO_PHOTOS.map((p, idx) => {
            const num = String(idx + 1).padStart(2, '0');
            const camera = p.exif.camera || 'Sony α7 IV';
            const location = p.location || 'India';
            const title = p.title || 'Studio Specimen';
            return `  [${num}] ${title.padEnd(26)} | ${location.padEnd(16)} | ${camera}`;
          }).join('\n');

          addLine({
            type: 'system',
            text: [
              '35MM ANALOG & DIGITAL PHOTOGRAPHY (8 ENTRIES):',
              '───────────────────────────────────────────────────────────────────────────────',
              photoList,
              '───────────────────────────────────────────────────────────────────────────────',
              'Direct GUI Link: /photography',
            ].join('\n'),
            link: '/photography',
            linkText: '[ View Full-Screen Photo Gallery in GUI ↗ ]',
          });
          break;
        }

        case '4':
        case 'skills':
        case 'matrix': {
          addLine({
            type: 'system',
            text: [
              'CORE COMPETENCIES & TECHNOLOGY MATRIX:',
              '───────────────────────────────────────────────────────────────────────────────',
              'FRONTEND & SWISS UI SYSTEMS:',
              '  TypeScript / JavaScript       [████████████████████] 98%  Production Lead',
              '  Next.js 16 / React 19         [███████████████████ ] 95%  App Router / SSR',
              '  Tailwind CSS v4 / Tokens      [████████████████████] 98%  Design Systems',
              '',
              'MOBILE & CROSS-PLATFORM:',
              '  Flutter / Dart                [█████████████████   ] 88%  Mobile Arch',
              '  React Native / Expo           [████████████████    ] 82%  Admin Tooling',
              '',
              'BACKEND, CLOUD & MACHINE LEARNING:',
              '  Python / PyTorch / OpenCV     [██████████████████  ] 92%  Edge Inference',
              '  Node.js / Cloud Functions     [███████████████████ ] 94%  Microservices',
              '  Firebase / Firestore / GCP    [██████████████████  ] 90%  Cloud Architecture',
              '  Docker / CI/CD Pipelines      [████████████████    ] 84%  DevOps Automation',
              '───────────────────────────────────────────────────────────────────────────────',
            ].join('\n'),
          });
          break;
        }

        case '5':
        case 'bio':
        case 'whoami': {
          const edu = DEMO_EDUCATION[0];
          const exp = DEMO_EXPERIENCE[0];

          addLine({
            type: 'system',
            text: [
              'STUDIO PROFILE // ARPAN SINGH',
              '───────────────────────────────────────────────────────────────────────────────',
              'ROLE:         Systems Engineer & Digital Product Architect',
              'BASE:         Bhilai, Chhattisgarh [21.19° N // 81.38° E]',
              'DISCIPLINE:   Computer Vision, Low-Latency Web Platforms & Swiss Interfaces',
              'AVAILABILITY: Open to Internships, Co-ops & Engineering Collaborations (2026)',
              '',
              'ACADEMIC FOUNDATION:',
              `  ${edu?.qualification || 'B.Tech'} in ${edu?.field || 'Information Technology'}`,
              `  ${edu?.institution || 'CSVTU'} (${edu?.startDate || '2022'} - ${edu?.endDate || '2026'})`,
              '',
              'PHILOSOPHY:',
              '  "Eliminate visual friction. Engineer deterministic, low-latency systems',
              '   grounded in mathematical grid order and uncompromised craftsmanship."',
              '───────────────────────────────────────────────────────────────────────────────',
            ].join('\n'),
          });
          break;
        }

        case 'sudo studio':
        case 'vault': {
          closeCli();
          window.dispatchEvent(new CustomEvent('studio:open-stealth-admin'));
          break;
        }

        case '6':
        case 'contact': {
          setContactState({
            step: 'name',
            name: '',
            email: '',
            message: '',
          });
          addLine({
            type: 'system',
            text: [
              '┌── DIRECT DISPATCH WIZARD ───────────────────────────────────┐',
              '│ Type "cancel" at any time to return to standard shell.      │',
              '└─────────────────────────────────────────────────────────────┘',
              'Step 1/3: Enter your name (or organization):',
            ].join('\n'),
          });
          break;
        }

        case 'ping': {
          addLine({
            type: 'system',
            text: [
              'PING edge.arpansingh.dev [21.19° N // 81.38° E] (Bhilai Edge): 56 data bytes',
              '64 bytes from bhilai-in-edge: icmp_seq=0 ttl=58 time=17.8 ms',
              '64 bytes from bhilai-in-edge: icmp_seq=1 ttl=58 time=18.4 ms',
              '64 bytes from bhilai-in-edge: icmp_seq=2 ttl=58 time=17.2 ms',
              '--- edge.arpansingh.dev ping statistics ---',
              '3 packets transmitted, 3 received, 0.0% packet loss',
              'round-trip min/avg/max = 17.2 / 17.8 / 18.4 ms',
            ].join('\n'),
          });
          break;
        }

        case 'sudo':
          if (arg.toLowerCase() === 'hire') {
            addLine({
              type: 'success',
              text: [
                '┌── [AUTHENTICATED: ROOT RECRUITER CLEARANCE] ──────────────────────────┐',
                '│ Candidate:     Arpan Singh                                            │',
                '│ Specialization: Systems Engineering, Computer Vision, Full-Stack       │',
                '│ Availability:  Immediate for Internships, Co-ops & 2026 Full-Time     │',
                '│ Email:         arpans7@outlook.in                                     │',
                '│ Direct Link:   Type "contact" or open /cv                             │',
                '└───────────────────────────────────────────────────────────────────────┘',
              ].join('\n'),
              link: '/cv',
              linkText: '[ Open Formal Resume / CV ↗ ]',
            });
          } else {
            addLine({
              type: 'error',
              text: 'Permission denied: sudo password required for privileged command.',
            });
          }
          break;

        case 'cv':
        case 'resume':
          addLine({
            type: 'system',
            text: [
              'CURRICULUM VITAE SUMMARY:',
              '  - Candidate: Arpan Singh',
              '  - Disciplines: Systems Software, Computer Vision, Full-Stack Web',
              '  - Experience: Independent Engineering & Contract Architecture',
              '  - Direct Link: /cv',
            ].join('\n'),
            link: '/cv',
            linkText: '[ View Complete Interactive CV Document ↗ ]',
          });
          break;

        case 'theme': {
          const chosen = arg.toLowerCase() as TerminalTheme;
          if (['mono', 'matrix', 'amber', 'cyan'].includes(chosen)) {
            setTheme(chosen);
            addLine({
              type: 'system',
              text: `[*] Terminal phosphor theme updated to: ${chosen.toUpperCase()}`,
            });
          } else {
            addLine({
              type: 'error',
              text: 'Usage: theme <mono | matrix | amber | cyan>',
            });
          }
          break;
        }

        default:
          addLine({
            type: 'error',
            text: `bash: command not found: ${trimmed}. Type "help" or [1-6] for quick index.`,
          });
      }
    },
    [contactState, addLine, closeCli],
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!inputVal.trim() && contactState.step === 'idle') return;
    const cmd = inputVal;
    setInputVal('');
    handleCommand(cmd);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    // Autocompletion with Tab
    if (e.key === 'Tab') {
      e.preventDefault();
      if (!inputVal.trim()) return;

      const matching = COMMAND_CATALOG.filter((c) =>
        c.startsWith(inputVal.trim().toLowerCase()),
      );
      if (matching.length === 1 && matching[0]) {
        setInputVal(matching[0]);
      } else if (matching.length > 1) {
        addLine({
          type: 'system',
          text: `Suggestions: ${matching.join('   ')}`,
        });
      }
      return;
    }

    // Command History Navigation
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const nextIndex = Math.min(historyIndex + 1, history.length - 1);
      setHistoryIndex(nextIndex);
      const val = history[nextIndex];
      if (val) setInputVal(val);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex <= 0) {
        setHistoryIndex(-1);
        setInputVal('');
        return;
      }
      const nextIndex = historyIndex - 1;
      setHistoryIndex(nextIndex);
      const val = history[nextIndex];
      if (val) setInputVal(val);
      return;
    }
  };

  if (!isOpen) return null;

  const currentTheme = THEME_STYLES[theme];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Studio CLI Terminal"
      className={`fixed inset-0 z-60 flex flex-col font-mono select-text transition-all duration-300 ${
        currentTheme.bg
      } ${currentTheme.text} ${isFullscreen ? 'p-0' : 'p-2 sm:p-4 md:p-6 pb-6'}`}
    >
      {/* Terminal Window Box */}
      <div
        className={`flex-1 flex flex-col overflow-hidden border ${
          currentTheme.border
        } ${isFullscreen ? 'rounded-none' : 'rounded-lg'} shadow-2xl bg-black/40 backdrop-blur-md`}
      >
        {/* Top Window Bar & Swiss Telemetry */}
        <div
          className={`flex items-center justify-between border-b ${
            currentTheme.border
          } ${currentTheme.pillBg} px-3 sm:px-4 py-2.5 text-xs select-none`}
        >
          {/* Left: Status & Identity */}
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className={currentTheme.accent}>STUDIO CLI OS // v2.4</span>
            </span>
            <span className="hidden md:inline text-zinc-500">|</span>
            <span className="hidden md:inline text-zinc-400 text-[11px]">
              BHILAI [21.19° N // 81.38° E] · 18ms EDGE
            </span>
          </div>

          {/* Center: Theme Selector */}
          <div className="hidden sm:flex items-center gap-1 rounded-full border border-zinc-800 bg-zinc-950/80 px-2 py-0.5 text-[10px]">
            <span className="text-zinc-500 mr-1">THEME:</span>
            {(['mono', 'matrix', 'amber', 'cyan'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTheme(t)}
                className={`px-2 py-0.5 rounded uppercase font-semibold transition-colors cursor-pointer ${
                  theme === t
                    ? `${currentTheme.cursor} text-black`
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Right: Controls & Exit Pill */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsFullscreen((prev) => !prev)}
              aria-label={isFullscreen ? 'Restore window' : 'Maximize window'}
              className="p-1 rounded text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60 transition-colors cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={closeCli}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-zinc-700 bg-zinc-900/90 hover:bg-zinc-800 text-zinc-200 text-[11px] font-medium transition-colors cursor-pointer"
              title="Close terminal (Esc)"
            >
              <span>EXIT</span>
              <kbd className="text-[9px] px-1 py-0.2 rounded bg-zinc-800 border border-zinc-700 text-zinc-400">
                ESC
              </kbd>
              <X className="h-3.5 w-3.5 ml-0.5" />
            </button>
          </div>
        </div>

        {/* Scrollable Terminal Screen Buffer */}
        <div
          tabIndex={0}
          aria-label="Terminal output stream"
          className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3 font-mono text-xs sm:text-sm leading-relaxed"
          onClick={() => inputRef.current?.focus()}
        >
          {lines.map((l) => (
            <div key={l.id} className="whitespace-pre-wrap break-words">
              {l.type === 'input' && (
                <span className="font-semibold text-zinc-200">{l.text}</span>
              )}
              {l.type === 'banner' && (
                <pre className={`font-bold ${currentTheme.accent} overflow-x-auto`}>
                  {l.text}
                </pre>
              )}
              {l.type === 'system' && (
                <span className={currentTheme.text}>{l.text}</span>
              )}
              {l.type === 'success' && (
                <span className="text-emerald-400 font-medium">{l.text}</span>
              )}
              {l.type === 'error' && (
                <span className="text-rose-400 font-medium">{l.text}</span>
              )}
              {l.link && l.linkText && (
                <div className="pt-1.5">
                  <Link
                    href={l.link}
                    onClick={closeCli}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded border border-accent/40 bg-accent/10 text-accent hover:bg-accent hover:text-white transition-colors cursor-pointer text-xs"
                  >
                    <span>{l.linkText}</span>
                  </Link>
                </div>
              )}
            </div>
          ))}
          <div ref={terminalEndRef} />
        </div>

        {/* Terminal Interactive Input Line */}
        <form
          onSubmit={handleSubmit}
          className={`flex items-center gap-2 border-t ${currentTheme.border} ${currentTheme.pillBg} p-3 sm:p-4 pl-12 sm:pl-14`}
        >
          <span className={`shrink-0 font-bold ${currentTheme.prompt}`}>
            {contactState.step !== 'idle'
              ? `dispatch[${contactState.step}] >`
              : 'arpan@studio:~$'}
          </span>
          <input
            ref={inputRef}
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onKeyDown={handleKeyDown}
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            spellCheck="false"
            aria-label="Terminal command prompt"
            className="flex-1 bg-transparent border-none outline-none font-mono text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-600 focus:ring-0"
            placeholder={
              contactState.step !== 'idle'
                ? 'Type response and press Enter...'
                : 'Type [help] or [1-6] for fast navigation... (Tab to autocomplete)'
            }
          />
          <button
            type="submit"
            aria-label="Send command"
            className="p-1 rounded text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
          >
            <CornerDownLeft className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
