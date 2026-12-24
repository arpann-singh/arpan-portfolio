'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import '@/styles/arhym.css';

const ANDROID_APK_URL =
  'https://drive.google.com/file/d/1Gb95z5AOB7QqdwHlLiqiaZir34NkfrNV/view?usp=sharing';
const WINDOWS_EXE_URL =
  'https://drive.google.com/file/d/1RdR0o4uZvFK8C1k1el9AZkGrRKEBKwfj/view?usp=drive_link';

const SAAVN_PRIMARY = 'https://saavn.sumit.co/api/search/songs';
const SAAVN_BACKUP = 'https://jiosaavn-api-privatecvc2.vercel.app/search/songs';

interface WebAppTrack {
  id: string;
  title: string;
  artist: string;
  source: string;
  art: string;
  artworkUrl: string;
  dur: number;
  streamUrl: string;
  chords?: number[][];
  lyrics?: string[];
}

const STUDIO_TRACKS: WebAppTrack[] = [
  {
    id: 'studio-1',
    title: 'Midnight Echoes (Studio)',
    artist: 'Arhym Studio',
    source: 'Studio',
    art: 'art-1',
    artworkUrl: '',
    dur: 204,
    streamUrl: '',
    chords: [
      [220, 261.63, 329.63],
      [196, 246.94, 293.66],
      [174.61, 220, 261.63],
      [164.81, 196, 246.94],
    ],
    lyrics: [
      'Midnight echoes across the room',
      'Velvet silence, silver moon',
      'Every note in crystal bloom',
      'Your sound, your rhythm',
    ],
  },
  {
    id: 'studio-2',
    title: 'Velvet Horizon (Studio)',
    artist: 'Arhym Collective',
    source: 'Studio',
    art: 'art-2',
    artworkUrl: '',
    dur: 224,
    streamUrl: '',
    chords: [
      [261.63, 329.63, 392],
      [220, 261.63, 329.63],
      [174.61, 220, 261.63],
      [196, 246.94, 293.66],
    ],
    lyrics: [
      'Slowing down the city lights',
      'Drifting through the quiet night',
      'Every beat aligned just right',
      'Your sound, your rhythm',
    ],
  },
];

const EQ_PRESETS: Record<'flat' | 'bass' | 'vocal' | 'night', number[]> = {
  flat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  bass: [5.5, 5, 4.2, 3, 1.5, 0.5, 0, 0, 0, 0.4, 0.8, 1, 1, 0.8, 0.5],
  vocal: [-1.5, -1, -0.5, 0, 0.5, 1, 2, 3, 3.5, 3, 2, 1.2, 0.5, 0, -0.5],
  night: [2.5, 2, 1.5, 0.8, 0.2, 0, 0, -0.4, -0.8, -1.2, -1.5, -1.8, -2, -2, -2.2],
};

const WIDGETS = {
  pill: { cls: 'w-pill', title: 'Midnight Echoes', sub: 'Arhym Pill · Tap to open Arhym' },
  frost: { cls: 'frost', title: 'Velvet Horizon', sub: 'Frost · Cover-tinted glass' },
  cassette: { cls: 'cassette', title: 'Neon Pulse', sub: 'Cassette · Tape label & Up Next' },
  marquee: { cls: 'marquee', title: 'Solaris Drift', sub: 'Marquee · LED strip & vinyl' },
} as const;

const LYRIC_LINES = [
  '♪ Feeling the rhythm in every beat…',
  '♪ Midnight echoes across the room…',
  '♪ Your sound, your rhythm, crystal clear…',
];

function ArhymMark({ width = 64, height = 64 }: { width?: number; height?: number }) {
  return (
    <svg viewBox="24 32 60 44" width={width} height={height} fill="currentColor" aria-hidden="true">
      <path d="M51.02,34.94C50.55,35.1 49.68,35.72 49.13,36.39C48.5,37.4 45.87,42.89 44.3,45.82C42.97,47.93 41.44,49.79 39.86,51.02C38.69,51.4 37.7,50.83 37.24,49.51C37.22,47.87 37.36,45.91 37.06,44.78C36.5,44.36 35.7,44.41 34.69,45.25C33.39,47.74 31.68,50.45 30.1,52.06C28.49,53.15 27.72,54.05 27.91,54.8C28.57,55.36 29.68,56.84 30.08,58.78C30.05,60.7 29.94,62.32 30.49,63.51C31.25,63.68 32.01,63.34 33.17,61.8C34.34,59.53 35.7,57.52 37.11,56.54C38.25,56.58 39.23,57.45 39.9,59.06C40.25,61.9 40.07,66.36 39.66,69.94C39.66,71.83 40.33,72.64 41.56,72.84C42.57,72.48 43.58,71.45 44.5,69.94C46.31,66.01 48.17,62.47 49.65,60.1C50.79,58.68 51.85,57.73 53.01,57.3C54.14,57.7 54.95,59.42 55.17,63.32C54.92,67.27 54.58,70.6 54.77,72.11C55.35,72.87 56.25,73.09 57.26,72.82C58.3,71.96 59.19,70.79 60.31,68.52C62.27,64.36 63.79,61.61 65.86,58.68C67.39,57.16 68.61,56.44 69.56,56.37C70.4,56.89 70.85,58.4 70.6,61.71C70.72,62.78 71.17,63.34 72.21,63.45C73.25,62.58 74.86,59.68 76.06,57.74C77.21,56.29 78.55,55.03 80.12,53.67C80.31,53.07 79.95,52.16 78.93,51.26C78.32,50.35 77.91,49.03 77.9,48.37C77.93,45.63 77.79,44.7 77.03,44C76.18,44.08 75.46,44.67 74.92,45.53C73.56,48.31 72.59,49.89 71.26,50.86C70.06,50.8 69.17,49.96 68.5,48.37C68.08,46.34 67.98,42.79 68.29,37.68C68.14,36.07 67.46,35.18 66.72,34.96C65.73,35.07 64.64,35.79 63.58,37.3C61.79,41.18 59.76,45.25 57.48,48.75C56.35,49.83 55.28,50.27 54.33,50.11C53.64,49.3 53.15,47.8 52.87,42.79C53.18,38.55 53.2,36.14 52.44,35.14C51.78,34.9 51.23,34.91 51.02,34.94Z" />
    </svg>
  );
}

function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function decodeEntities(str: string): string {
  if (typeof document === 'undefined') return str;
  const txt = document.createElement('textarea');
  txt.innerHTML = str;
  return txt.value;
}

export interface ArhymViewProps {
  androidUrl?: string | undefined;
  windowsUrl?: string | undefined;
}

export function ArhymView({ androidUrl, windowsUrl }: ArhymViewProps = {}) {
  const resolvedAndroidUrl = androidUrl?.trim() || ANDROID_APK_URL;
  const resolvedWindowsUrl = windowsUrl?.trim() || WINDOWS_EXE_URL;
  const progressRef = useRef<HTMLDivElement | null>(null);
  const introRef = useRef<HTMLDivElement | null>(null);
  const ambientCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const eqCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [eqPreset, setEqPreset] = useState<'flat' | 'bass' | 'vocal' | 'night'>('flat');
  const eqTargetRef = useRef<number[]>([...EQ_PRESETS.flat]);

  const [widgetTab, setWidgetTab] = useState<keyof typeof WIDGETS>('pill');
  const [lyricIdx, setLyricIdx] = useState(0);

  // Web App Player State
  const [tracks, setTracks] = useState<WebAppTrack[]>(STUDIO_TRACKS);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(204);
  const [volume, setVolume] = useState(0.5);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeView, setActiveView] = useState<'home' | 'liked' | 'lyrics'>('home');
  const [activeSource, setActiveSource] = useState<'all' | 'chill' | 'electronic' | 'studio'>('all');
  const [activeMood, setActiveMood] = useState('all');
  const [statusBadge, setStatusBadge] = useState('READY · 24-BIT');
  const [likedMap, setLikedMap] = useState<Record<string, WebAppTrack>>({});
  const [greeting, setGreeting] = useState('Good morning, Arpan');

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const synthTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const activeModeRef = useRef<'audio' | 'synth' | 'idle'>('idle');
  const isSeekingRef = useRef(false);

  useEffect(() => {
    const hr = new Date().getHours();
    setGreeting(
      hr < 12 ? 'Good morning, Arpan' : hr < 17 ? 'Good afternoon, Arpan' : 'Good evening, Arpan',
    );
    try {
      const saved = JSON.parse(localStorage.getItem('arhym_liked_v1') || '{}');
      if (saved && typeof saved === 'object') setLikedMap(saved);
    } catch {
      // ignore storage errors
    }
  }, []);

  // Scroll Progress + Intro Stage Fade
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (progressRef.current) {
        progressRef.current.style.width = `${(y / max) * 100}%`;
      }
      if (introRef.current) {
        const p = Math.min(1, y / (window.innerHeight * 0.75));
        introRef.current.style.opacity = String(1 - p);
        introRef.current.style.transform = `translateY(${p * -40}px) scale(${1 - p * 0.12})`;
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Ambient Soundwave & Acoustic Dust Canvas
  useEffect(() => {
    const canvas = ambientCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let w = 0;
    let h = 0;
    let t = 0;
    let my = 0.5;
    const isMobile = window.matchMedia('(max-width: 768px)').matches;
    const particleCount = isMobile ? 22 : 52;
    const colors = [
      'rgba(56, 30, 36, 0.22)',
      'rgba(194, 123, 118, 0.34)',
      'rgba(47, 168, 79, 0.24)',
    ];
    const particles = Array.from({ length: particleCount }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.0 + Math.random() * 1.9,
      vy: 0.00024 + Math.random() * 0.0005,
      c: colors[i % colors.length] ?? 'rgba(255,255,255,0.4)',
    }));

    const resize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    const onPointerMove = (e: PointerEvent) => {
      my = e.clientY / Math.max(1, h);
    };
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove);

    const drawWave = (amp: number, freq: number, speed: number, color: string, yBase: number) => {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 14) {
        const y =
          yBase +
          Math.sin(x * freq + t * speed) * amp * (0.7 + my * 0.6) +
          Math.cos(x * freq * 0.5 - t * speed * 0.7) * (amp * 0.45);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();
    };

    const loop = () => {
      if (!document.hidden) {
        const isDark = document.documentElement.dataset.theme === 'dark';
        t += 0.024;
        ctx.clearRect(0, 0, w, h);
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i]!;
          p.y -= p.vy;
          if (p.y < -0.02) p.y = 1.02;
          ctx.beginPath();
          ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
          ctx.fillStyle = isDark
            ? i % 3 === 0
              ? 'rgba(255, 255, 255, 0.42)'
              : i % 3 === 1
                ? 'rgba(214, 195, 165, 0.45)'
                : 'rgba(52, 184, 100, 0.32)'
            : p.c;
          ctx.fill();
        }
        drawWave(
          28,
          0.0032,
          1.05,
          isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(56, 30, 36, 0.10)',
          h * 0.72,
        );
        drawWave(
          22,
          0.0046,
          -0.85,
          isDark ? 'rgba(214, 195, 165, 0.18)' : 'rgba(194, 123, 118, 0.18)',
          h * 0.77,
        );
        drawWave(
          16,
          0.0062,
          1.25,
          isDark ? 'rgba(52, 184, 100, 0.12)' : 'rgba(47, 168, 79, 0.12)',
          h * 0.82,
        );
      }
      rafId = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  // 15-Band EQ Canvas
  useEffect(() => {
    eqTargetRef.current = [...EQ_PRESETS[eqPreset]];
  }, [eqPreset]);

  useEffect(() => {
    const eqCanvas = eqCanvasRef.current;
    if (!eqCanvas) return;
    const ctx = eqCanvas.getContext('2d');
    if (!ctx) return;

    const current = [...EQ_PRESETS.flat];
    let phase = 0;
    let rafId = 0;

    const renderEq = () => {
      const isDark = document.documentElement.dataset.theme === 'dark';
      phase += 0.04;
      const w = eqCanvas.width;
      const h = eqCanvas.height;
      const mid = h * 0.54;
      ctx.clearRect(0, 0, w, h);

      ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(56, 30, 36, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, mid);
      ctx.lineTo(w, mid);
      ctx.stroke();

      const target = eqTargetRef.current;
      const pts = current.map((v, i) => {
        const tgt = target[i] ?? 0;
        const nextVal = v + (tgt - v) * 0.12;
        current[i] = nextVal;
        const x = (i / 14) * (w - 64) + 32;
        const ripple = Math.sin(phase + i * 0.55) * 2.8;
        const y = mid - nextVal * 12 + ripple;
        return { x, y };
      });

      const lineGrad = ctx.createLinearGradient(0, 0, w, 0);
      if (isDark) {
        lineGrad.addColorStop(0, 'rgb(161, 161, 170)');
        lineGrad.addColorStop(0.45, 'rgb(255, 255, 255)');
        lineGrad.addColorStop(0.75, 'rgb(214, 195, 165)');
        lineGrad.addColorStop(1, 'rgb(228, 228, 231)');
      } else {
        lineGrad.addColorStop(0, 'rgb(110, 86, 92)');
        lineGrad.addColorStop(0.45, 'rgb(56, 30, 36)');
        lineGrad.addColorStop(0.75, 'rgb(194, 123, 118)');
        lineGrad.addColorStop(1, 'rgb(47, 168, 79)');
      }

      const fillGrad = ctx.createLinearGradient(0, 20, 0, h);
      fillGrad.addColorStop(
        0,
        isDark ? 'rgba(214, 195, 165, 0.22)' : 'rgba(194, 123, 118, 0.22)',
      );
      fillGrad.addColorStop(1, isDark ? 'rgba(214, 195, 165, 0.0)' : 'rgba(194, 123, 118, 0.0)');

      const firstPt = pts[0] ?? { x: 32, y: mid };
      const lastPt = pts[pts.length - 1] ?? { x: w - 32, y: mid };

      ctx.beginPath();
      ctx.moveTo(firstPt.x, h);
      pts.forEach((p, idx) => {
        if (idx === 0) ctx.lineTo(p.x, p.y);
        else {
          const prev = pts[idx - 1] ?? firstPt;
          ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + p.x) / 2, (prev.y + p.y) / 2);
        }
      });
      ctx.lineTo(lastPt.x, lastPt.y);
      ctx.lineTo(lastPt.x, h);
      ctx.closePath();
      ctx.fillStyle = fillGrad;
      ctx.fill();

      ctx.beginPath();
      pts.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else {
          const prev = pts[idx - 1] ?? firstPt;
          ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + p.x) / 2, (prev.y + p.y) / 2);
        }
      });
      ctx.lineTo(lastPt.x, lastPt.y);
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = 3.2;
      ctx.stroke();

      pts.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? 'rgb(255, 255, 255)' : 'rgb(56, 30, 36)';
        ctx.fill();
      });

      rafId = requestAnimationFrame(renderEq);
    };
    renderEq();

    return () => cancelAnimationFrame(rafId);
  }, []);

  // Rotating Taskbar Lyric Demo
  useEffect(() => {
    const id = setInterval(() => {
      setLyricIdx((prev) => (prev + 1) % LYRIC_LINES.length);
    }, 2800);
    return () => clearInterval(id);
  }, []);

  // Audio Element + Search Initialization
  const stopSynth = () => {
    if (synthTimerRef.current) {
      clearInterval(synthTimerRef.current);
      synthTimerRef.current = null;
    }
  };

  const stopAllAudio = () => {
    audioRef.current?.pause();
    stopSynth();
  };

  const startSynth = (track: WebAppTrack) => {
    stopSynth();
    activeModeRef.current = 'synth';
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new Ctx();
      masterGainRef.current = audioCtxRef.current.createGain();
      masterGainRef.current.gain.value = volume * 0.32;
      masterGainRef.current.connect(audioCtxRef.current.destination);
    }
    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume();
    }

    const chords = track.chords ?? STUDIO_TRACKS[0]?.chords ?? [[220, 261.63, 329.63]];
    let stepCount = 0;

    const playNote = (freq: number, durSec: number, gainVal: number, type: OscillatorType) => {
      const ctx = audioCtxRef.current;
      const master = masterGainRef.current;
      if (!ctx || !master) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(gainVal, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + durSec);
      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + durSec + 0.05);
    };

    const tick = () => {
      const chord = chords[Math.floor(stepCount / 4) % chords.length] ?? [220, 261.63, 329.63];
      const note = chord[stepCount % chord.length] ?? 220;
      if (stepCount % 4 === 0) {
        playNote((chord[0] ?? 220) / 2, 1.5, 0.25, 'triangle');
        chord.forEach((f) => playNote(f, 1.4, 0.08, 'sine'));
      }
      playNote(note * 2, 0.45, 0.09, 'sine');
      stepCount++;
    };
    tick();
    synthTimerRef.current = setInterval(tick, 450);
  };

  const currentTrack = tracks[currentIdx] ?? tracks[0] ?? STUDIO_TRACKS[0]!;

  const playTrackAt = (idx: number, sourceTracks: WebAppTrack[] = tracks) => {
    if (!sourceTracks.length) return;
    const safeIdx = (idx + sourceTracks.length) % sourceTracks.length;
    const t = sourceTracks[safeIdx] ?? STUDIO_TRACKS[0]!;
    setCurrentIdx(safeIdx);
    setElapsed(0);
    setDuration(t.dur || 200);
    setIsPlaying(true);
    stopAllAudio();

    if (t.streamUrl && audioRef.current) {
      activeModeRef.current = 'audio';
      setStatusBadge('BUFFERING…');
      audioRef.current.src = t.streamUrl;
      audioRef.current.currentTime = 0;
      audioRef.current
        .play()
        .then(() => setStatusBadge('PLAYING · 320KBPS'))
        .catch(() => {
          setStatusBadge('TAP PLAY TO RESUME');
          setIsPlaying(false);
        });
    } else {
      startSynth(t);
      setStatusBadge('PLAYING · STUDIO');
    }
  };

  const searchSongs = async (query: string, label: string) => {
    setStatusBadge(`SEARCHING ${label}…`);
    const urls = [
      `${SAAVN_PRIMARY}?query=${encodeURIComponent(query)}&limit=16`,
      `${SAAVN_BACKUP}?query=${encodeURIComponent(query)}&limit=16`,
    ];
    for (const url of urls) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const json = (await res.json()) as {
          data?: {
            results?: Array<{
              id?: string;
              name?: string;
              title?: string;
              duration?: number | string;
              primaryArtists?: string;
              artists?: { primary?: Array<{ name: string }> };
              downloadUrl?: Array<{ url?: string; link?: string }>;
              image?: Array<{ url?: string; link?: string }>;
            }>;
          };
        };
        const raw = json.data?.results ?? [];
        const mapped: WebAppTrack[] = raw
          .map((item, i) => {
            const dl = item.downloadUrl ?? [];
            const bestAudio = dl[dl.length - 1];
            const imgs = item.image ?? [];
            const bestImg = imgs[imgs.length - 1];
            const artistNames = Array.isArray(item.artists?.primary)
              ? item.artists.primary.map((a) => a.name).join(', ')
              : item.primaryArtists || 'Arhym';
            return {
              id: item.id || `song-${i}`,
              title: decodeEntities(item.name || item.title || 'Untitled'),
              artist: decodeEntities(artistNames),
              source: '320kbps AAC',
              art: `art-${(i % 4) + 1}`,
              artworkUrl: bestImg?.url || bestImg?.link || '',
              dur: Number(item.duration) || 200,
              streamUrl: bestAudio?.url || bestAudio?.link || '',
            };
          })
          .filter((x) => Boolean(x.streamUrl));

        if (mapped.length > 0) {
          setTracks(mapped);
          setStatusBadge('READY · 320KBPS');
          return;
        }
      } catch {
        // try backup endpoint
      }
    }
    setTracks((prev) => (prev.length ? prev : STUDIO_TRACKS));
    setStatusBadge('READY · STUDIO');
  };

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    audio.volume = volume;
    audioRef.current = audio;

    const onTimeUpdate = () => {
      if (activeModeRef.current === 'audio' && !isSeekingRef.current) {
        setElapsed(audio.currentTime);
      }
    };
    const onLoadedMetadata = () => {
      if (audio.duration && Number.isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
    };
    const onEnded = () => {
      if (activeModeRef.current === 'audio') {
        setCurrentIdx((prev) => prev + 1);
      }
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);

    void searchSongs('dheema anirudh', 'QUICK PICKS');

    return () => {
      audio.pause();
      stopSynth();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Synth timer tick
  useEffect(() => {
    if (!isPlaying || activeModeRef.current !== 'synth') return;
    const id = setInterval(() => {
      if (isSeekingRef.current) return;
      setElapsed((prev) => {
        if (prev + 0.25 >= duration) {
          playTrackAt(currentIdx + 1);
          return 0;
        }
        return prev + 0.25;
      });
    }, 250);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, currentIdx, duration]);

  // Debounced Search
  useEffect(() => {
    if (!searchQuery.trim()) return;
    const id = setTimeout(() => {
      void searchSongs(searchQuery.trim(), 'SEARCH');
    }, 360);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery]);

  const togglePlayPause = () => {
    if (isPlaying) {
      setIsPlaying(false);
      stopAllAudio();
      setStatusBadge('PAUSED');
    } else if (currentTrack.streamUrl && audioRef.current) {
      setIsPlaying(true);
      activeModeRef.current = 'audio';
      if (audioRef.current.src !== currentTrack.streamUrl) {
        audioRef.current.src = currentTrack.streamUrl;
      }
      audioRef.current
        .play()
        .then(() => setStatusBadge('PLAYING · 320KBPS'))
        .catch(() => {
          setIsPlaying(false);
          setStatusBadge('ERROR');
        });
    } else {
      playTrackAt(currentIdx);
    }
  };

  const toggleLike = (track: WebAppTrack) => {
    setLikedMap((prev) => {
      const next = { ...prev };
      if (next[track.id]) delete next[track.id];
      else next[track.id] = track;
      try {
        localStorage.setItem('arhym_liked_v1', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const visibleTracks =
    activeView === 'liked'
      ? Object.values(likedMap)
      : activeSource === 'studio'
        ? STUDIO_TRACKS
        : tracks;

  const activeLyrics = currentTrack.lyrics?.length
    ? currentTrack.lyrics
    : [
        `Now playing: ${currentTrack.title}`,
        `Artist: ${currentTrack.artist}`,
        '320kbps Full Audio · Arhym Web',
        'Your sound, your rhythm',
      ];
  const activeLyricIndex =
    Math.floor((elapsed / Math.max(1, duration)) * activeLyrics.length) % activeLyrics.length;
  const activeWidget = WIDGETS[widgetTab];
  const seekPercent = Math.min(100, (elapsed / Math.max(1, duration)) * 100);

  return (
    <div className="arhym-page">
      <div className="scroll-progress" ref={progressRef} aria-hidden="true" />
      <div className="bg-grid" aria-hidden="true" />
      <canvas ref={ambientCanvasRef} className="ambient-canvas" aria-hidden="true" />
      <div className="bg-orb orb-1" aria-hidden="true" />
      <div className="bg-orb orb-2" aria-hidden="true" />
      <div className="bg-orb orb-3" aria-hidden="true" />

      {/* STAGE 1: Full-Screen Logo + Name + Tagline */}
      <section id="intro" className="intro-stage">
        <Link
          href="/"
          className="arhym-btn arhym-btn-outline absolute top-4 left-4 sm:top-6 sm:left-6 z-10 !px-4 !py-2 text-xs"
        >
          ← Back to Portfolio
        </Link>
        <div className="intro-content" ref={introRef}>
          <div className="intro-logo-wrap">
            <span className="halo-ring ring-1" />
            <span className="halo-ring ring-2" />
            <div className="intro-logo-box">
              <ArhymMark width={64} height={64} />
            </div>
          </div>
          <h1 className="intro-title">Arhym</h1>
          <p className="intro-tagline">Your Sound, Your Rhythm</p>
          <div className="intro-downloads">
            <a
              href={resolvedAndroidUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="arhym-btn arhym-btn-primary"
            >
              Download for Android
            </a>
            <a
              href={resolvedWindowsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="arhym-btn arhym-btn-outline"
            >
              Download for Windows
            </a>
          </div>
          <a href="#webapp" className="scroll-cue" aria-label="Launch Arhym Web Player">
            <span>Scroll to launch Arhym</span>
            <span className="cue-arrow">↓</span>
          </a>
        </div>
      </section>

      {/* STAGE 2: Live Interactive Arhym Web App */}
      <section id="webapp" className="story-section arhym-container">
        <div className="story-head">
          <span className="color-pill c-emerald">INTERACTIVE WEB APP</span>
          <h2>
            Experience <span className="luxury-text">Arhym</span> Right Here
          </h2>
          <p>
            Search tracks, switch moods, toggle synced lyrics, and press play on the live built-in
            audio engine.
          </p>
        </div>

        <div className="webapp-shell glass-card spotlight">
          <div className="wa-topbar">
            <div className="wa-brand">
              <span className="brand-badge sm">
                <ArhymMark width={13} height={13} />
              </span>
              <span>Arhym Web</span>
            </div>
            <div className="wa-search-wrap">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search music (same as Arhym app)…"
                aria-label="Search tracks"
              />
            </div>
            <div className="wa-source-tabs" role="tablist" aria-label="Feed filter">
              {(
                [
                  { id: 'all', label: 'Quick Picks', q: 'dheema anirudh' },
                  { id: 'chill', label: 'Chill', q: 'lofi chill hindi tamil' },
                  { id: 'electronic', label: 'Trending', q: 'trending tamil hindi hits 2025' },
                  { id: 'studio', label: 'Studio', q: '' },
                ] as const
              ).map((src) => (
                <button
                  key={src.id}
                  type="button"
                  onClick={() => {
                    setActiveSource(src.id);
                    if (src.id === 'studio') setTracks(STUDIO_TRACKS);
                    else void searchSongs(src.q, src.label.toUpperCase());
                  }}
                  className={`wa-src ${activeSource === src.id ? 'active' : ''}`}
                >
                  {src.label}
                </button>
              ))}
            </div>
          </div>

          <div className="wa-body">
            <aside className="wa-sidebar">
              {(
                [
                  { id: 'home', label: 'Home' },
                  { id: 'liked', label: 'Liked Songs' },
                  { id: 'lyrics', label: 'Live Lyrics' },
                ] as const
              ).map((nav) => (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => setActiveView(nav.id)}
                  className={`wa-nav-btn ${activeView === nav.id ? 'active' : ''}`}
                >
                  {nav.label}
                </button>
              ))}
              <div className="side-divider" />
              <div className="wa-side-label">MOODS</div>
              <div className="wa-moods">
                {['all', 'Focus', 'Chill', 'Late Night', 'Workout'].map((mood) => (
                  <button
                    key={mood}
                    type="button"
                    onClick={() => {
                      setActiveMood(mood);
                      if (mood === 'all') void searchSongs('dheema anirudh', 'QUICK PICKS');
                      else void searchSongs(`${mood} songs`, mood.toUpperCase());
                    }}
                    className={`wa-mood ${activeMood === mood ? 'active' : ''}`}
                  >
                    {mood === 'all' ? 'All' : mood}
                  </button>
                ))}
              </div>
            </aside>

            <div className="wa-main">
              <div className="wa-header-row">
                <div>
                  <div className="wa-greeting">{greeting}</div>
                  <div className="wa-sub">Your Sound, Your Rhythm · Web Studio</div>
                </div>
                <span className="wa-engine-badge">{statusBadge}</span>
              </div>

              {activeView === 'lyrics' ? (
                <div className="wa-lyrics-panel">
                  {activeLyrics.map((line, i) => (
                    <div
                      key={i}
                      className={`wa-lyric-line ${i === activeLyricIndex ? 'active' : ''}`}
                    >
                      ♪ {line}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="wa-tracklist">
                  {visibleTracks.length ? (
                    visibleTracks.map((t, idx) => {
                      const isLiked = Boolean(likedMap[t.id]);
                      return (
                        <div
                          key={t.id}
                          onClick={() => playTrackAt(idx, visibleTracks)}
                          className={`wa-track ${t.id === currentTrack.id ? 'playing' : ''}`}
                        >
                          <span className={`t-art ${t.art || 'art-1'}`}>
                            {t.artworkUrl ? (
                              <img src={t.artworkUrl} alt="" loading="lazy" />
                            ) : null}
                          </span>
                          <div className="wa-track-meta">
                            <strong>{t.title}</strong>
                            <small>
                              {t.artist} · {t.source}
                            </small>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleLike(t);
                            }}
                            className={`wa-track-like ${isLiked ? 'liked' : ''}`}
                            aria-label={`Like ${t.title}`}
                          >
                            {isLiked ? '♥' : '♡'}
                          </button>
                          <span className="wa-track-dur">{fmtTime(t.dur)}</span>
                        </div>
                      );
                    })
                  ) : (
                    <div className="wa-sub">No liked songs yet. Tap ♡ on any track.</div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="wa-playerbar">
            <div className="wa-now">
              <span className={`t-art ${currentTrack.art || 'art-1'}`}>
                {currentTrack.artworkUrl ? (
                  <img src={currentTrack.artworkUrl} alt="" loading="lazy" />
                ) : null}
              </span>
              <div className="wa-now-meta">
                <strong>{currentTrack.title}</strong>
                <small>
                  {currentTrack.artist} · {currentTrack.source}
                </small>
              </div>
              <button
                type="button"
                onClick={() => toggleLike(currentTrack)}
                title="Like track"
                aria-label="Like current track"
                className={`wa-icon-btn ${likedMap[currentTrack.id] ? 'liked' : ''}`}
              >
                {likedMap[currentTrack.id] ? '♥' : '♡'}
              </button>
            </div>

            <div className="wa-transport">
              <div className="wa-ctrl-row">
                <button
                  type="button"
                  onClick={() => playTrackAt(currentIdx - 1)}
                  className="wa-icon-btn"
                  aria-label="Previous track"
                >
                  ◀◀
                </button>
                <button
                  type="button"
                  onClick={togglePlayPause}
                  className="wa-play-btn"
                  aria-label="Play or Pause"
                >
                  {isPlaying ? '❚❚' : '▶'}
                </button>
                <button
                  type="button"
                  onClick={() => playTrackAt(currentIdx + 1)}
                  className="wa-icon-btn"
                  aria-label="Next track"
                >
                  ▶▶
                </button>
              </div>
              <div className="wa-progress-row">
                <span>{fmtTime(elapsed)}</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={seekPercent}
                  onMouseDown={() => {
                    isSeekingRef.current = true;
                  }}
                  onMouseUp={() => {
                    isSeekingRef.current = false;
                  }}
                  onChange={(e) => {
                    const nextSec = (Number(e.target.value) / 100) * duration;
                    setElapsed(nextSec);
                    if (
                      activeModeRef.current === 'audio' &&
                      audioRef.current &&
                      Number.isFinite(audioRef.current.duration)
                    ) {
                      audioRef.current.currentTime = nextSec;
                    }
                  }}
                  aria-label="Seek track position"
                />
                <span>{fmtTime(duration)}</span>
              </div>
            </div>

            <div className="wa-vol-wrap">
              <span aria-hidden="true">🔊</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={volume}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setVolume(v);
                  if (audioRef.current) audioRef.current.volume = v;
                  if (masterGainRef.current && audioCtxRef.current) {
                    masterGainRef.current.gain.setTargetAtTime(
                      v * 0.32,
                      audioCtxRef.current.currentTime,
                      0.05,
                    );
                  }
                }}
                aria-label="Volume"
              />
            </div>
          </div>
        </div>
      </section>

      {/* STAGE 3: Dual-Platform Showcase (Android & Windows 11) */}
      <section id="devices" className="story-section arhym-container">
        <div className="story-head">
          <span className="color-pill c-emerald">NATIVE ARCHITECTURE</span>
          <h2>
            Crafted for <span className="luxury-text">Android</span> &amp;{' '}
            <span className="luxury-text">Windows 11</span>
          </h2>
          <p>No sluggish web wrappers. Pure Jetpack Compose &amp; Compose Desktop speed.</p>
        </div>

        <div className="dual-stage">
          <div className="desktop-frame glass-card spotlight">
            <div className="win-titlebar">
              <div className="win-brand">
                <span className="mini-logo" />
                <span>Arhym for Windows 11</span>
              </div>
              <div className="win-controls" aria-hidden="true">
                <span />
                <span />
                <span className="close" />
              </div>
            </div>
            <div className="win-body">
              <aside className="win-sidebar">
                <div className="side-item active">Home</div>
                <div className="side-item">Explore</div>
                <div className="side-item">Library</div>
                <div className="side-item">Search</div>
                <div className="side-divider" />
                <div className="side-item">Playlists</div>
                <div className="side-item">Listen together</div>
              </aside>
              <div className="win-content">
                <div className="win-greeting">Good morning, Arpan</div>
                <div className="win-mood-sub">Start the day with your rhythm</div>
                <div className="chip-row">
                  <span className="chip c-emerald">Focus</span>
                  <span className="chip c-violet">Workout</span>
                  <span className="chip c-cyan">Chill</span>
                  <span className="chip c-amber">Late Night</span>
                </div>
                <div className="album-grid">
                  <div className="album-card">
                    <div className="art art-1 shimmer" />
                    <span>Top Picks</span>
                  </div>
                  <div className="album-card">
                    <div className="art art-2 shimmer" />
                    <span>Daily Mix</span>
                  </div>
                  <div className="album-card">
                    <div className="art art-3 shimmer" />
                    <span>Spotify New</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="win-taskbar">
              <div className="taskbar-pill">
                <button type="button" className="tb-btn" aria-label="Previous">
                  ◀◀
                </button>
                <button type="button" className="tb-btn tb-play" aria-label="Play or Pause">
                  ▶
                </button>
                <button type="button" className="tb-btn" aria-label="Next">
                  ▶▶
                </button>
                <span className="tb-lyric">{LYRIC_LINES[lyricIdx]}</span>
              </div>
              <div className="tb-icons" aria-hidden="true">
                <span />
                <span className="active-app" />
                <span />
              </div>
            </div>
          </div>

          <div className="phone-frame glass-card spotlight">
            <div className="phone-notch" />
            <div className="phone-header">
              <span className="phone-logo pulse-badge" />
              <div>
                <div className="phone-kicker">GOOD MORNING</div>
                <div className="phone-name">Arpan</div>
                <div className="phone-sub">Start the day with your rhythm</div>
              </div>
            </div>
            <div className="chip-row compact">
              <span className="chip c-emerald">Focus</span>
              <span className="chip c-cyan">Chill</span>
              <span className="chip c-pink">Workout</span>
            </div>
            <div className="phone-tracks">
              <div className="track-row">
                <span className="t-art art-1" />
                <div>
                  <strong>Midnight Echoes</strong>
                  <small>FLAC · 24-bit / 96 kHz</small>
                </div>
              </div>
              <div className="track-row">
                <span className="t-art art-2" />
                <div>
                  <strong>Velvet Horizon</strong>
                  <small>Spotify Match · Canvas</small>
                </div>
              </div>
              <div className="track-row">
                <span className="t-art art-4" />
                <div>
                  <strong>Solaris Drift</strong>
                  <small>YouTube Music · Automix</small>
                </div>
              </div>
            </div>
            <div className="phone-mini">
              <span className="t-art art-1" />
              <div className="mini-meta">
                <strong>Midnight Echoes</strong>
                <small>Arhym · Lossless</small>
              </div>
              <div className="eq-bars" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STAGE 4: Unified Discovery */}
      <section id="discovery" className="story-section arhym-container">
        <div className="story-row">
          <div className="story-copy">
            <span className="color-pill c-cyan">FEATURE 01 · UNIFIED DISCOVERY</span>
            <h3>
              Spotify + YouTube Music.
              <br />
              One Search Bar.
            </h3>
            <p>
              Browse Spotify&apos;s catalog and New Releases right beside YouTube Music, your
              personal Library, and lossless Add-ons. Tap any song and Arhym plays it through its
              ad-free engine.
            </p>
            <div className="tag-list">
              <span className="tag">Spotify Web API Search</span>
              <span className="tag">Two-Way Likes &amp; Sync</span>
              <span className="tag">1-Tap Mood Mixes</span>
            </div>
          </div>
          <div className="story-visual glass-card spotlight">
            <div className="mock-bar">
              <span>🔍</span>
              <span>Search Spotify, YouTube, Library…</span>
            </div>
            <div className="mock-tabs">
              <span>YouTube</span>
              <span className="active">Spotify</span>
              <span>Library</span>
              <span>Add-ons</span>
            </div>
            <div className="mock-results">
              <div className="m-row">
                <span className="t-art art-2" />
                <div>
                  <strong>Dheema</strong>
                  <small>Anirudh Ravichander · Spotify</small>
                </div>
                <span className="play-badge">▶</span>
              </div>
              <div className="m-row">
                <span className="t-art art-3" />
                <div>
                  <strong>Aasa Kooda</strong>
                  <small>Sai Abhyankkar · Lossless</small>
                </div>
                <span className="play-badge">▶</span>
              </div>
              <div className="m-row">
                <span className="t-art art-4" />
                <div>
                  <strong>Midnight Echoes</strong>
                  <small>New Release · 2026</small>
                </div>
                <span className="play-badge">▶</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STAGE 5: Audio Engine & Live 15-Band EQ */}
      <section id="audio" className="story-section arhym-container">
        <div className="story-row reverse">
          <div className="story-copy">
            <span className="color-pill c-violet">FEATURE 02 · LOSSLESS &amp; DSP</span>
            <h3>15-Band EQ, Sound Profiles &amp; Bit-Perfect Audio.</h3>
            <p>
              Switch between <em>Studio Flat</em>, <em>Bass Boost</em>, <em>Vocal Clarity</em>, and{' '}
              <em>Late Night</em> in one tap. Supports lossless FLAC add-ons, 32-bit float precision,
              and C++ USB DAC passthrough.
            </p>
            <div className="eq-presets">
              {(
                [
                  { id: 'flat', label: 'Studio Flat' },
                  { id: 'bass', label: 'Bass Boost' },
                  { id: 'vocal', label: 'Vocal Clarity' },
                  { id: 'night', label: 'Late Night' },
                ] as const
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setEqPreset(preset.id)}
                  className={`w-tab ${eqPreset === preset.id ? 'active' : ''}`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
          <div className="story-visual glass-card spotlight">
            <canvas
              ref={eqCanvasRef}
              width={600}
              height={220}
              className="eq-canvas"
              aria-label="15-band Equalizer Curve"
            />
          </div>
        </div>
      </section>

      {/* STAGE 6: Widgets & Windows 11 Taskbar Lyrics */}
      <section id="widgets" className="story-section arhym-container">
        <div className="story-row">
          <div className="story-copy">
            <span className="color-pill c-pink">FEATURE 03 · WIDGETS &amp; TASKBAR</span>
            <h3>13 Android Widgets &amp; Windows 11 Taskbar Lyrics.</h3>
            <p>
              Pin <em>Arhym Pill</em>, <em>Frost</em>, <em>Cassette</em>, or <em>Marquee</em> to
              your phone&apos;s home screen, or keep live synced lyrics and playback controls
              embedded right inside your Windows 11 taskbar.
            </p>
            <div className="widget-tabs">
              {(
                [
                  { id: 'pill', label: 'Arhym Pill' },
                  { id: 'frost', label: 'Frost' },
                  { id: 'cassette', label: 'Cassette' },
                  { id: 'marquee', label: 'Marquee' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setWidgetTab(tab.id)}
                  className={`w-tab ${widgetTab === tab.id ? 'active' : ''}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
          <div className="story-visual glass-card spotlight">
            <div className={`w-preview ${activeWidget.cls}`}>
              <span className="t-art art-1 spin-art" />
              <div className="w-meta">
                <strong>{activeWidget.title}</strong>
                <small>{activeWidget.sub}</small>
              </div>
              <div className="w-ctrls">
                <span>▶</span>
                <span>▶▶</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STAGE 7: Bento Highlights */}
      <section className="story-section arhym-container">
        <div className="story-head">
          <span className="color-pill c-amber">PRECISION ENGINEERING</span>
          <h2>
            Fast. Light. <span className="luxury-text">Yours.</span>
          </h2>
        </div>
        <div className="bento-grid">
          <article className="bento-card glass-card spotlight">
            <div className="bento-icon c-emerald">⚡</div>
            <h3>Battery &amp; RAM Tuned</h3>
            <p>
              Lean Coil caches and smart blur/refresh defaults keep scrolling silky smooth without
              draining battery.
            </p>
          </article>
          <article className="bento-card glass-card spotlight">
            <div className="bento-icon c-cyan">🌊</div>
            <h3>Crossfade &amp; Automix</h3>
            <p>Beat-aware track blending and smooth sleep-timer cosine fade-out.</p>
          </article>
          <article className="bento-card glass-card spotlight">
            <div className="bento-icon c-pink">🎨</div>
            <h3>Branded Share Cards</h3>
            <p>
              Share artwork &amp; lyric cards stamped with{' '}
              <em>Arhym · Your Sound, Your Rhythm</em>.
            </p>
          </article>
        </div>
      </section>

      {/* STAGE 8: Download Center */}
      <section id="download" className="story-section arhym-container">
        <div className="story-head">
          <span className="color-pill c-emerald">GET ARHYM</span>
          <h2>Download &amp; Start Listening</h2>
          <p>Standalone builds for Android and Windows 10/11.</p>
        </div>
        <div className="download-grid">
          <div className="dl-card glass-card spotlight">
            <span className="kicker">ANDROID 8.0+</span>
            <h3>Arhym for Android</h3>
            <p>
              Version 1.1.0 · <code>arm64-v8a</code> &amp; <code>universal</code> APK
            </p>
            <a
              href={resolvedAndroidUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="arhym-btn arhym-btn-primary"
            >
              Download APK
            </a>
          </div>
          <div className="dl-card glass-card spotlight">
            <span className="kicker">WINDOWS 10 / 11</span>
            <h3>Arhym for Windows</h3>
            <p>Version 1.0.47 · Standalone 64-bit setup installer</p>
            <a
              href={resolvedWindowsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="arhym-btn arhym-btn-primary"
            >
              Download Setup (.exe)
            </a>
          </div>
        </div>
      </section>

      <footer className="arhym-footer arhym-container">
        <div className="footer-inner">
          <div className="brand">
            <span className="brand-badge sm">
              <ArhymMark width={13} height={13} />
            </span>
            <span>
              <strong>Arhym</strong> · Your Sound, Your Rhythm
            </span>
          </div>
          <p className="footer-note">
            GPL-3.0 · Streams directly from your chosen sources — no ads, no clutter.
          </p>
        </div>
      </footer>
    </div>
  );
}
