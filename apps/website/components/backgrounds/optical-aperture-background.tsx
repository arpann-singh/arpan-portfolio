'use client';

import React from 'react';

const APERTURE_BLADES = [0, 45, 90, 135, 180, 225, 270, 315].map((angle) => ({
  x1: Number((Math.cos((angle * Math.PI) / 180) * 45).toFixed(2)),
  y1: Number((Math.sin((angle * Math.PI) / 180) * 45).toFixed(2)),
  x2: Number((Math.cos(((angle + 55) * Math.PI) / 180) * 140).toFixed(2)),
  y2: Number((Math.sin(((angle + 55) * Math.PI) / 180) * 140).toFixed(2)),
}));

/**
 * Optical Lens Rings, Viewfinder Focus Reticle & 8-Blade Mechanical Aperture
 * Tailored for Section 05 (Photography & Observational Studies).
 *
 * Visual narrative:
 * Concentric prime lens barrel rings, rotating 8-blade mechanical aperture iris,
 * camera rangefinder viewfinder frame with autofocus target brackets [ + ],
 * 35mm film negative spool perforations, and exposure triangle telemetry.
 *
 * Strictly adheres to the Zero-Hex Rule (using Tailwind classes & design tokens).
 */
export function OpticalApertureBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 z-0 overflow-hidden opacity-[0.06] sm:opacity-[0.08] dark:opacity-[0.09] transition-opacity duration-1000"
    >
      <svg
        className="h-full w-full"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <g stroke="currentColor" className="text-ink">
          {/* 1. Large Camera Viewfinder Reticle & Rangefinder Frame (Center Anchor) */}
          <g transform="translate(720, 450)" strokeWidth="1">
            {/* Viewfinder Outer Frame Brackets [  ] */}
            <path d="M -240 -160 L -280 -160 L -280 -120" strokeWidth="2" className="stroke-accent" />
            <path d="M 240 -160 L 280 -160 L 280 -120" strokeWidth="2" className="stroke-accent" />
            <path d="M -240 160 L -280 160 L -280 120" strokeWidth="2" className="stroke-accent" />
            <path d="M 240 160 L 280 160 L 280 120" strokeWidth="2" className="stroke-accent" />

            {/* Center Autofocus Reticle [ + ] */}
            <circle cx="0" cy="0" r="28" strokeWidth="1.2" strokeDasharray="3 3" className="stroke-accent" />
            <line x1="-12" y1="0" x2="12" y2="0" strokeWidth="1.5" className="stroke-accent" />
            <line x1="0" y1="-12" x2="0" y2="12" strokeWidth="1.5" className="stroke-accent" />
            <circle cx="0" cy="0" r="2" className="fill-accent stroke-none" />

            {/* Viewfinder Telemetry Readouts */}
            <text x="-260" y="-175" className="font-mono text-[9px] uppercase tracking-widest fill-accent font-bold">
              [AF-C // WIDE] · EYE-TRACKING: ACTIVE
            </text>
            <text x="140" y="-175" className="font-mono text-[9px] uppercase tracking-widest fill-current opacity-70">
              1/250S · F/1.4 · ISO 400
            </text>
            <text x="-260" y="185" className="font-mono text-[9px] uppercase tracking-widest fill-current opacity-70">
              EXP COMP: +0.3 EV · RAW [UNCOMPRESSED]
            </text>
          </g>

          {/* 2. Concentric Lens Barrel Rings (Right Offset Anchor) */}
          <g transform="translate(1180, 450)">
            {/* Outermost Lens Barrel */}
            <circle cx="0" cy="0" r="420" strokeWidth="1" strokeDasharray="6 6" opacity="0.4" />
            <circle cx="0" cy="0" r="360" strokeWidth="1.5" className="stroke-accent" opacity="0.6" />
            <circle cx="0" cy="0" r="280" strokeWidth="0.8" opacity="0.3" />
            <circle cx="0" cy="0" r="210" strokeWidth="1.2" strokeDasharray="2 4" opacity="0.5" />
            <circle cx="0" cy="0" r="140" strokeWidth="1.5" className="stroke-accent" opacity="0.7" />
            <circle cx="0" cy="0" r="80" strokeWidth="0.8" opacity="0.4" />

            {/* Rotating 8-Blade Mechanical Aperture Iris */}
            <g className="anim-aperture-rotate origin-center">
              {APERTURE_BLADES.map((blade, i) => (
                <line
                  key={i}
                  x1={blade.x1}
                  y1={blade.y1}
                  x2={blade.x2}
                  y2={blade.y2}
                  strokeWidth="1.5"
                  className="stroke-accent"
                  opacity="0.8"
                />
              ))}
            </g>

            {/* Lens Engraving Technical Text */}
            <text
              x="-180"
              y="-10"
              className="font-mono text-[10px] uppercase tracking-widest text-ink fill-current opacity-70"
            >
              SONY FE 35MM F1.4 GM · Ø67MM
            </text>
            <text
              x="-180"
              y="15"
              className="font-mono text-[9px] uppercase tracking-wider text-ink fill-current opacity-60"
            >
              NANO AR COATING II · 0.27M / 0.89FT
            </text>
          </g>

          {/* 3. 35mm Analog Film Negative Sprocket Track (Left Edge) */}
          <g transform="translate(60, 40)" className="opacity-50">
            {/* Film Edge Rails */}
            <line x1="0" y1="0" x2="0" y2="820" strokeWidth="1.5" />
            <line x1="56" y1="0" x2="56" y2="820" strokeWidth="1.5" />

            {/* Sprocket Perforation Holes */}
            {Array.from({ length: 22 }).map((_, i) => (
              <g key={i} transform={`translate(16, ${i * 38})`}>
                <rect x="0" y="0" width="24" height="18" rx="3" strokeWidth="1.2" className="stroke-accent" />
                {i % 4 === 0 && (
                  <text
                    x="-10"
                    y="13"
                    className="font-mono text-[8px] uppercase tracking-widest fill-current opacity-80"
                  >
                    {String(Math.floor(i / 2) + 1).padStart(2, '0')}A
                  </text>
                )}
              </g>
            ))}
          </g>

          {/* 4. Bottom Photometric Telemetry */}
          <text
            x="140"
            y="860"
            className="font-mono text-[11px] uppercase tracking-widest text-ink fill-current opacity-70"
          >
            35MM FULL FRAME OBSERVATIONAL SPECIMEN · 7000K ILLUMINANT D65 · LINEAR OPTICAL SCALE
          </text>
        </g>
      </svg>
    </div>
  );
}
