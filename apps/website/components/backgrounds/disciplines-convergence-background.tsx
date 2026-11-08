import type { SVGProps } from 'react';
import { cn } from '@/lib/cn';

/**
 * DisciplinesConvergenceBackground
 * Section: Creative Disciplines (disciplines)
 *
 * Visual narrative:
 * Triple orbital Swiss Venn rings (Product Engineering, Visual Identity, Interactive Code),
 * counter-rotating kinetic balance nodes, center triangulation delta convergence,
 * and precision multidisciplinary drafting telemetry.
 *
 * Strictly adheres to the Zero-Hex Rule (using Tailwind classes & design tokens).
 */
export function DisciplinesConvergenceBackground({
  className,
  ...props
}: SVGProps<SVGSVGElement>) {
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
        <radialGradient id="studioDisciplinesFade" cx="50%" cy="50%" r="70%">
          <stop offset="0%" stopColor="currentColor" stopOpacity="1" />
          <stop offset="70%" stopColor="currentColor" stopOpacity="0.4" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g mask="url(#studioDisciplinesFadeMask)" stroke="currentColor">
        <mask id="studioDisciplinesFadeMask">
          <rect width="1440" height="900" fill="url(#studioDisciplinesFade)" />
        </mask>

        {/* Central Multidisciplinary Triple Orbital System (Center at 720, 450) */}
        <g transform="translate(720, 450)">
          {/* Outer Boundary Orbit */}
          <circle cx="0" cy="0" r="320" strokeWidth="0.8" strokeDasharray="4 8" className="opacity-30" />
          <circle cx="0" cy="0" r="360" strokeWidth="0.5" className="opacity-20" />

          {/* Clockwise Orbital Pair */}
          <g className="anim-venn-rotate origin-center">
            {/* Ring 01: Product Engineering */}
            <circle cx="0" cy="-140" r="160" strokeWidth="1.2" className="stroke-accent opacity-50" />
            <circle cx="0" cy="-140" r="12" strokeWidth="1" className="stroke-accent" />
            <circle cx="0" cy="-140" r="3" className="fill-accent stroke-none" />
            <line x1="0" y1="-300" x2="0" y2="20" strokeWidth="0.8" strokeDasharray="2 4" className="opacity-40" />

            {/* Ring 02: Visual Identity */}
            <circle cx="-120" cy="80" r="160" strokeWidth="1.2" className="opacity-50" />
            <circle cx="-120" cy="80" r="12" strokeWidth="1" className="stroke-current" />
            <circle cx="-120" cy="80" r="3" className="fill-current opacity-80 stroke-none" />

            {/* Ring 03: Interactive Code */}
            <circle cx="120" cy="80" r="160" strokeWidth="1.2" className="opacity-50" />
            <circle cx="120" cy="80" r="12" strokeWidth="1" className="stroke-current" />
            <circle cx="120" cy="80" r="3" className="fill-current opacity-80 stroke-none" />
          </g>

          {/* Counter-Rotating Orbital Markers */}
          <g className="anim-venn-counter origin-center">
            <circle cx="0" cy="-260" r="6" className="fill-accent stroke-none opacity-80" />
            <circle cx="-225" cy="130" r="6" className="fill-current stroke-none opacity-60" />
            <circle cx="225" cy="130" r="6" className="fill-current stroke-none opacity-60" />
            {/* Connecting Triangulation Chords */}
            <polygon
              points="0,-260 -225,130 225,130"
              strokeWidth="0.8"
              strokeDasharray="4 6"
              className="opacity-25"
            />
          </g>

          {/* Center Convergence Core */}
          <circle cx="0" cy="7" r="28" strokeWidth="1.5" className="stroke-accent opacity-70" />
          <polygon
            points="0,-10 -15,16 15,16"
            strokeWidth="1.5"
            className="stroke-accent fill-accent/10"
          />
          <circle cx="0" cy="7" r="4" className="fill-accent stroke-none" />
        </g>

        {/* Section Watermark Icon & Architectural Legend (Top Right) */}
        <g transform="translate(1100, 100)" className="opacity-50">
          <rect x="0" y="0" width="280" height="90" rx="4" strokeWidth="1" strokeDasharray="3 3" className="opacity-40" />
          <circle cx="24" cy="24" r="8" strokeWidth="1.2" className="stroke-accent" />
          <circle cx="36" cy="30" r="8" strokeWidth="1.2" className="opacity-60" />
          <circle cx="30" cy="42" r="8" strokeWidth="1.2" className="opacity-60" />
          <text x="56" y="28" className="font-mono text-[10px] tracking-widest uppercase fill-current font-bold">
            TRIPLE CONVERGENCE ENGINE
          </text>
          <text x="56" y="44" className="font-mono text-[9px] tracking-wider fill-current opacity-70">
            01 PRODUCT · 02 IDENTITY · 03 CODE
          </text>
          <text x="56" y="60" className="font-mono text-[8px] tracking-widest uppercase fill-accent">
            STATUS: SYNCHRONIZED [1:1:1]
          </text>
        </g>

        {/* Bottom Technical Telemetry */}
        <text
          x="60"
          y="840"
          className="font-mono text-[11px] tracking-widest uppercase fill-current opacity-60"
        >
          [ORBITAL_TRIAD // Δ-CONVERGENCE] · RADIAL COUPLING: π/3 · MULTIDISCIPLINARY HARMONY
        </text>
      </g>
    </svg>
  );
}
