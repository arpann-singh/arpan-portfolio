'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUp, ArrowUpRight, Check, Copy, Terminal } from 'lucide-react';
import type {
  AvailabilityStatus,
  FooterSettings,
  NavigationContent,
  SocialLink,
} from '@studio/shared-types';
import { Container } from '@/components/layout/container';
import { ThemeSwitcher } from '@/components/theme/theme-switcher';
import { useStudioCli } from '@/components/cli';

export interface SiteFooterProps {
  footer: FooterSettings;
  navigation: NavigationContent;
  socialLinks: readonly SocialLink[];
  publicEmail: string | null;
  availability: {
    status: AvailabilityStatus;
    message: string | null;
  };
}

export function SiteFooter({
  footer,
  socialLinks,
  publicEmail,
  availability,
}: SiteFooterProps) {
  const { openCli } = useStudioCli();
  const visibleSocials = footer.showSocialLinks ? socialLinks.filter((link) => link.visible) : [];
  const currentYear = new Date().getUTCFullYear();
  const [copied, setCopied] = useState(false);
  const [liveTime, setLiveTime] = useState('');
  const [skylineShift, setSkylineShift] = useState(0);
  const targetEmail = publicEmail || 'arpans7@outlook.in';

  useEffect(() => {
    const updateClock = () => {
      try {
        setLiveTime(
          new Date().toLocaleTimeString('en-IN', {
            timeZone: 'Asia/Kolkata',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
          }) + ' IST',
        );
      } catch {
        setLiveTime('IST');
      }
    };
    updateClock();
    const id = window.setInterval(updateClock, 30000);
    return () => window.clearInterval(id);
  }, []);

  const handleCopyEmail = () => {
    if (typeof navigator !== 'undefined') {
      void navigator.clipboard.writeText(targetEmail);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  const scrollToTop = () => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const statusLabel =
    availability.status === 'available'
      ? 'Available for commissions'
      : availability.status === 'limited'
        ? 'Limited availability'
        : 'Booked';

  return (
    <footer
      id="footer"
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const norm = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
        setSkylineShift(norm * 14);
      }}
      onPointerLeave={() => setSkylineShift(0)}
      className="studio-city-footer relative border-t border-hairline text-ink overflow-hidden"
    >
      <Container className="relative z-10 pt-14 pb-8 md:pt-18 md:pb-10 space-y-12">
        {/* Engaging Top CTA Banner */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-hairline pb-10">
          <div className="space-y-2 max-w-2xl">
            <span className="editorial-script text-2xl sm:text-3xl leading-none block">
              let&apos;s build something memorable
            </span>
            <h2 className="studio-type-h1 font-bold text-ink text-balance">
              Open for select commissions &amp; collaborations.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-full bg-ink text-canvas px-6 py-3 studio-type-mono text-xs font-semibold uppercase tracking-wider hover:opacity-90 active:scale-95 transition-all"
            >
              <span>Start a Project</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>

            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex items-center gap-2 rounded-full border border-hairline bg-surface-elevated px-5 py-3 studio-type-mono text-xs uppercase text-ink hover:border-accent transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Copied Email</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-accent" />
                  <span>{targetEmail}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Middle Row: Brand + Telemetry on Left | 4 Link Columns on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8">
          <div className="lg:col-span-4 space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5 group">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-ink text-canvas font-display text-sm font-bold">
                A
              </span>
              <span className="text-lg font-bold tracking-tight text-ink group-hover:text-accent transition-colors">
                Arpan Studio
              </span>
            </Link>

            <p className="studio-type-small text-ink-muted max-w-[34ch] text-pretty">
              {footer.statement ||
                'Built for craft, clarity, and expressive systems across web, mobile, and brand identity.'}
            </p>

            {/* Live Studio Telemetry */}
            <div className="flex flex-wrap items-center gap-2 studio-type-mono text-[10px] uppercase text-ink-muted">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface/85 px-3 py-1 text-ink">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {statusLabel}
              </span>
              {liveTime ? (
                <span className="rounded-full border border-hairline bg-surface/85 px-3 py-1">
                  Bhilai · {liveTime}
                </span>
              ) : null}
            </div>

            {/* Social Icons + Interactive Controls */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {visibleSocials.map((link) => (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-hairline bg-surface/80 px-2.5 py-1 studio-type-mono text-[10px] uppercase text-ink-muted hover:text-ink hover:border-ink/40 transition-colors"
                >
                  <span>{link.label}</span>
                  <ArrowUpRight className="h-2.5 w-2.5" aria-hidden="true" />
                </a>
              ))}

              <button
                type="button"
                onClick={openCli}
                title="Launch Studio CLI Mode (Alt+T)"
                className="inline-flex items-center gap-1 rounded-full border border-hairline bg-surface/80 px-2.5 py-1 studio-type-mono text-[10px] uppercase text-ink-muted hover:text-ink transition-colors cursor-pointer"
              >
                <Terminal className="h-2.5 w-2.5 text-accent" />
                <span>CLI</span>
              </button>

              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('studio:replay-boot'))}
                className="inline-flex items-center gap-1 rounded-full border border-hairline bg-surface/80 px-2.5 py-1 studio-type-mono text-[10px] uppercase text-ink-muted hover:text-ink transition-colors cursor-pointer"
              >
                <span>↺ Replay Intro</span>
              </button>
            </div>
          </div>

          {/* 4 Navigation Columns */}
          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-8 text-sm">
            <div className="space-y-3">
              <p className="font-semibold text-ink">Studio</p>
              <ul className="space-y-2 text-ink-muted text-xs">
                <li><Link href="/work" className="hover:text-ink transition-colors">Selected Works</Link></li>
                <li><Link href="/graphic-design" className="hover:text-ink transition-colors">Graphic Design</Link></li>
                <li><Link href="/photography" className="hover:text-ink transition-colors">Photography</Link></li>
                <li><Link href="/design-system" className="hover:text-ink transition-colors">Design System</Link></li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="font-semibold text-ink">Profile</p>
              <ul className="space-y-2 text-ink-muted text-xs">
                <li><Link href="/about" className="hover:text-ink transition-colors">About Me</Link></li>
                <li><Link href="/cv" className="hover:text-ink transition-colors">Curriculum Vitae</Link></li>
                <li><Link href="/journal" className="hover:text-ink transition-colors">Journal</Link></li>
                <li><Link href="/contact" className="hover:text-ink transition-colors">Contact</Link></li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="font-semibold text-ink">Apps &amp; Audio</p>
              <ul className="space-y-2 text-ink-muted text-xs">
                <li><Link href="/arhym" className="hover:text-ink transition-colors">Arhym Player</Link></li>
                <li><Link href="/music" className="hover:text-ink transition-colors">Music Universe</Link></li>
                <li>
                  <a
                    href="https://scores.arpan.page"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-ink transition-colors"
                  >
                    <span>Scores</span>
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="font-semibold text-ink">Preferences</p>
              <div className="space-y-2.5 text-xs text-ink-muted">
                <ThemeSwitcher />
                <button
                  type="button"
                  onClick={scrollToTop}
                  className="inline-flex items-center gap-1.5 studio-type-mono text-[11px] uppercase text-ink-muted hover:text-ink transition-colors cursor-pointer"
                >
                  <span>Back to Top</span>
                  <ArrowUp className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Centered Copyright */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-ink-muted">
          <span>© {currentYear} Arpann Singh.</span>
          <span className="studio-type-mono text-[10px] uppercase tracking-widest">
            Ink-Line Edition · 2022 — 2026
          </span>
        </div>
      </Container>

      {/* Bottom Animated Black Ink-Pen City Landscape Illustration */}
      <div className="relative h-44 sm:h-52 md:h-60 w-full overflow-hidden select-none pointer-events-none">
        {/* Giant Monumental Watermark Behind City Skyline */}
        <div className="absolute inset-x-0 bottom-4 flex justify-center items-end">
          <span
            style={{ color: 'var(--city-wordmark)' }}
            className="editorial-condensed font-bold tracking-wider leading-[0.76] text-[24vw] sm:text-[18vw] md:text-[15vw]"
          >
            ARPAN
          </span>
        </div>

        {/* Hand-Drawn Black Ink-Pen City Skyline SVG with Subtle Parallax & Twinkling Windows */}
        <svg
          viewBox="0 0 1440 220"
          preserveAspectRatio="xMidYMax slice"
          aria-hidden="true"
          style={{
            color: 'var(--city-ink)',
            transform: `translateX(${skylineShift}px)`,
            transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className="absolute inset-x-0 bottom-0 h-full w-full"
          fill="none"
        >
          {/* Floating Ink Birds */}
          <g className="studio-city-birds" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="M240 48 Q248 40 256 48 Q264 40 272 48" />
            <path d="M286 34 Q292 28 298 34 Q304 28 310 34" />
            <path d="M1110 42 Q1117 34 1124 42 Q1131 34 1138 42" />
          </g>

          {/* Ink-Pen Architectural City Skyline Silhouette & Hatching */}
          <g
            className="studio-city-stroke"
            stroke="currentColor"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {/* Horizon ground line */}
            <path d="M0 206 L1440 206" strokeWidth="2" />
            <path d="M0 212 L1440 212" strokeWidth="0.9" opacity="0.45" />

            {/* Left residential & studio blocks */}
            <path d="M24 206 V142 H84 V206" />
            <path d="M36 142 V126 H72 V142" />
            <path d="M84 206 V112 H148 V206" />
            <path d="M96 112 L116 94 L136 112" />
            <path d="M148 206 V154 H210 V206" />

            {/* Suspension bridge span */}
            <path d="M210 206 V96 L220 82 L230 96 V206" />
            <path d="M390 206 V96 L400 82 L410 96 V206" />
            <path d="M220 96 Q310 156 400 96" />
            <path d="M245 112 V170 M270 124 V170 M295 130 V170 M320 130 V170 M345 124 V170 M370 112 V170" strokeWidth="1" opacity="0.7" />
            <path d="M210 170 H420" strokeWidth="1.5" />

            {/* Mid-left modernist towers */}
            <path d="M430 206 V78 H502 V206" />
            <path d="M446 78 V62 H486 V78" />
            <path d="M466 62 V38" />
            <path d="M502 206 V118 H566 V206" />
            <path d="M566 206 V58 H634 V206" />
            <path d="M582 58 L600 28 L618 58" />

            {/* Center domed & stepped civic landmark */}
            <path d="M644 206 V134 H768 V206" />
            <path d="M668 134 C668 92 744 92 744 134" />
            <path d="M706 102 V80" />
            <path d="M662 150 V192 M684 150 V192 M706 150 V192 M728 150 V192 M750 150 V192" strokeWidth="1.1" />

            {/* Right high-rise financial & creative district */}
            <path d="M778 206 V68 H846 V206" />
            <path d="M792 68 V50 H832 V68" />
            <path d="M846 206 V104 H912 V206" />
            <path d="M912 206 V44 H982 V206" />
            <path d="M947 44 V18" />
            <path d="M982 206 V92 H1054 V206" />
            <path d="M1054 206 V128 H1130 V206" />

            {/* Right clocktower & arched viaduct */}
            <path d="M1138 206 V72 H1188 V206" />
            <path d="M1138 72 L1163 36 L1188 72" />
            <circle cx="1163" cy="98" r="10" />
            <path d="M1163 92 V98 L1168 101" strokeWidth="1.2" />

            {/* Far right townhouses & trees */}
            <path d="M1188 206 V148 H1262 V206" />
            <path d="M1262 206 V124 H1338 V206" />
            <path d="M1338 206 V158 H1416 V206" />

            {/* Fine pen cross-hatching lines on facades */}
            <path
              d="M442 96 H490 M442 114 H490 M442 132 H490 M578 78 H622 M578 96 H622 M790 88 H834 M790 106 H834 M926 66 H968 M926 84 H968 M926 102 H968"
              strokeWidth="1"
              opacity="0.55"
            />
          </g>

          {/* Subtle Animated Ink Window Lights */}
          <g fill="currentColor">
            <rect className="studio-city-window" x="102" y="130" width="8" height="10" />
            <rect className="studio-city-window-alt" x="122" y="150" width="8" height="10" />
            <rect className="studio-city-window" x="452" y="150" width="8" height="12" />
            <rect className="studio-city-window-alt" x="472" y="170" width="8" height="12" />
            <rect className="studio-city-window" x="584" y="114" width="8" height="12" />
            <rect className="studio-city-window-alt" x="606" y="136" width="8" height="12" />
            <rect className="studio-city-window" x="798" y="124" width="8" height="12" />
            <rect className="studio-city-window-alt" x="818" y="146" width="8" height="12" />
            <rect className="studio-city-window" x="932" y="122" width="8" height="12" />
            <rect className="studio-city-window-alt" x="954" y="144" width="8" height="12" />
            <rect className="studio-city-window" x="1282" y="146" width="8" height="10" />
            <rect className="studio-city-window-alt" x="1304" y="166" width="8" height="10" />
          </g>
        </svg>
      </div>
    </footer>
  );
}
