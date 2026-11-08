import type { SVGProps } from 'react';
import { cn } from '@/lib/cn';

/**
 * PerspectiveGridBackground
 * Section: Studio Perspective (introduction)
 *
 * Visual narrative:
 * 3D orthogonal perspective grid converging to a horizon vanishing point,
 * rotating celestial astrolabe ring with angle degree ticks,
 * drifting coordinate reticle, and architectural perspective telemetry.
 *
 * Strictly adheres to the Zero-Hex Rule (using Tailwind classes & design tokens).
 */
export function PerspectiveGridBackground({ className, ...props }: SVGProps<SVGSVGElement>) {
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
        <radialGradient id="studioPerspectiveFade" cx="50%" cy="30%" r="65%">
          <stop offset="0%" stopColor="currentColor" stopOpacity="1" />
          <stop offset="60%" stopColor="currentColor" stopOpacity="0.5" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g mask="url(#studioPerspectiveFadeMask)" stroke="currentColor">
        <mask id="studioPerspectiveFadeMask">
          <rect width="1440" height="900" fill="url(#studioPerspectiveFade)" />
        </mask>

        {/* Horizon Baseline */}
        <line x1="0" y1="260" x2="1440" y2="260" strokeWidth="1" strokeDasharray="4 4" className="opacity-60" />
        <line x1="0" y1="261" x2="1440" y2="261" strokeWidth="0.5" className="opacity-30" />

        {/* Perspective Ray Lines converging from canvas bottom to Vanishing Point (720, 260) */}
        <line x1="720" y1="260" x2="-200" y2="900" strokeWidth="0.8" className="opacity-40" />
        <line x1="720" y1="260" x2="40" y2="900" strokeWidth="0.8" className="opacity-50" />
        <line x1="720" y1="260" x2="280" y2="900" strokeWidth="0.8" className="opacity-50" />
        <line x1="720" y1="260" x2="520" y2="900" strokeWidth="0.8" className="opacity-50" />
        <line x1="720" y1="260" x2="720" y2="900" strokeWidth="1" className="stroke-accent opacity-60" />
        <line x1="720" y1="260" x2="920" y2="900" strokeWidth="0.8" className="opacity-50" />
        <line x1="720" y1="260" x2="1160" y2="900" strokeWidth="0.8" className="opacity-50" />
        <line x1="720" y1="260" x2="1400" y2="900" strokeWidth="0.8" className="opacity-50" />
        <line x1="720" y1="260" x2="1640" y2="900" strokeWidth="0.8" className="opacity-40" />

        {/* Transverse Ground Plane Lines (logarithmic depth spacing) */}
        <line x1="120" y1="280" x2="1320" y2="280" strokeWidth="0.5" className="opacity-30" />
        <line x1="80" y1="310" x2="1360" y2="310" strokeWidth="0.6" className="opacity-35" />
        <line x1="40" y1="355" x2="1400" y2="355" strokeWidth="0.7" className="opacity-40" />
        <line x1="0" y1="420" x2="1440" y2="420" strokeWidth="0.8" className="opacity-45" />
        <line x1="0" y1="510" x2="1440" y2="510" strokeWidth="0.9" className="opacity-50" />
        <line x1="0" y1="640" x2="1440" y2="640" strokeWidth="1" className="opacity-60" />
        <line x1="0" y1="810" x2="1440" y2="810" strokeWidth="1.2" className="opacity-70" />

        {/* Vanishing Point Astrolabe / Coordinate Azimuth Ring */}
        <g transform="translate(720, 260)" className="anim-aperture-rotate origin-[720px_260px]">
          <circle cx="0" cy="0" r="140" strokeWidth="1" strokeDasharray="6 6" className="opacity-50" />
          <circle cx="0" cy="0" r="180" strokeWidth="0.7" className="opacity-30" />
          <circle cx="0" cy="0" r="220" strokeWidth="1.2" strokeDasharray="3 9" className="stroke-accent opacity-50" />
          {/* Degree ticks */}
          <line x1="0" y1="-140" x2="0" y2="-130" strokeWidth="1.5" />
          <line x1="140" y1="0" x2="130" y2="0" strokeWidth="1.5" />
          <line x1="0" y1="140" x2="0" y2="130" strokeWidth="1.5" />
          <line x1="-140" y1="0" x2="-130" y2="0" strokeWidth="1.5" />
        </g>

        {/* Drifting Horizon Reticle Crosshair */}
        <g transform="translate(720, 260)" className="anim-horizon-sweep">
          <circle cx="0" cy="0" r="8" strokeWidth="1.5" className="stroke-accent" />
          <circle cx="0" cy="0" r="2" className="fill-accent stroke-none" />
          <line x1="-24" y1="0" x2="24" y2="0" strokeWidth="1.2" className="stroke-accent" />
          <line x1="0" y1="-24" x2="0" y2="24" strokeWidth="1.2" className="stroke-accent" />
        </g>

        {/* Giant Architectural Perspective Icon (Watermark) */}
        <g transform="translate(180, 120)" className="opacity-40">
          <polygon points="40,10 70,35 40,60 10,35" strokeWidth="1.5" className="stroke-accent" />
          <line x1="40" y1="10" x2="40" y2="60" strokeDasharray="2 2" strokeWidth="1" />
          <line x1="10" y1="35" x2="70" y2="35" strokeDasharray="2 2" strokeWidth="1" />
          <text
            x="85"
            y="38"
            className="font-mono text-[10px] tracking-widest uppercase fill-current opacity-70"
          >
            SYS // PERSPECTIVE_VANISHING_POINT · Θ: 45.00°
          </text>
        </g>

        {/* Engineering Coordinate Telemetry */}
        <text
          x="60"
          y="840"
          className="font-mono text-[11px] tracking-widest uppercase fill-current opacity-60"
        >
          [VP // 720.0, 260.0] · AZIMUTH: 180° · ORTHOGONAL PROJECTION · ISO 10209
        </text>
        <text
          x="1080"
          y="840"
          className="font-mono text-[11px] tracking-widest uppercase fill-current opacity-60"
        >
          FIELD OF VIEW: 94.6° · FOCAL PLANE: ∞
        </text>
      </g>
    </svg>
  );
}
