import type { SVGProps } from 'react';
import { cn } from '@/lib/cn';

/**
 * MonographIdentityBackground
 * Section: About (about-preview)
 *
 * Visual narrative:
 * Topographic biometric elevation contour lines with harmonic breathing,
 * archival studio monograph seal watermark, and geographical coordinate telemetry.
 *
 * Strictly adheres to the Zero-Hex Rule (using Tailwind classes & design tokens).
 */
export function MonographIdentityBackground({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 1440 900"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn(
        'w-full h-full object-cover text-ink opacity-[0.06] sm:opacity-[0.08] dark:opacity-[0.09] transition-opacity duration-1000',
        className
      )}
      aria-hidden="true"
      {...props}
    >
      <defs>
        <radialGradient id="studioMonographFade" cx="50%" cy="50%" r="70%">
          <stop offset="0%" stopColor="currentColor" stopOpacity="1" />
          <stop offset="65%" stopColor="currentColor" stopOpacity="0.4" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g mask="url(#studioMonographFadeMask)" stroke="currentColor">
        <mask id="studioMonographFadeMask">
          <rect width="1440" height="900" fill="url(#studioMonographFade)" />
        </mask>

        {/* Harmonic Topographic Biometric Elevation Contours (Center at 720, 450) */}
        <g transform="translate(720, 450)" className="anim-contour-breathe origin-center">
          {/* Contour Layer 01 */}
          <path
            d="M -380 -80 C -340 -260, -80 -320, 120 -310 C 320 -300, 420 -180, 400 40 C 380 240, 220 340, -40 330 C -260 320, -420 120, -380 -80 Z"
            strokeWidth="0.8"
            strokeDasharray="4 6"
            className="opacity-30"
          />
          {/* Contour Layer 02 */}
          <path
            d="M -300 -60 C -260 -200, -60 -240, 90 -230 C 240 -220, 320 -130, 300 30 C 280 180, 160 250, -30 240 C -190 230, -330 90, -300 -60 Z"
            strokeWidth="1"
            className="opacity-40"
          />
          {/* Contour Layer 03 (Accent Keyline) */}
          <path
            d="M -220 -40 C -190 -140, -40 -170, 60 -160 C 160 -150, 220 -80, 200 20 C 180 120, 100 170, -20 160 C -130 150, -240 60, -220 -40 Z"
            strokeWidth="1.2"
            className="stroke-accent opacity-60"
          />
          {/* Contour Layer 04 */}
          <path
            d="M -140 -20 C -120 -80, -20 -100, 30 -90 C 80 -80, 120 -40, 100 10 C 80 60, 40 90, -10 80 C -70 70, -150 30, -140 -20 Z"
            strokeWidth="1"
            className="opacity-50"
          />
          {/* Core Elevation Node */}
          <circle cx="0" cy="0" r="14" strokeWidth="1.2" className="stroke-accent" />
          <circle cx="0" cy="0" r="3" className="fill-accent stroke-none" />
        </g>

        {/* Archival Monograph Seal Watermark (Top Left) */}
        <g transform="translate(100, 100)" className="opacity-50">
          <rect x="0" y="0" width="320" height="90" rx="4" strokeWidth="1" strokeDasharray="3 3" className="opacity-40" />
          {/* Studio Seal Icon */}
          <circle cx="28" cy="28" r="12" strokeWidth="1.2" className="stroke-accent" />
          <circle cx="28" cy="28" r="4" className="fill-accent stroke-none" />
          <text x="56" y="26" className="font-mono text-[10px] tracking-widest uppercase fill-current font-bold">
            STUDIO MONOGRAPH SPECIMEN
          </text>
          <text x="56" y="42" className="font-mono text-[9px] tracking-wider fill-current opacity-70">
            ARPAN SINGH · BHILAI, INDIA [21.19° N // 81.38° E]
          </text>
          <text x="56" y="58" className="font-mono text-[8px] tracking-widest uppercase fill-accent">
            ARCHIVAL DISCIPLINE: RESILIENT SYSTEMS & INTERACTION
          </text>
        </g>

        {/* Bottom Elevation Readout */}
        <text
          x="60"
          y="840"
          className="font-mono text-[11px] tracking-widest uppercase fill-current opacity-60"
        >
          [CARTOGRAPHIC // TOPOGRAPHY] · BIOMETRIC CURVATURE · BASELINE ELEVATION: 297M AMSL
        </text>
      </g>
    </svg>
  );
}
