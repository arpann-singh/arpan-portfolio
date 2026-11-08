'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowUpRight, Sparkles } from 'lucide-react';

function PitchBannerContent() {
  const searchParams = useSearchParams();
  const target = searchParams?.get('for') || searchParams?.get('pitch');
  const track = searchParams?.get('track');

  if (!target) return null;

  const targetName = target.replace(/[-_]/g, ' ').toUpperCase();
  const trackLabel = track
    ? track.toUpperCase()
    : 'FULL-STACK, FLUTTER & DISTRIBUTED SYSTEMS';

  return (
    <div className="relative mb-6 overflow-hidden rounded-2xl border-2 border-accent/40 bg-gradient-to-r from-accent/15 via-surface/80 to-purple-500/10 p-5 sm:p-6 shadow-xl backdrop-blur-md animate-in fade-in slide-in-from-top-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/20 border border-accent/40 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider text-accent">
              <Sparkles className="h-3 w-3" />
              <span>Bespoke Engineering Dossier</span>
            </span>
            <span className="text-xs font-mono text-ink/60">
              [ TARGET: {targetName} ]
            </span>
          </div>

          <h2 className="text-lg sm:text-xl font-bold font-sans text-ink tracking-tight">
            Tailored Systems Architecture for {targetName}
          </h2>

          <p className="text-xs sm:text-sm text-ink/80 max-w-2xl leading-relaxed">
            Curated profile spotlighting production engineering across {trackLabel}, computer vision pipelines, and high-scale real-time mobile platforms designed for {targetName}&apos;s engineering standards.
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-col items-start sm:items-end gap-2 shrink-0">
          <Link
            href={`mailto:arpans7@outlook.in?subject=${encodeURIComponent(`Engineering Discussion: Arpan Singh & ${targetName}`)}&body=${encodeURIComponent(`Hi Arpan,\n\nWe reviewed your portfolio and bespoke dossier prepared for ${targetName}. We'd love to discuss technical opportunities.\n\nBest regards,`)}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-ink text-canvas px-4 py-2 text-xs font-semibold hover:opacity-90 transition-all shadow-md active:scale-95 whitespace-nowrap"
          >
            <span>Schedule Technical Discussion</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/cv"
            className="text-[11px] font-mono text-accent hover:underline underline-offset-4"
          >
            View Verified CV ↗
          </Link>
        </div>
      </div>
    </div>
  );
}

export function PitchBanner() {
  return (
    <Suspense fallback={null}>
      <PitchBannerContent />
    </Suspense>
  );
}
