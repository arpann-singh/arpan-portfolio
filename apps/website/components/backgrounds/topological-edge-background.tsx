'use client';

import React from 'react';

/**
 * Distributed Edge Network Topology, Antenna Waves & Dispatch Flow
 * Tailored for Section 08 (Contact CTA & Contact Page).
 *
 * Visual narrative:
 * Distributed edge topology nodes (Bhilai Origin, Asia-South1 Edge, Dispatch Gateway),
 * expanding satellite transmission radio wave ripples, data packet envelope dispatch icon,
 * and real-time streaming telemetry routes.
 *
 * Strictly adheres to the Zero-Hex Rule (using Tailwind classes & design tokens).
 */
export function TopologicalEdgeBackground() {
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
          {/* Subtle Grid Dot Matrix */}
          <pattern id="topology-grid-pattern" width="60" height="60" patternUnits="userSpaceOnUse">
            <line x1="0" y1="0" x2="60" y2="0" stroke="currentColor" strokeWidth="0.5" className="text-ink opacity-30" />
            <line x1="0" y1="0" x2="0" y2="60" stroke="currentColor" strokeWidth="0.5" className="text-ink opacity-30" />
            <circle cx="0" cy="0" r="1.5" fill="currentColor" className="text-ink opacity-40" />
          </pattern>
        </defs>

        {/* 1. Underlying Cartesian Coordinate Grid */}
        <rect width="100%" height="100%" fill="url(#topology-grid-pattern)" />

        <g stroke="currentColor" className="text-ink">
          {/* 2. Antenna Transmission Radio Wave Emitter (Top Center / 720, 160) */}
          <g transform="translate(720, 160)">
            {/* Expanding Radio Waves */}
            <circle cx="0" cy="0" r="6" strokeWidth="1.5" className="stroke-accent anim-radio-wave" />
            <circle cx="0" cy="0" r="14" strokeWidth="1.2" strokeDasharray="3 3" className="stroke-accent opacity-60" />
            <circle cx="0" cy="0" r="28" strokeWidth="1" strokeDasharray="4 6" className="opacity-40" />
            <circle cx="0" cy="0" r="50" strokeWidth="0.8" strokeDasharray="6 8" className="opacity-30" />
            {/* Center Antenna Mast Node */}
            <polygon points="0,-12 -8,8 8,8" strokeWidth="1.5" className="stroke-accent fill-accent/20" />
            <line x1="0" y1="8" x2="0" y2="24" strokeWidth="2" className="stroke-accent" />
            <circle cx="0" cy="-12" r="3" className="fill-accent stroke-none" />
            <text x="18" y="-8" className="font-mono text-[9px] uppercase tracking-widest fill-accent font-bold">
              TRANSMITTER // 2.4 GHZ MESH
            </text>
          </g>

          {/* 3. Primary Distributed Topology Routes (Connecting Edge Nodes) */}
          {/* Edge Route A: Bhilai Node -> Asia-South1 Gateway */}
          <path
            d="M 280 520 L 520 280 L 720 184 L 920 280 L 1160 520"
            strokeWidth="1.5"
            strokeDasharray="6 8"
            className="opacity-40"
          />

          {/* Animated Streaming Pulse Traveling Along the Network */}
          <path
            d="M 280 520 L 520 280 L 720 184 L 920 280 L 1160 520"
            strokeWidth="2"
            className="stroke-accent anim-network-pulse"
          />

          {/* Cross Route: Client Dispatch Gateway */}
          <path
            d="M 280 520 L 720 640 L 1160 520"
            strokeWidth="1.2"
            strokeDasharray="4 4"
            className="opacity-40"
          />
          <path
            d="M 280 520 L 720 640 L 1160 520"
            strokeWidth="1.5"
            className="stroke-accent anim-network-pulse"
          />

          {/* 4. Network Edge Nodes */}
          {/* Node 1: Bhilai Origin */}
          <g transform="translate(280, 520)">
            <circle cx="0" cy="0" r="28" strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />
            <circle cx="0" cy="0" r="14" strokeWidth="1.5" className="stroke-accent fill-surface" />
            <circle cx="0" cy="0" r="4" className="fill-accent stroke-none" />
            <text x="-90" y="44" className="font-mono text-[10px] uppercase tracking-widest fill-current font-bold">
              BHILAI NODE [ORIGIN]
            </text>
            <text x="-90" y="58" className="font-mono text-[8px] uppercase tracking-wider fill-current opacity-60">
              21.19° N // 81.38° E · TLS 1.3
            </text>
          </g>

          {/* Node 2: Asia-South1 Regional Edge */}
          <g transform="translate(520, 280)">
            <circle cx="0" cy="0" r="18" strokeWidth="1" strokeDasharray="2 4" opacity="0.5" />
            <circle cx="0" cy="0" r="10" strokeWidth="1.5" className="stroke-accent fill-surface" />
            <circle cx="0" cy="0" r="3" className="fill-accent stroke-none" />
            <text x="-60" y="-24" className="font-mono text-[9px] uppercase tracking-widest fill-current">
              ASIA-SOUTH1 EDGE
            </text>
            <text x="-60" y="-12" className="font-mono text-[8px] uppercase tracking-wider fill-accent font-semibold">
              18MS PING
            </text>
          </g>

          {/* Node 3: Dispatch Gateway Core */}
          <g transform="translate(720, 640)">
            {/* Packet Envelope Icon Watermark */}
            <rect x="-32" y="-22" width="64" height="44" rx="4" strokeWidth="1.5" className="stroke-accent fill-surface" />
            <polyline points="-32,-22 0,4 32,-22" strokeWidth="1.5" className="stroke-accent" />
            <line x1="-32" y1="22" x2="-10" y2="0" strokeWidth="1" className="opacity-50" />
            <line x1="32" y1="22" x2="10" y2="0" strokeWidth="1" className="opacity-50" />
            <circle cx="0" cy="0" r="3" className="fill-accent stroke-none" />
            <text x="0" y="42" textAnchor="middle" className="font-mono text-[10px] uppercase tracking-widest fill-accent font-bold">
              DISPATCH GATEWAY [READY]
            </text>
            <text x="0" y="56" textAnchor="middle" className="font-mono text-[8px] uppercase tracking-wider fill-current opacity-70">
              OPEN FOR INTERNSHIPS &amp; ROLES
            </text>
          </g>

          {/* Node 4: Global Ingress Peer */}
          <g transform="translate(1160, 520)">
            <circle cx="0" cy="0" r="28" strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />
            <circle cx="0" cy="0" r="14" strokeWidth="1.5" className="stroke-accent fill-surface" />
            <circle cx="0" cy="0" r="4" className="fill-accent stroke-none" />
            <text x="-40" y="44" className="font-mono text-[10px] uppercase tracking-widest fill-current font-bold">
              GLOBAL ROUTER
            </text>
            <text x="-40" y="58" className="font-mono text-[8px] uppercase tracking-wider fill-current opacity-60">
              PORT 443 · FAST-PATH ROUTE
            </text>
          </g>

          {/* 5. Telemetry Readouts */}
          <text
            x="60"
            y="860"
            className="font-mono text-[11px] uppercase tracking-widest text-ink fill-current opacity-70"
          >
            TOPOLOGICAL EDGE // DISTRIBUTED TCP/IP SYNCHRONIZATION · AUTOMATED HANDSHAKE
          </text>
        </g>
      </svg>
    </div>
  );
}
