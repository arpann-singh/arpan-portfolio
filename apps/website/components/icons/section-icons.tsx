import type { SVGProps } from 'react';
import { cn } from '@/lib/cn';

/**
 * Handcrafted, GPU-animated technical SVG section icons.
 * Adheres strictly to the Zero-Hex Rule (using currentColor / Tailwind tokens).
 */

export function PerspectiveSectionIcon({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('w-4 h-4', className)}
      aria-hidden="true"
      {...props}
    >
      {/* Outer framing diamond */}
      <polygon points="12,2 22,12 12,22 2,12" strokeWidth="1.2" className="opacity-60" />
      {/* Orthogonal perspective horizon lines */}
      <line x1="2" y1="12" x2="22" y2="12" strokeDasharray="2 2" strokeWidth="1" className="opacity-40" />
      <line x1="12" y1="2" x2="12" y2="22" strokeDasharray="2 2" strokeWidth="1" className="opacity-40" />
      {/* Drifting horizon reticle */}
      <g className="anim-horizon-sweep origin-center">
        <circle cx="12" cy="12" r="2.5" className="fill-accent stroke-accent" />
        <circle cx="12" cy="12" r="5" strokeWidth="0.8" className="opacity-50" />
      </g>
    </svg>
  );
}

export function DisciplinesSectionIcon({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('w-4 h-4', className)}
      aria-hidden="true"
      {...props}
    >
      {/* Triple interlocking orbital rings */}
      <g className="anim-venn-rotate origin-center">
        <circle cx="12" cy="8" r="4.5" strokeWidth="1.2" className="opacity-70" />
        <circle cx="8" cy="15" r="4.5" strokeWidth="1.2" className="opacity-70" />
        <circle cx="16" cy="15" r="4.5" strokeWidth="1.2" className="opacity-70" />
        <circle cx="12" cy="8" r="1.5" className="fill-accent stroke-none" />
      </g>
      {/* Central convergence node */}
      <circle cx="12" cy="13" r="1" className="fill-accent stroke-none" />
    </svg>
  );
}

export function CodeTerminalSectionIcon({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('w-4 h-4', className)}
      aria-hidden="true"
      {...props}
    >
      {/* Terminal window shell */}
      <rect x="2" y="4" width="20" height="16" rx="2.5" strokeWidth="1.2" className="opacity-80" />
      <line x1="2" y1="9" x2="22" y2="9" strokeWidth="1" className="opacity-30" />
      <circle cx="5" cy="6.5" r="0.75" className="fill-current opacity-50" />
      <circle cx="7.5" cy="6.5" r="0.75" className="fill-current opacity-50" />
      {/* CLI command prompt >_ */}
      <polyline points="6,13 9,15 6,17" strokeWidth="1.5" className="stroke-accent" />
      <line x1="11" y1="17" x2="15" y2="17" strokeWidth="2" className="stroke-accent anim-cursor-blink" />
    </svg>
  );
}

export function PenToolSectionIcon({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('w-4 h-4', className)}
      aria-hidden="true"
      {...props}
    >
      {/* Vector pen nib and Bézier anchor */}
      <g className="anim-pen-bob origin-center">
        <path
          d="M12 2 L19 9 L15 13 L12 10 L9 13 L5 9 Z"
          strokeWidth="1.2"
          className="stroke-accent fill-accent/10"
        />
        <line x1="12" y1="10" x2="12" y2="2" strokeWidth="1.2" />
        <circle cx="12" cy="6" r="1" className="fill-current opacity-80" />
      </g>
      {/* Bézier tangent handle line */}
      <line x1="3" y1="21" x2="21" y2="21" strokeDasharray="2 2" strokeWidth="1" className="opacity-40" />
      <circle cx="3" cy="21" r="1.5" className="stroke-accent fill-surface" />
      <circle cx="21" cy="21" r="1.5" className="stroke-accent fill-surface" />
      <path d="M3 21 C 9 15, 15 15, 21 21" strokeWidth="1.2" className="stroke-current opacity-60" />
    </svg>
  );
}

export function ApertureSectionIcon({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('w-4 h-4', className)}
      aria-hidden="true"
      {...props}
    >
      {/* Outer camera lens housing */}
      <circle cx="12" cy="12" r="9.5" strokeWidth="1.2" className="opacity-80" />
      {/* Rotating 6-blade mechanical aperture iris */}
      <g className="anim-aperture-rotate origin-center">
        <line x1="12" y1="2.5" x2="17" y2="10" strokeWidth="1.1" className="stroke-accent" />
        <line x1="20.5" y1="7.5" x2="16" y2="16" strokeWidth="1.1" className="stroke-accent" />
        <line x1="21" y1="14.5" x2="13" y2="20" strokeWidth="1.1" className="stroke-accent" />
        <line x1="13" y1="21.5" x2="7" y2="16" strokeWidth="1.1" className="stroke-accent" />
        <line x1="3.5" y1="16.5" x2="8" y2="8" strokeWidth="1.1" className="stroke-accent" />
        <line x1="4" y1="8.5" x2="12" y2="4" strokeWidth="1.1" className="stroke-accent" />
        <circle cx="12" cy="12" r="3" strokeWidth="1" className="stroke-current opacity-40" />
      </g>
    </svg>
  );
}

export function MonographSectionIcon({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('w-4 h-4', className)}
      aria-hidden="true"
      {...props}
    >
      {/* Archival monograph seal with breathing contours */}
      <rect x="3" y="3" width="18" height="18" rx="3" strokeWidth="1.2" className="opacity-70" />
      <g className="anim-contour-breathe origin-center">
        <circle cx="12" cy="12" r="6" strokeWidth="1" strokeDasharray="3 2" className="opacity-60" />
        <path d="M9 12 C 9 10.3, 10.3 9, 12 9 C 13.7 9, 15 10.3, 15 12" strokeWidth="1.4" className="stroke-accent" />
        <circle cx="12" cy="14" r="1.5" className="fill-accent stroke-none" />
      </g>
      {/* Monograph corner ticks */}
      <line x1="5" y1="5" x2="7" y2="5" strokeWidth="1.5" className="stroke-accent" />
      <line x1="5" y1="5" x2="5" y2="7" strokeWidth="1.5" className="stroke-accent" />
    </svg>
  );
}

export function CpuSkillsIcon({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('w-4 h-4', className)}
      aria-hidden="true"
      {...props}
    >
      {/* Microchip silicon package */}
      <rect x="5" y="5" width="14" height="14" rx="2" strokeWidth="1.3" className="opacity-90" />
      {/* Central pulsing core */}
      <rect x="9" y="9" width="6" height="6" rx="1" className="fill-accent/20 stroke-accent" />
      <circle cx="12" cy="12" r="1.2" className="fill-accent stroke-none anim-pulse" />
      {/* Silicon pin connectors */}
      <line x1="8" y1="2" x2="8" y2="5" strokeWidth="1.2" />
      <line x1="12" y1="2" x2="12" y2="5" strokeWidth="1.2" />
      <line x1="16" y1="2" x2="16" y2="5" strokeWidth="1.2" />
      <line x1="8" y1="19" x2="8" y2="22" strokeWidth="1.2" />
      <line x1="12" y1="19" x2="12" y2="22" strokeWidth="1.2" />
      <line x1="16" y1="19" x2="16" y2="22" strokeWidth="1.2" />
      <line x1="2" y1="8" x2="5" y2="8" strokeWidth="1.2" />
      <line x1="2" y1="12" x2="5" y2="12" strokeWidth="1.2" />
      <line x1="2" y1="16" x2="5" y2="16" strokeWidth="1.2" />
      <line x1="19" y1="8" x2="22" y2="8" strokeWidth="1.2" />
      <line x1="19" y1="12" x2="22" y2="12" strokeWidth="1.2" />
      <line x1="19" y1="16" x2="22" y2="16" strokeWidth="1.2" />
    </svg>
  );
}

export function RadioTransmissionIcon({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('w-4 h-4', className)}
      aria-hidden="true"
      {...props}
    >
      {/* Antenna mast */}
      <line x1="12" y1="14" x2="12" y2="21" strokeWidth="1.4" />
      <polygon points="12,6 9,14 15,14" strokeWidth="1.2" className="opacity-80" />
      {/* Radiating transmitter waves */}
      <path d="M8 9 C 6 11, 6 13, 8 15" strokeWidth="1.1" className="stroke-accent opacity-70" />
      <path d="M16 9 C 18 11, 18 13, 16 15" strokeWidth="1.1" className="stroke-accent opacity-70" />
      <path d="M5 6 C 2 9, 2 15, 5 18" strokeWidth="1" className="opacity-40" />
      <path d="M19 6 C 22 9, 22 15, 19 18" strokeWidth="1" className="opacity-40" />
      {/* Glowing tip emitter */}
      <circle cx="12" cy="6" r="1.5" className="fill-accent stroke-accent" />
    </svg>
  );
}
