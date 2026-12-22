'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';

const BOOT_SESSION_KEY = 'studio:boot-seen';

export function StudioBootReveal() {
  const [phase, setPhase] = useState<'visible' | 'exiting' | 'done'>('visible');
  const [progress, setProgress] = useState(0);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [isHovering, setIsHovering] = useState(false);
  const cardRef = useRef<HTMLDivElement | null>(null);

  const dismiss = useCallback(() => {
    try {
      window.sessionStorage.setItem(BOOT_SESSION_KEY, '1');
    } catch {
      // ignore storage errors
    }
    setPhase((prev) => (prev === 'visible' ? 'exiting' : prev));
    window.setTimeout(() => setPhase('done'), 520);
  }, []);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setPhase('done');
      return;
    }

    try {
      if (window.sessionStorage.getItem(BOOT_SESSION_KEY) === '1') {
        setPhase('done');
      }
    } catch {
      // ignore
    }

    const onReplay = () => {
      setProgress(0);
      setPhase('visible');
    };
    window.addEventListener('studio:replay-boot', onReplay);
    return () => window.removeEventListener('studio:replay-boot', onReplay);
  }, []);

  useEffect(() => {
    if (phase !== 'visible') return;

    const interval = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          window.clearInterval(interval);
          return 100;
        }
        return Math.min(100, prev + 4);
      });
    }, 35);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape' || e.key === 'ArrowDown') {
        e.preventDefault();
        dismiss();
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (e.deltaY > 12) {
        dismiss();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('wheel', onWheel, { passive: true });

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('wheel', onWheel);
    };
  }, [phase, dismiss]);

  if (phase === 'done') {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-label="Portfolio introduction"
      onClick={dismiss}
      className={`studio-boot-overlay cursor-pointer ${phase === 'exiting' ? 'is-exiting' : ''}`}
    >
      <div
        ref={cardRef}
        onClick={(e) => {
          e.stopPropagation();
          dismiss();
        }}
        onPointerEnter={() => setIsHovering(true)}
        onPointerLeave={() => {
          setIsHovering(false);
          setTilt({ rx: 0, ry: 0 });
        }}
        onPointerMove={(e) => {
          const el = cardRef.current;
          if (!el) return;
          const rect = el.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          el.style.setProperty('--boot-mx', `${x}px`);
          el.style.setProperty('--boot-my', `${y}px`);
          const rx = ((y / rect.height) - 0.5) * -8;
          const ry = ((x / rect.width) - 0.5) * 8;
          setTilt({ rx, ry });
        }}
        style={{
          transform: `perspective(1100px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
        className="editorial-paper-card studio-boot-card-3d relative w-[min(660px,92vw)] rounded-2xl px-8 py-11 sm:px-14 sm:py-14 text-center overflow-hidden"
      >
        <div className="studio-boot-sheen" aria-hidden="true" />

        {/* Ink brush corner accents */}
        <svg
          viewBox="0 0 60 60"
          className="pointer-events-none absolute top-0 right-0 h-14 w-14 text-ink/80"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M60 0H42L60 18V0ZM60 24L36 0H28L60 32V24ZM60 40L20 0H14L60 46V40Z" />
        </svg>
        <svg
          viewBox="0 0 60 60"
          className="pointer-events-none absolute bottom-0 left-0 h-14 w-14 text-ink/80 rotate-180"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M60 0H42L60 18V0ZM60 24L36 0H28L60 32V24ZM60 40L20 0H14L60 46V40Z" />
        </svg>

        <div
          className="mx-auto mb-5 editorial-cross-grid w-fit studio-boot-stagger-1"
          aria-hidden="true"
        >
          <span>×</span><span>×</span><span>×</span><span>×</span><span>×</span><span>×</span>
          <span>×</span><span>×</span><span>×</span><span>×</span><span>×</span><span>×</span>
        </div>

        <p className="editorial-script text-2xl sm:text-3xl studio-boot-stagger-1">
          creative studio
        </p>

        <div className="editorial-condensed text-5xl sm:text-7xl font-bold text-ink tracking-wider mt-1 studio-boot-stagger-2">
          PORTFOLIO
        </div>

        <div className="mt-6 flex items-center justify-center gap-4 studio-type-mono text-xs text-ink-muted studio-boot-stagger-3">
          <span>2022</span>
          <span className="relative h-px w-28 sm:w-36 bg-hairline overflow-hidden inline-block">
            <span
              className="absolute inset-y-0 left-0 bg-ink transition-[width] duration-75"
              style={{ width: `${progress}%` }}
            />
          </span>
          <span>2026</span>
        </div>

        <div className="mt-7 flex flex-col items-center gap-3 studio-boot-stagger-3">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              dismiss();
            }}
            className="inline-flex items-center gap-2 rounded-full bg-ink text-canvas px-7 py-3 studio-type-mono text-xs font-semibold uppercase tracking-wider shadow-sm hover:scale-[1.03] active:scale-95 transition-all cursor-pointer"
          >
            <span>Enter Studio</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <span className="studio-type-mono text-[10px] uppercase tracking-widest text-ink-muted">
            {progress < 100
              ? `Preparing Edition · ${String(progress).padStart(2, '0')}%`
              : isHovering
                ? 'Click anywhere or scroll to enter ↓'
                : 'Ready · Click, Scroll, or Press Enter ↓'}
          </span>
        </div>
      </div>
    </div>
  );
}
