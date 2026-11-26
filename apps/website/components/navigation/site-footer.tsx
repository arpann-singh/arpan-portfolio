'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUp,
  ArrowUpRight,
  Check,
  Copy,
  Terminal,
} from 'lucide-react';
import type {
  AvailabilityStatus,
  FooterSettings,
  NavigationContent,
  SocialLink,
} from '@studio/shared-types';
import { Container } from '@/components/layout/container';
import { EditorialGrid, GridCell } from '@/components/layout/editorial-grid';
import { HairlineDivider } from '@/components/layout/hairline-divider';
import { ThemeSwitcher } from '@/components/theme/theme-switcher';
import { useStudioCli } from '@/components/cli';
import { AvailabilityBadge } from '@/components/ui/availability-badge';
import { Eyebrow } from '@/components/ui/typography';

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
  navigation,
  socialLinks,
  publicEmail,
  availability,
}: SiteFooterProps) {
  const { openCli } = useStudioCli();
  const visibleNav = navigation.items.filter((item) => item.visible);
  const visibleSocials = footer.showSocialLinks ? socialLinks.filter((link) => link.visible) : [];
  const currentYear = new Date().getUTCFullYear();

  // 1. Direct Dispatch Copy State
  const [copied, setCopied] = useState(false);
  const targetEmail = publicEmail || 'arpans7@outlook.in';

  const handleCopyEmail = () => {
    if (typeof navigator !== 'undefined') {
      navigator.clipboard.writeText(targetEmail);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  // 2. Real-Time Telemetry Chronometer (IST)
  const [liveTime, setLiveTime] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      try {
        const now = new Date();
        const formatted = new Intl.DateTimeFormat('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }).format(now);
        setLiveTime(`${formatted} IST`);
      } catch {
        setLiveTime('21:00:00 IST');
      }
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // 3. Circular 360° Scroll Progress Ring
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      if (typeof window === 'undefined') return;
      const total = document.documentElement.scrollHeight - window.innerHeight;
      if (total <= 0) {
        setScrollProgress(100);
      } else {
        const pct = Math.min(100, Math.max(0, Math.round((window.scrollY / total) * 100)));
        setScrollProgress(pct);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <footer id="footer" className="relative border-t border-hairline bg-surface text-ink transition-colors overflow-hidden">
      <Container className="relative z-1 py-16 md:py-20 space-y-12">
        {/* 1. Refined, High-Impact Editorial Closer (Spacious & Confident) */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 border-b border-hairline/60 pb-10">
          <div className="space-y-3 max-w-2xl">
            {/* Live Micro-Telemetry Pill */}
            <div className="flex flex-wrap items-center gap-2 studio-type-mono text-[10px]">
              <span className="inline-flex items-center gap-1.5 text-accent font-bold tracking-widest uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
                [ NEXT HORIZON // 2026 ]
              </span>
              <span className="text-ink-muted">·</span>
              <span className="text-ink-muted uppercase">
                Bhilai [21.19° N // 81.38° E]
              </span>
              <span className="text-ink-muted">·</span>
              <span className="text-ink-muted font-bold">
                {liveTime || '21:20 IST'}
              </span>
              <span className="text-ink-muted">·</span>
              <span className="text-emerald-500 font-semibold">
                ● 18ms Edge Ping
              </span>
            </div>

            <h2 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-ink leading-tight text-balance">
              Let&apos;s build something exceptional.
            </h2>
            <p
              data-cms-field="settings.footer.statement"
              data-cms-type="textarea"
              data-cms-title="Footer Philosophy Statement"
              data-cms-section="Footer"
              className="studio-type-body text-ink-muted max-w-xl text-pretty font-light cursor-pointer"
            >
              {footer.statement ||
                'Engineering robust digital systems, low-latency machine learning pipelines, and deterministic Swiss-grid user interfaces.'}
            </p>
          </div>

          {/* Sleek Action Capsule */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {/* 1-Line CLI Bridge Button */}
            <button
              type="button"
              onClick={openCli}
              aria-label="Launch Studio CLI Operating System (Alt+T)"
              title="Launch Studio CLI Mode (Alt+T or ~)"
              className="inline-flex items-center gap-2 rounded-full border border-hairline bg-surface/80 hover:bg-surface-elevated hover:border-ink/40 px-4 py-2.5 text-xs font-mono font-medium text-ink transition-all duration-200 cursor-pointer group"
            >
              <Terminal className="h-3.5 w-3.5 text-accent group-hover:scale-110 transition-transform" />
              <span className="text-ink-muted">arpan@studio:~$</span>
              <span className="font-semibold text-ink">cli</span>
              <kbd className="hidden sm:inline-block text-[8px] px-1 py-0.2 rounded bg-surface-elevated border border-hairline text-ink-muted">⌥T</kbd>
              <ArrowUpRight className="h-3 w-3 text-ink-muted group-hover:text-accent transition-colors" />
            </button>

            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/10 px-5 py-2.5 text-xs font-mono font-medium text-ink hover:border-accent hover:bg-accent hover:text-white transition-all duration-200"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="text-emerald-300 font-semibold">✓ Copied to clipboard</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-accent" />
                  <span>{targetEmail}</span>
                </>
              )}
            </button>

            <Link
              href="/music"
              className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface/80 px-5 py-2.5 text-xs font-mono font-medium text-ink hover:border-ink/40 hover:text-accent transition-colors"
            >
              <span>Music Universe</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-accent" />
            </Link>

            <Link
              href="/cv"
              className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface/80 px-5 py-2.5 text-xs font-mono font-medium text-ink hover:border-ink/40 hover:text-accent transition-colors"
            >
              <span>CV</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-accent" />
            </Link>
          </div>
        </div>

        {/* 2. Pure Swiss Editorial Directory Grid (Generous Negative Space) */}
        <EditorialGrid className="items-start gap-y-10">
          {/* Studio Perspective & Availability */}
          <GridCell mobile={4} tablet={8} desktop={6} className="space-y-4">
            <Eyebrow withRule>01 / Studio</Eyebrow>
            <p className="studio-type-small text-ink-muted max-w-md leading-relaxed">
              Arpan Singh is an IT undergraduate &amp; systems engineer specializing in computer vision, full-stack web platforms, and mobile apps. Open to forward-deployed engineering roles and technical collaborations.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <AvailabilityBadge status={availability.status} message={availability.message} />
              {publicEmail ? (
                <>
                  <span className="text-ink-muted/30" aria-hidden="true">·</span>
                  <a
                    href={`mailto:${publicEmail}`}
                    data-cms-field="profile.publicEmail"
                    data-cms-type="text"
                    data-cms-title="Studio Public Email"
                    data-cms-section="Profile"
                    className="studio-type-mono text-[11px] uppercase text-ink-muted hover:text-accent transition-colors cursor-pointer"
                  >
                    Direct: <span className="text-ink underline decoration-accent underline-offset-4">{publicEmail}</span>
                  </a>
                </>
              ) : null}
            </div>
          </GridCell>

          {/* Directory Index */}
          <GridCell mobile={2} tablet={4} desktop={3} className="space-y-4">
            <Eyebrow withRule>02 / Index</Eyebrow>
            <ul className="space-y-2.5 pt-0.5">
              {visibleNav.map((item) => (
                <li key={item.id}>
                  {item.target.kind === 'external' ? (
                    <a
                      href={item.target.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 studio-type-small text-ink hover:text-accent transition-colors"
                    >
                      <span>{item.label}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <Link
                      href={item.target.route}
                      className="studio-type-small text-ink hover:text-accent transition-colors"
                    >
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
              {navigation.cta ? (
                <li>
                  <Link
                    href={navigation.cta.route}
                    className="studio-type-small text-ink hover:text-accent transition-colors"
                  >
                    {navigation.cta.label}
                  </Link>
                </li>
              ) : null}
            </ul>
          </GridCell>

          {/* Elsewhere & Theme Column */}
          <GridCell mobile={2} tablet={4} desktop={3} className="space-y-6">
            {visibleSocials.length > 0 ? (
              <div className="space-y-4">
                <Eyebrow withRule>03 / Elsewhere</Eyebrow>
                <ul className="space-y-2.5 pt-0.5">
                  {visibleSocials.map((social) => (
                    <li key={social.id}>
                      <a
                        href={social.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 studio-type-small text-ink hover:text-accent transition-colors"
                      >
                        <span>{social.label}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="space-y-2 pt-1">
              <h4 className="studio-type-mono uppercase text-ink-muted text-[10px] font-bold">Appearance</h4>
              <ThemeSwitcher variant="segmented" />
            </div>
          </GridCell>
        </EditorialGrid>

        <HairlineDivider
          marks
          withScrollProgress
          withRulerTicks
          index="04"
          eyebrow="FOOTER APEX"
          coordinates="21.19° N // 81.38° E"
        />

        {/* 3. Minimalist Bottom Swiss Colophon & Circular Scroll Progress Warp Button */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 studio-type-mono uppercase text-ink-muted text-[11px]">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <span
              data-cms-field="settings.footer.copyrightName"
              data-cms-type="text"
              data-cms-title="Copyright Owner Name"
              data-cms-section="Footer"
              className="cursor-pointer"
            >
              © {currentYear} {footer.copyrightName}
            </span>
            {footer.colophon ? (
              <span
                data-cms-field="settings.footer.colophon"
                data-cms-type="text"
                data-cms-title="Colophon / Studio Note"
                data-cms-section="Footer"
                className="cursor-pointer opacity-75"
              >
                {footer.colophon}
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-5">
            <span className="hidden md:inline text-[10px] text-ink/40 font-mono">
              Next.js 16 · Turbopack · Firestore
            </span>

            {/* Circular 360° Scroll Progress Warp Button */}
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined') {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              className="group inline-flex items-center gap-2.5 rounded-full border border-hairline bg-surface/80 px-3.5 py-1.5 text-ink hover:border-accent hover:text-accent transition-all duration-200"
            >
              <div className="relative flex h-6 w-6 items-center justify-center">
                {/* Circular SVG Track */}
                <svg className="h-6 w-6 -rotate-90 transform" viewBox="0 0 36 36">
                  <circle
                    cx="18"
                    cy="18"
                    r="14"
                    className="stroke-hairline fill-none"
                    strokeWidth="2.5"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r="14"
                    className="stroke-accent fill-none transition-all duration-150"
                    strokeWidth="2.5"
                    strokeDasharray="87.96"
                    strokeDashoffset={87.96 - (scrollProgress / 100) * 87.96}
                    strokeLinecap="round"
                  />
                </svg>
                <ArrowUp className="absolute h-3 w-3 text-ink group-hover:text-accent transition-colors" />
              </div>

              <div className="text-left font-mono">
                <span className="block text-[10px] font-bold leading-none text-ink group-hover:text-accent transition-colors">
                  Top [{scrollProgress}%]
                </span>
              </div>
            </button>
          </div>
        </div>
      </Container>

      {/* Giant Architectural Ghost Watermark (Zero Layout Footprint, Faint Swiss Background Authority) */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute bottom-0 inset-x-0 overflow-hidden flex justify-center opacity-[0.035] dark:opacity-[0.045] transition-opacity"
      >
        <span className="font-display font-black text-[14vw] leading-none tracking-tighter uppercase whitespace-nowrap text-ink translate-y-[24%]">
          ARPAN SINGH // 2026
        </span>
      </div>
    </footer>
  );
}
