'use client';

import React from 'react';

/**
 * Computer Vision LiDAR, Code & Spatial Depth Mesh
 * Tailored for Section 03 (Selected Works & Software Engineering).
 *
 * Visual narrative:
 * 3D wireframe bounding cube, scanning LiDAR laser sweep line,
 * animated CLI terminal watermark with blinking cursor, Git commit branching graph,
 * and code syntax tags (<Interface />, async fn, tensor tensors).
 *
 * Strictly adheres to the Zero-Hex Rule (using Tailwind classes & design tokens).
 */
export function LidarMeshBackground() {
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
          {/* Laser Scanning Gradient */}
          <linearGradient id="lidar-laser-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--studio-color-accent)" stopOpacity="0" />
            <stop offset="30%" stopColor="var(--studio-color-accent)" stopOpacity="0.9" />
            <stop offset="70%" stopColor="var(--studio-color-accent)" stopOpacity="0.9" />
            <stop offset="100%" stopColor="var(--studio-color-accent)" stopOpacity="0" />
          </linearGradient>

          {/* Perspective Grid Pattern */}
          <pattern id="lidar-grid-dots" width="48" height="48" patternUnits="userSpaceOnUse">
            <circle cx="24" cy="24" r="1" fill="currentColor" className="text-ink" />
          </pattern>
        </defs>

        {/* 1. Subtle Dot Matrix Background */}
        <rect width="100%" height="100%" fill="url(#lidar-grid-dots)" />

        {/* 2. Giant Animated Terminal & Code Watermark (Top Left / Center) */}
        <g transform="translate(100, 80)" stroke="currentColor" className="text-ink" strokeWidth="1">
          {/* Terminal Window Header */}
          <rect x="0" y="0" width="340" height="130" rx="6" strokeWidth="1.2" className="opacity-60" />
          <line x1="0" y1="28" x2="340" y2="28" strokeWidth="1" className="opacity-40" />
          <circle cx="16" cy="14" r="3.5" className="fill-current opacity-40 stroke-none" />
          <circle cx="28" cy="14" r="3.5" className="fill-current opacity-40 stroke-none" />
          <circle cx="40" cy="14" r="3.5" className="fill-current opacity-40 stroke-none" />
          <text x="60" y="18" className="font-mono text-[9px] uppercase tracking-widest fill-current opacity-60">
            terminal // arpan@studio:~/engine
          </text>

          {/* Terminal Commands */}
          <text x="16" y="52" className="font-mono text-[10px] fill-current opacity-70">
            &gt; pnpm build --filter=@studio/core
          </text>
          <text x="16" y="72" className="font-mono text-[10px] fill-accent font-semibold">
            \u2713 neural_stream.ts [tensor optimized]
          </text>
          <text x="16" y="94" className="font-mono text-[10px] fill-current opacity-80">
            &gt; git commit -m &quot;feat: spatial-mesh&quot;
          </text>
          <rect
            x="248"
            y="84"
            width="8"
            height="12"
            className="fill-accent stroke-none anim-cursor-blink"
          />
        </g>

        {/* 3. Git Branch Graph (Center Floating) */}
        <g transform="translate(520, 100)" stroke="currentColor" className="text-ink" strokeWidth="1.2">
          {/* Main branch line */}
          <line x1="0" y1="40" x2="260" y2="40" strokeWidth="1.5" className="stroke-accent opacity-60" />
          {/* Feature branch arc */}
          <path d="M 60 40 C 90 40, 110 80, 140 80 L 200 80 C 230 80, 240 40, 260 40" strokeWidth="1.2" strokeDasharray="3 3" className="opacity-50" />
          {/* Commit Nodes */}
          <circle cx="20" cy="40" r="4" className="fill-accent stroke-none" />
          <circle cx="60" cy="40" r="5" strokeWidth="1.5" className="stroke-accent fill-surface" />
          <circle cx="140" cy="80" r="4" className="fill-current stroke-none opacity-80" />
          <circle cx="200" cy="80" r="4" className="fill-current stroke-none opacity-80" />
          <circle cx="260" cy="40" r="5" strokeWidth="1.5" className="stroke-accent fill-surface" />
          <text x="275" y="44" className="font-mono text-[9px] uppercase tracking-wider fill-accent font-bold">
            HEAD -&gt; MAIN
          </text>
        </g>

        {/* 4. 3D Isometric Bounding Wireframe (Top Right Anchor) */}
        <g transform="translate(1040, 80)" stroke="currentColor" className="text-ink" strokeWidth="1">
          {/* Outer Cube Wireframe */}
          <path d="M 180 20 L 320 90 L 320 250 L 180 320 L 40 250 L 40 90 Z" />
          <path d="M 180 20 L 180 180 L 40 90" />
          <path d="M 180 180 L 320 90" />
          <path d="M 180 180 L 180 320" />

          {/* Internal Volumetric Tensor Slices */}
          <path d="M 110 55 L 250 125 L 250 215 L 110 145 Z" strokeDasharray="3 3" opacity="0.6" />
          <circle cx="180" cy="180" r="4" fill="var(--studio-color-accent)" className="animate-ping" opacity="0.5" />
          <circle cx="180" cy="180" r="2.5" fill="var(--studio-color-accent)" />
          
          {/* Bounding Box Tensor Tag */}
          <text x="45" y="80" className="font-mono text-[9px] uppercase tracking-widest text-ink fill-current">
            [TENSOR // CV-3D]
          </text>
          <text x="230" y="270" className="font-mono text-[9px] uppercase tracking-widest text-ink fill-current">
            CONF: 0.984
          </text>
        </g>

        {/* 5. Delaunay Spatial Triangulation Mesh (Bottom Left) */}
        <g transform="translate(60, 480)" stroke="currentColor" className="text-ink" strokeWidth="0.8">
          <polygon points="40,240 180,140 280,260" strokeDasharray="4 4" />
          <polygon points="180,140 320,60 420,180" />
          <polygon points="180,140 280,260 420,180" />
          <polygon points="420,180 560,110 500,270" strokeDasharray="4 4" />
          <polygon points="280,260 420,180 500,270" />

          {/* Mesh Nodes */}
          {[
            [40, 240],
            [180, 140],
            [280, 260],
            [320, 60],
            [420, 180],
            [560, 110],
            [500, 270],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="2.5" fill="var(--studio-color-accent)" />
          ))}

          <text x="50" y="260" className="font-mono text-[8px] uppercase tracking-widest text-ink fill-current">
            PT_CLOUD // LOC: [21.19, 81.38]
          </text>
        </g>

        {/* 6. Code Syntax Telemetry Badges */}
        <g transform="translate(940, 680)" className="opacity-60">
          <rect x="0" y="0" width="220" height="60" rx="3" stroke="currentColor" strokeWidth="1" strokeDasharray="2 3" />
          <text x="14" y="22" className="font-mono text-[9px] tracking-wider fill-accent font-bold">
            &lt;NeuralTelemetryStream /&gt;
          </text>
          <text x="14" y="38" className="font-mono text-[8px] tracking-widest fill-current uppercase opacity-70">
            ASYNC // BUFFER: 1024 FRAMES
          </text>
          <text x="14" y="50" className="font-mono text-[8px] tracking-widest fill-current uppercase opacity-70">
            LATENCY: 4.2MS · ZERO ALLOC
          </text>
        </g>

        {/* 7. Tracking Corner Crosshairs */}
        <g stroke="currentColor" className="text-accent" strokeWidth="1.5">
          <path d="M 500 120 L 520 120 M 510 110 L 510 130" />
          <circle cx="510" cy="120" r="14" strokeDasharray="2 4" strokeWidth="0.8" />

          <path d="M 860 620 L 880 620 M 870 610 L 870 630" />
          <circle cx="870" cy="620" r="14" strokeDasharray="2 4" strokeWidth="0.8" />
        </g>

        {/* 8. Animated LiDAR Laser Scanning Sweep Line */}
        <g className="anim-lidar-scan">
          <line
            x1="0"
            y1="300"
            x2="1440"
            y2="300"
            stroke="url(#lidar-laser-grad)"
            strokeWidth="1.5"
          />
          <rect
            x="720"
            y="298"
            width="60"
            height="4"
            fill="var(--studio-color-accent)"
            opacity="0.8"
          />
        </g>
      </svg>
    </div>
  );
}
