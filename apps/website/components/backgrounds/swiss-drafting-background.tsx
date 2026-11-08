'use client';

import React from 'react';

/**
 * Swiss Drafting, Typographic Anatomy & Golden Section Geometry
 * Tailored for Section 04 (Graphic Design & Posters).
 *
 * Visual narrative:
 * Geometric vector Pen Tool icon with animated Bézier tangent handles,
 * typographic anatomy specimen (Serif glyph 'A' with baseline/cap-height guidelines),
 * CMYK print registration target marks, and golden ratio construction circles.
 *
 * Strictly adheres to the Zero-Hex Rule (using Tailwind classes & design tokens).
 */
export function SwissDraftingBackground() {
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
        <defs>
          <radialGradient id="swiss-center-fade" cx="50%" cy="50%" r="65%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="1" />
            <stop offset="70%" stopColor="currentColor" stopOpacity="0.4" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </radialGradient>
        </defs>

        <g stroke="currentColor" className="text-ink">
          {/* 1. Large Animated Vector Pen Tool Icon (Top Left / Center) */}
          <g transform="translate(140, 100)" className="anim-pen-bob">
            {/* Pen Tool Body */}
            <path
              d="M 60 10 L 95 45 L 75 65 L 60 50 L 45 65 L 25 45 Z"
              strokeWidth="1.5"
              className="stroke-accent fill-accent/10"
            />
            <line x1="60" y1="50" x2="60" y2="10" strokeWidth="1.5" className="stroke-accent" />
            <circle cx="60" cy="30" r="3" className="fill-accent stroke-none" />

            {/* Tangent Handle Arms with Anchor Node */}
            <line x1="0" y1="110" x2="120" y2="110" strokeWidth="1.2" strokeDasharray="3 3" className="stroke-accent" />
            <circle cx="0" cy="110" r="4" strokeWidth="1.5" className="stroke-accent fill-surface" />
            <circle cx="120" cy="110" r="4" strokeWidth="1.5" className="stroke-accent fill-surface" />
            <circle cx="60" cy="110" r="5" strokeWidth="2" className="stroke-accent fill-accent" />

            {/* Bézier S-Curve */}
            <path
              d="M 0 110 C 30 70, 90 150, 120 110"
              strokeWidth="1.5"
              strokeDasharray="2 4"
              className="opacity-70"
            />
            <text x="135" y="114" className="font-mono text-[9px] uppercase tracking-widest fill-accent font-bold">
              BÉZIER TANGENT // HANDLE_P1
            </text>
          </g>

          {/* 2. Typographic Anatomy Specimen: Capital 'A' (Center Right) */}
          <g transform="translate(1020, 120)" stroke="currentColor" strokeWidth="1">
            {/* Typographic Guidelines */}
            <line x1="0" y1="40" x2="260" y2="40" strokeWidth="0.8" strokeDasharray="4 4" className="opacity-40" />
            <text x="268" y="43" className="font-mono text-[8px] tracking-widest uppercase fill-current opacity-60">
              CAP-HEIGHT [72PT]
            </text>
            <line x1="0" y1="110" x2="260" y2="110" strokeWidth="0.8" strokeDasharray="4 4" className="opacity-40" />
            <text x="268" y="113" className="font-mono text-[8px] tracking-widest uppercase fill-current opacity-60">
              MEAN-LINE [X-HEIGHT]
            </text>
            <line x1="0" y1="180" x2="260" y2="180" strokeWidth="1.2" className="stroke-accent opacity-70" />
            <text x="268" y="183" className="font-mono text-[8px] tracking-widest uppercase fill-accent font-bold">
              BASELINE [0.00]
            </text>

            {/* Giant Architectural 'A' Glyph Contours */}
            <path
              d="M 60 180 L 120 40 L 140 40 L 200 180 M 85 135 L 175 135"
              strokeWidth="2"
              className="stroke-accent"
            />
            {/* Serif Foot Ticks */}
            <line x1="45" y1="180" x2="75" y2="180" strokeWidth="2" className="stroke-accent" />
            <line x1="185" y1="180" x2="215" y2="180" strokeWidth="2" className="stroke-accent" />
            <line x1="108" y1="40" x2="152" y2="40" strokeWidth="2" className="stroke-accent" />
          </g>

          {/* 3. Golden Ratio Harmonic Lissajous Wave (Floating Center) */}
          <g className="anim-lissajous-float origin-center" transform="translate(720, 450)">
            {/* Primary Golden Ratio Circle (phi = 1.618) */}
            <circle cx="0" cy="0" r="320" strokeWidth="1.2" strokeDasharray="3 6" opacity="0.6" />
            <circle cx="0" cy="0" r="197" strokeWidth="1.5" className="stroke-accent" opacity="0.7" />
            <circle cx="0" cy="0" r="122" strokeWidth="1" strokeDasharray="2 4" opacity="0.5" />
            <circle cx="0" cy="0" r="75" strokeWidth="1.2" className="stroke-accent" opacity="0.8" />
            <circle cx="0" cy="0" r="46" strokeWidth="0.8" opacity="0.4" />

            {/* Harmonic Waveform Arc */}
            <path
              d="M -300 0 C -200 -180, -100 180, 0 0 C 100 -180, 200 180, 300 0"
              strokeWidth="1.5"
              className="stroke-accent"
              opacity="0.7"
            />

            {/* 45° Construction Tangents */}
            <line x1="-240" y1="-240" x2="240" y2="240" strokeWidth="0.8" strokeDasharray="4 8" opacity="0.4" />
            <line x1="-240" y1="240" x2="240" y2="-240" strokeWidth="0.8" strokeDasharray="4 8" opacity="0.4" />
          </g>

          {/* 4. CMYK Print Registration Target Marks (All 4 Corners) */}
          {[
            [80, 80],
            [1360, 80],
            [80, 820],
            [1360, 820],
          ].map(([cx, cy], i) => (
            <g key={i} transform={`translate(${cx}, ${cy})`}>
              <circle cx="0" cy="0" r="14" strokeWidth="1" strokeDasharray="2 2" className="stroke-accent" />
              <circle cx="0" cy="0" r="7" strokeWidth="1" />
              <line x1="-20" y1="0" x2="20" y2="0" strokeWidth="1" className="stroke-accent" />
              <line x1="0" y1="-20" x2="0" y2="20" strokeWidth="1" className="stroke-accent" />
            </g>
          ))}

          {/* 5. Calibrated Millimeter Ruler Tracks (Top & Bottom) */}
          <g transform="translate(240, 24)" className="opacity-40">
            {Array.from({ length: 48 }).map((_, i) => (
              <line
                key={i}
                x1={i * 20}
                y1={0}
                x2={i * 20}
                y2={i % 5 === 0 ? 12 : 6}
                strokeWidth={i % 5 === 0 ? 1.5 : 0.8}
              />
            ))}
          </g>

          {/* 6. Technical Typographic Telemetry */}
          <text
            x="60"
            y="860"
            className="font-mono text-[11px] uppercase tracking-widest text-ink fill-current opacity-70"
          >
            Φ = 1.6180339887 · GOLDEN SECTION PROPORTIONS · SWISS TYPOGRAPHIC GRID DIN 1451
          </text>
        </g>
      </svg>
    </div>
  );
}
