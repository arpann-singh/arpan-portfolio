import type { SVGProps } from 'react';
import { cn } from '@/lib/cn';

/**
 * IntegratedCircuitBackground
 * Section: Capabilities & Tools (skills)
 *
 * Visual narrative:
 * Silicon microchip package, orthogonal printed circuit board (PCB) trace buses,
 * pulsing electrical logic pulses (stroke-dashoffset stream), memory address hex banks,
 * and hardware instrument telemetry.
 *
 * Strictly adheres to the Zero-Hex Rule (using Tailwind classes & design tokens).
 */
export function IntegratedCircuitBackground({ className, ...props }: SVGProps<SVGSVGElement>) {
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
        <radialGradient id="studioCircuitFade" cx="50%" cy="50%" r="70%">
          <stop offset="0%" stopColor="currentColor" stopOpacity="1" />
          <stop offset="65%" stopColor="currentColor" stopOpacity="0.5" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g mask="url(#studioCircuitFadeMask)" stroke="currentColor">
        <mask id="studioCircuitFadeMask">
          <rect width="1440" height="900" fill="url(#studioCircuitFade)" />
        </mask>

        {/* Central Silicon CPU Package (Center at 720, 450) */}
        <g transform="translate(720, 450)">
          {/* Silicon Outer Substrate */}
          <rect
            x="-140"
            y="-140"
            width="280"
            height="280"
            rx="12"
            strokeWidth="1.5"
            className="stroke-current opacity-70"
          />
          <rect
            x="-120"
            y="-120"
            width="240"
            height="240"
            rx="8"
            strokeWidth="1"
            className="stroke-accent opacity-50"
          />

          {/* Central Die Core */}
          <rect
            x="-60"
            y="-60"
            width="120"
            height="120"
            rx="4"
            strokeWidth="1.5"
            className="stroke-accent fill-accent/5"
          />
          <circle cx="0" cy="0" r="16" strokeWidth="1.2" className="stroke-accent anim-pulse" />
          <circle cx="0" cy="0" r="4" className="fill-accent stroke-none" />

          {/* Chip Orientation Pin 1 Marker */}
          <circle cx="-100" cy="-100" r="6" className="fill-accent stroke-none opacity-80" />

          {/* Central Core Telemetry */}
          <text
            x="0"
            y="-22"
            textAnchor="middle"
            className="font-mono text-[9px] tracking-widest uppercase fill-accent font-bold"
          >
            TENSOR-CORE V4
          </text>
          <text
            x="0"
            y="32"
            textAnchor="middle"
            className="font-mono text-[8px] tracking-wider uppercase fill-current opacity-60"
          >
            64-BIT / 3.8 GHZ
          </text>

          {/* Top Pin Array */}
          {[-90, -60, -30, 0, 30, 60, 90].map((x) => (
            <g key={`top-${x}`}>
              <line x1={x} y1="-140" x2={x} y2="-170" strokeWidth="1.2" className="opacity-60" />
              <circle cx={x} cy="-170" r="2.5" className="fill-current stroke-none opacity-60" />
            </g>
          ))}

          {/* Bottom Pin Array */}
          {[-90, -60, -30, 0, 30, 60, 90].map((x) => (
            <g key={`bottom-${x}`}>
              <line x1={x} y1="140" x2={x} y2="170" strokeWidth="1.2" className="opacity-60" />
              <circle cx={x} cy="170" r="2.5" className="fill-current stroke-none opacity-60" />
            </g>
          ))}

          {/* Left Pin Array */}
          {[-90, -60, -30, 0, 30, 60, 90].map((y) => (
            <g key={`left-${y}`}>
              <line x1="-140" y1={y} x2="-170" y2={y} strokeWidth="1.2" className="opacity-60" />
              <circle cx="-170" cy={y} r="2.5" className="fill-current stroke-none opacity-60" />
            </g>
          ))}

          {/* Right Pin Array */}
          {[-90, -60, -30, 0, 30, 60, 90].map((y) => (
            <g key={`right-${y}`}>
              <line x1="140" y1={y} x2="170" y2={y} strokeWidth="1.2" className="opacity-60" />
              <circle cx="170" cy={y} r="2.5" className="fill-current stroke-none opacity-60" />
            </g>
          ))}
        </g>

        {/* Orthogonal PCB Bus Lines with Pulsing Data Streams */}
        {/* Left Bus Route */}
        <path
          d="M 550 450 L 320 450 L 260 380 L 80 380"
          strokeWidth="1.5"
          className="stroke-accent anim-circuit-pulse"
        />
        <path
          d="M 550 420 L 340 420 L 280 350 L 80 350"
          strokeWidth="1"
          strokeDasharray="4 6"
          className="opacity-40"
        />
        <path
          d="M 550 480 L 340 480 L 280 550 L 80 550"
          strokeWidth="1.5"
          className="stroke-accent anim-circuit-pulse"
        />

        {/* Right Bus Route */}
        <path
          d="M 890 450 L 1120 450 L 1180 380 L 1360 380"
          strokeWidth="1.5"
          className="stroke-accent anim-circuit-pulse"
        />
        <path
          d="M 890 420 L 1100 420 L 1160 350 L 1360 350"
          strokeWidth="1"
          strokeDasharray="4 6"
          className="opacity-40"
        />
        <path
          d="M 890 480 L 1100 480 L 1160 550 L 1360 550"
          strokeWidth="1.5"
          className="stroke-accent anim-circuit-pulse"
        />

        {/* Top & Bottom Bus Lines */}
        <path
          d="M 720 280 L 720 120 L 840 60 L 1100 60"
          strokeWidth="1.5"
          className="stroke-accent anim-circuit-pulse"
        />
        <path
          d="M 720 620 L 720 780 L 600 840 L 340 840"
          strokeWidth="1.5"
          className="stroke-accent anim-circuit-pulse"
        />

        {/* Hex Memory Address Registers (Left & Right Flanks) */}
        <g transform="translate(80, 280)" className="opacity-50">
          <text x="0" y="0" className="font-mono text-[10px] tracking-widest uppercase fill-current">
            MEM_REG [0x00FF]: 11001010
          </text>
          <text x="0" y="16" className="font-mono text-[10px] tracking-widest uppercase fill-current">
            MEM_REG [0x01A0]: 00101101
          </text>
          <text x="0" y="32" className="font-mono text-[10px] tracking-widest uppercase fill-accent">
            BUS_CLK: 33.33 MHZ · I/O: ACTIVE
          </text>
        </g>

        <g transform="translate(1180, 720)" className="opacity-50">
          <text x="0" y="0" className="font-mono text-[10px] tracking-widest uppercase fill-current">
            LOGIC_GATE // ARRAY: 0x4B
          </text>
          <text x="0" y="16" className="font-mono text-[10px] tracking-widest uppercase fill-current">
            PIPELINE STATUS: NOMINAL
          </text>
          <text x="0" y="32" className="font-mono text-[10px] tracking-widest uppercase fill-accent">
            THROUGHPUT: 12.8 GB/S
          </text>
        </g>

        {/* Bottom Technical Readout */}
        <text
          x="60"
          y="840"
          className="font-mono text-[11px] tracking-widest uppercase fill-current opacity-60"
        >
          [INSTRUMENTS // SILICON ARCHITECTURE] · HARDWARE / SYSTEM BUS REGISTER MAP · REV 4.2
        </text>
      </g>
    </svg>
  );
}
