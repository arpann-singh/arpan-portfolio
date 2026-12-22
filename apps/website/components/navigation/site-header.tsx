'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowUpRight,
  Briefcase,
  Camera,
  Disc3,
  FileText,
  Globe,
  Headphones,
  Home,
  LayoutGrid,
  LogIn,
  Mail,
  Palette,
  Sparkles,
  Terminal,
  Trophy,
  User,
  X,
} from 'lucide-react';
import type { AvailabilityStatus, NavItem, NavigationContent } from '@studio/shared-types';
import { Container } from '@/components/layout/container';
import { ThemeSwitcher } from '@/components/theme/theme-switcher';
import { useStudioCli } from '@/components/cli';
import { useGlobalMusicPlayer } from '@/components/music/global-music-player-context';
import { StealthAdminPortal } from '@/components/navigation/stealth-admin-portal';
import { cn } from '@/lib/cn';

export interface SiteHeaderProps {
  siteName: string;
  navigation: NavigationContent;
  availability: {
    status: AvailabilityStatus;
    message: string | null;
  };
}

function ArhymNavIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="24 32 60 44"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M51.02,34.94C50.55,35.1 49.68,35.72 49.13,36.39C48.5,37.4 45.87,42.89 44.3,45.82C42.97,47.93 41.44,49.79 39.86,51.02C38.69,51.4 37.7,50.83 37.24,49.51C37.22,47.87 37.36,45.91 37.06,44.78C36.5,44.36 35.7,44.41 34.69,45.25C33.39,47.74 31.68,50.45 30.1,52.06C28.49,53.15 27.72,54.05 27.91,54.8C28.57,55.36 29.68,56.84 30.08,58.78C30.05,60.7 29.94,62.32 30.49,63.51C31.25,63.68 32.01,63.34 33.17,61.8C34.34,59.53 35.7,57.52 37.11,56.54C38.25,56.58 39.23,57.45 39.9,59.06C40.25,61.9 40.07,66.36 39.66,69.94C39.66,71.83 40.33,72.64 41.56,72.84C42.57,72.48 43.58,71.45 44.5,69.94C46.31,66.01 48.17,62.47 49.65,60.1C50.79,58.68 51.85,57.73 53.01,57.3C54.14,57.7 54.95,59.42 55.17,63.32C54.92,67.27 54.58,70.6 54.77,72.11C55.35,72.87 56.25,73.09 57.26,72.82C58.3,71.96 59.19,70.79 60.31,68.52C62.27,64.36 63.79,61.61 65.86,58.68C67.39,57.16 68.61,56.44 69.56,56.37C70.4,56.89 70.85,58.4 70.6,61.71C70.72,62.78 71.17,63.34 72.21,63.45C73.25,62.58 74.86,59.68 76.06,57.74C77.21,56.29 78.55,55.03 80.12,53.67C80.31,53.07 79.95,52.16 78.93,51.26C78.32,50.35 77.91,49.03 77.9,48.37C77.93,45.63 77.79,44.7 77.03,44C76.18,44.08 75.46,44.67 74.92,45.53C73.56,48.31 72.59,49.89 71.26,50.86C70.06,50.8 69.17,49.96 68.5,48.37C68.08,46.34 67.98,42.79 68.29,37.68C68.14,36.07 67.46,35.18 66.72,34.96C65.73,35.07 64.64,35.79 63.58,37.3C61.79,41.18 59.76,45.25 57.48,48.75C56.35,49.83 55.28,50.27 54.33,50.11C53.64,49.3 53.15,47.8 52.87,42.79C53.18,38.55 53.2,36.14 52.44,35.14C51.78,34.9 51.23,34.91 51.02,34.94Z" />
    </svg>
  );
}

function getNavItemIcon(id: string) {
  switch (id) {
    case 'home':
      return Home;
    case 'work':
      return Briefcase;
    case 'graphic-design':
      return Palette;
    case 'photography':
      return Camera;
    case 'about':
      return User;
    case 'music':
      return Disc3;
    case 'arhym':
      return ArhymNavIcon;
    case 'scores':
      return Trophy;
    case 'journal':
      return Sparkles;
    case 'cv':
      return FileText;
    default:
      return Globe;
  }
}

function isNavItemActive(pathname: string, item: NavItem): boolean {
  if (item.target.kind !== 'route') {
    return false;
  }
  const route = item.target.route;
  if (route === '/') {
    return pathname === '/';
  }
  return pathname === route || pathname.startsWith(`${route}/`);
}

export function SiteHeader({ siteName, navigation, availability }: SiteHeaderProps) {
  const pathname = usePathname() ?? '/';
  const { toggleCli } = useStudioCli();
  const { isMiniPlayerOpen, toggleMiniPlayer, unifiedPlayer, selectedTrack, albumPalette } =
    useGlobalMusicPlayer();
  const isMusicPlaying = unifiedPlayer.isPlaying;
  const activeSongLabel = unifiedPlayer.currentTrack?.title ?? selectedTrack?.title;
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const logoTapTimestampsRef = useRef<number[]>([]);

  const [authSession, setAuthSession] = useState<{
    spotify: { connected: true; name: string; avatarUrl?: string | undefined } | null;
    youtube: { connected: true; name: string; avatarUrl?: string | undefined } | null;
  } | null>(null);

  useEffect(() => {
    setMobileMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMoreOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMoreOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMoreOpen]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          spotify?: { connected: true; name: string; avatarUrl?: string } | null;
          youtube?: { connected: true; name: string; avatarUrl?: string } | null;
        };
        if (cancelled) return;
        setAuthSession({
          spotify: data.spotify ?? null,
          youtube: data.youtube ?? null,
        });
      } catch {
        // ignore transient network errors
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  const loggedInUser = authSession?.spotify ?? authSession?.youtube ?? null;
  const isProfileActive = pathname === '/profile' || pathname.startsWith('/profile/');

  const hasExplicitMusicItem = navigation.items.some(
    (item) => item.id === 'music' || (item.target.kind === 'route' && item.target.route === '/music'),
  );
  const withMusicItems: NavItem[] = hasExplicitMusicItem
    ? navigation.items
    : [
        ...navigation.items,
        {
          id: 'music',
          label: 'Music Universe',
          target: { kind: 'route', route: '/music' },
          visible: true,
        },
      ];

  const hasExplicitArhymItem = withMusicItems.some(
    (item) => item.id === 'arhym' || (item.target.kind === 'route' && item.target.route === '/arhym'),
  );
  const withArhymItems: NavItem[] = hasExplicitArhymItem
    ? withMusicItems
    : [
        ...withMusicItems,
        {
          id: 'arhym',
          label: 'Arhym',
          target: { kind: 'route', route: '/arhym' },
          visible: true,
        },
      ];

  const hasExplicitScoresItem = withArhymItems.some(
    (item) =>
      item.id === 'scores' ||
      (item.target.kind === 'external' && item.target.url.includes('scores.arpan.page')),
  );
  const effectiveItems: NavItem[] = hasExplicitScoresItem
    ? withArhymItems
    : [
        ...withArhymItems,
        {
          id: 'scores',
          label: 'Scores',
          target: { kind: 'external', url: 'https://scores.arpan.page' },
          visible: true,
        },
      ];

  const visibleItems = effectiveItems.filter((item) => item.visible);

  const pillItems = [
    {
      id: 'home',
      label: 'Home',
      shortLabel: 'Home',
      route: '/',
      isExternal: false,
      isActive: pathname === '/',
      Icon: Home,
    },
    ...visibleItems.map((item) => {
      const shortLabels: Record<string, string> = {
        work: 'Work',
        'graphic-design': 'Design',
        photography: 'Photo',
        about: 'About',
        music: 'Music',
        arhym: 'Arhym',
        scores: 'Scores',
        journal: 'Journal',
      };
      return {
        id: item.id,
        label: item.label,
        shortLabel: shortLabels[item.id] || item.label,
        route: item.target.kind === 'route' ? item.target.route : item.target.url,
        isExternal: item.target.kind === 'external',
        isActive: isNavItemActive(pathname, item),
        Icon: getNavItemIcon(item.id),
      };
    }),
  ];

  return (
    <>
      {/* Top Header: Clean studio identity & live availability — No hamburger button */}
      <header
        id="top"
        className="sticky top-0 z-40 border-b border-hairline/60 bg-canvas/80 backdrop-blur-md"
      >
        <Container className="flex h-14 sm:h-16 items-center justify-between gap-3 sm:gap-4">
          {/* Studio Wordmark (Triple-click triggers secret PIN unlock) */}
          <div
            data-cms-field="profile.displayName"
            data-cms-type="text"
            data-cms-title="Studio Wordmark / Creator Name"
            data-cms-section="Header"
            data-secret-trigger="true"
            className="flex items-center gap-4 min-w-0"
          >
            <Link
              href="/"
              onClick={(event) => {
                const now = Date.now();
                const recent = logoTapTimestampsRef.current.filter((t) => now - t < 2200);
                recent.push(now);
                logoTapTimestampsRef.current = recent;
                if (recent.length >= 5) {
                  event.preventDefault();
                  logoTapTimestampsRef.current = [];
                  window.dispatchEvent(new CustomEvent('studio:open-stealth-admin'));
                }
              }}
              className="group inline-flex items-baseline gap-2 min-h-9 items-center text-ink hover:text-accent transition-colors"
            >
              <span className="font-display text-[15px] sm:text-base md:text-lg font-bold tracking-tight truncate">
                {siteName}
              </span>
              <span
                aria-hidden="true"
                className="hidden sm:inline studio-type-mono text-[10px] uppercase text-ink-muted group-hover:text-accent"
              >
                / Studio
              </span>
            </Link>
          </div>

          {/* Top Header Right: Profile/Login, CLI Toggle & Availability Status Badge */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Link
              href="/profile"
              aria-current={isProfileActive ? 'page' : undefined}
              title={
                loggedInUser
                  ? `Signed in as ${loggedInUser.name} · View Profile`
                  : 'Login with Spotify or YouTube'
              }
              className={cn(
                'inline-flex items-center gap-1.5 min-h-9 sm:min-h-0 rounded-full border px-2.5 py-1 backdrop-blur-xs studio-type-mono text-[10px] uppercase transition-colors',
                isProfileActive
                  ? 'border-accent bg-accent/15 text-accent font-semibold'
                  : 'border-hairline/80 bg-surface/60 hover:bg-surface hover:border-ink/30 text-ink-muted hover:text-ink',
              )}
            >
              {loggedInUser ? (
                <>
                  {loggedInUser.avatarUrl ? (
                    <img
                      src={loggedInUser.avatarUrl}
                      alt={loggedInUser.name}
                      className="h-4 w-4 rounded-full object-cover"
                    />
                  ) : (
                    <User className="h-3 w-3 text-accent" />
                  )}
                  <span className="max-w-[96px] sm:max-w-[116px] truncate font-medium text-ink">
                    {loggedInUser.name}
                  </span>
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full shrink-0',
                      authSession?.spotify ? 'bg-emerald-500' : 'bg-rose-500',
                    )}
                  />
                </>
              ) : (
                <>
                  <LogIn className="h-3 w-3 text-accent" />
                  <span className="font-medium">Login</span>
                </>
              )}
            </Link>
            <button
              type="button"
              onClick={toggleCli}
              aria-label="Toggle Studio CLI OS (Alt+T)"
              title="Toggle Studio CLI Mode (Alt+T or ~)"
              className="inline-flex items-center gap-1.5 min-h-9 sm:min-h-0 px-2.5 py-1 rounded-full border border-hairline/80 bg-surface/60 hover:bg-surface hover:border-ink/30 backdrop-blur-xs studio-type-mono text-[10px] uppercase text-ink-muted hover:text-ink transition-colors cursor-pointer"
            >
              <Terminal className="h-3 w-3 text-accent" />
              <span className="font-medium">CLI</span>
              <kbd className="hidden sm:inline-block text-[8px] px-1 py-0.2 rounded bg-surface-elevated border border-hairline text-ink-muted">⌥T</kbd>
            </button>
            <div className="sm:hidden flex items-center">
              <ThemeSwitcher variant="toggle" />
            </div>
            <div
              data-cms-field="settings.hero.headerAvailabilityBadge"
              data-cms-type="text"
              data-cms-title="Header Availability Badge"
              data-cms-section="Header"
              className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full border border-hairline/80 bg-surface/60 backdrop-blur-xs studio-type-mono text-[10px] uppercase text-ink-muted cursor-pointer"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-ink font-medium">Available</span>
            </div>
          </div>
        </Container>
      </header>

      {/* Mobile Frosted-Glass "More / Studio" Sheet (Option 1 — Mobile Only) */}
      {mobileMoreOpen ? (
        <div className="sm:hidden fixed inset-0 z-40">
          <button
            type="button"
            aria-label="Close studio menu"
            onClick={() => setMobileMoreOpen(false)}
            className="absolute inset-0 bg-canvas/55 backdrop-blur-xs"
          />
          <div
            id="mobile-more-drawer"
            role="dialog"
            aria-label="Studio navigation and controls"
            className="absolute bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] left-3 right-3 mx-auto max-w-[420px] max-h-[75dvh] overflow-y-auto no-scrollbar rounded-3xl border border-hairline/80 bg-surface/95 p-4 backdrop-blur-2xl shadow-[0_24px_60px_-12px_rgba(0,0,0,0.45)] space-y-3.5"
          >
            <div className="flex items-center justify-between border-b border-hairline/60 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
                <span className="studio-type-mono text-[10px] uppercase tracking-wider font-bold text-ink">
                  Studio Index · 01–09
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                aria-label="Close menu"
                className="flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-surface-elevated cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Numbered Swiss Editorial Index */}
            <div className="divide-y divide-hairline/60 rounded-2xl border border-hairline/70 bg-canvas/55 overflow-hidden">
              {[
                ...pillItems.filter((t) => t.id !== 'home'),
                {
                  id: 'cv',
                  label: 'Curriculum Vitae',
                  shortLabel: 'CV',
                  route: '/cv',
                  isExternal: false,
                  isActive: pathname === '/cv',
                  Icon: FileText,
                },
                {
                  id: 'profile',
                  label: loggedInUser ? loggedInUser.name : 'Profile / Login',
                  shortLabel: 'Profile',
                  route: '/profile',
                  isExternal: false,
                  isActive: isProfileActive,
                  Icon: User,
                },
              ].map((item, idx) => {
                const Icon = item.Icon;
                const indexNum = String(idx + 1).padStart(2, '0');
                const rowClass = cn(
                  'flex items-center justify-between gap-3 min-h-11 px-3.5 py-2.5 text-sm font-medium transition-colors',
                  item.isActive
                    ? 'bg-ink text-canvas font-semibold'
                    : 'text-ink hover:bg-surface-elevated/80',
                );

                if (item.isExternal) {
                  return (
                    <a
                      key={item.id}
                      href={item.route}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setMobileMoreOpen(false)}
                      className={rowClass}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span
                          className={cn(
                            'studio-type-mono text-[10px] w-5 shrink-0',
                            item.isActive ? 'text-canvas/75' : 'text-accent',
                          )}
                        >
                          {indexNum}
                        </span>
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
                    </a>
                  );
                }

                return (
                  <Link
                    key={item.id}
                    href={item.route}
                    onClick={() => setMobileMoreOpen(false)}
                    className={rowClass}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span
                        className={cn(
                          'studio-type-mono text-[10px] w-5 shrink-0',
                          item.isActive ? 'text-canvas/75' : 'text-accent',
                        )}
                      >
                        {indexNum}
                      </span>
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.isActive ? (
                      <span className="studio-type-mono text-[9px] uppercase tracking-wider">
                        Active
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </div>

            {/* Prominent Contact Dispatch CTA */}
            <Link
              href="/contact"
              onClick={() => setMobileMoreOpen(false)}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-accent px-4 py-3 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition-opacity"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              <span>Send Dispatch / Contact</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            {/* Quick Studio Controls: Mini-Player + CLI + 3-Way Theme */}
            <div className="space-y-2.5 border-t border-hairline/60 pt-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    toggleMiniPlayer();
                    setMobileMoreOpen(false);
                  }}
                  className="flex min-h-11 items-center gap-2 rounded-2xl border border-hairline/70 bg-canvas/60 px-3 py-2.5 text-left text-xs font-medium text-ink hover:border-ink/30 cursor-pointer"
                >
                  <Headphones
                    className="h-4 w-4 shrink-0"
                    style={{ color: isMusicPlaying ? albumPalette.primary : undefined }}
                  />
                  <span className="truncate">
                    {isMiniPlayerOpen ? 'Hide Player' : activeSongLabel || 'Mini Player'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMoreOpen(false);
                    toggleCli();
                  }}
                  className="flex min-h-11 items-center gap-2 rounded-2xl border border-hairline/70 bg-canvas/60 px-3 py-2.5 text-left text-xs font-medium text-ink hover:border-ink/30 cursor-pointer"
                >
                  <Terminal className="h-4 w-4 shrink-0 text-accent" />
                  <span>Studio CLI</span>
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <span className="studio-type-mono text-[10px] uppercase text-ink-muted">
                  Theme
                </span>
                <ThemeSwitcher variant="segmented" />
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Mobile 5-Slot Native Bottom Dock (Option 1 — < sm) */}
      <div className="sm:hidden fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] inset-x-0 z-50 flex justify-center px-3 pointer-events-none">
        <nav
          aria-label="Mobile navigation dock"
          className="pointer-events-auto grid grid-cols-5 items-center w-full max-w-[420px] rounded-full border border-hairline/80 bg-surface/95 p-1.5 backdrop-blur-2xl shadow-[0_16px_40px_-8px_rgba(0,0,0,0.28)] ring-1 ring-black/5 dark:ring-white/10"
        >
          {/* 1. Home */}
          <Link
            href="/"
            aria-current={pathname === '/' ? 'page' : undefined}
            className={cn(
              'flex flex-col items-center justify-center gap-0.5 min-h-11 rounded-full transition-colors',
              pathname === '/'
                ? 'bg-ink text-canvas font-semibold'
                : 'text-ink-muted hover:text-ink',
            )}
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span className="studio-type-mono text-[9px] uppercase leading-none">Home</span>
          </Link>

          {/* 2. Work */}
          <Link
            href="/work"
            aria-current={pathname.startsWith('/work') ? 'page' : undefined}
            className={cn(
              'flex flex-col items-center justify-center gap-0.5 min-h-11 rounded-full transition-colors',
              pathname.startsWith('/work')
                ? 'bg-ink text-canvas font-semibold'
                : 'text-ink-muted hover:text-ink',
            )}
          >
            <Briefcase className="h-4 w-4" aria-hidden="true" />
            <span className="studio-type-mono text-[9px] uppercase leading-none">Work</span>
          </Link>

          {/* 3. Center Music Spotlight */}
          <Link
            href="/music"
            aria-current={pathname.startsWith('/music') ? 'page' : undefined}
            className={cn(
              'flex flex-col items-center justify-center gap-0.5 min-h-11 rounded-full transition-all',
              pathname.startsWith('/music') ? 'font-bold shadow-sm' : 'hover:opacity-90',
            )}
            style={
              pathname.startsWith('/music') || isMusicPlaying
                ? {
                    backgroundImage: `linear-gradient(135deg, ${albumPalette.primary}, ${albumPalette.secondary})`,
                    color: albumPalette.onPrimary,
                    boxShadow: `0 6px 20px -6px ${albumPalette.glow}`,
                  }
                : {
                    backgroundColor: albumPalette.tintSoft,
                    color: albumPalette.primary,
                  }
            }
          >
            {isMusicPlaying ? (
              <span className="flex items-end gap-[2px] h-3.5" aria-hidden="true">
                <span
                  className="w-[2.5px] h-full rounded-full anim-eq-bar"
                  style={{ animationDuration: '0.65s', backgroundColor: albumPalette.onPrimary }}
                />
                <span
                  className="w-[2.5px] h-full rounded-full anim-eq-bar"
                  style={{
                    animationDuration: '0.85s',
                    animationDelay: '0.18s',
                    backgroundColor: albumPalette.onPrimary,
                  }}
                />
                <span
                  className="w-[2.5px] h-full rounded-full anim-eq-bar"
                  style={{
                    animationDuration: '0.72s',
                    animationDelay: '0.32s',
                    backgroundColor: albumPalette.onPrimary,
                  }}
                />
              </span>
            ) : (
              <Disc3 className="h-4 w-4" aria-hidden="true" />
            )}
            <span className="studio-type-mono text-[9px] uppercase leading-none">Music</span>
          </Link>

          {/* 4. Photography */}
          <Link
            href="/photography"
            aria-current={pathname.startsWith('/photography') ? 'page' : undefined}
            className={cn(
              'flex flex-col items-center justify-center gap-0.5 min-h-11 rounded-full transition-colors',
              pathname.startsWith('/photography')
                ? 'bg-ink text-canvas font-semibold'
                : 'text-ink-muted hover:text-ink',
            )}
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span className="studio-type-mono text-[9px] uppercase leading-none">Photo</span>
          </Link>

          {/* 5. Index / Studio Sheet */}
          <button
            type="button"
            onClick={() => setMobileMoreOpen((prev) => !prev)}
            aria-expanded={mobileMoreOpen}
            aria-controls="mobile-more-drawer"
            aria-label={mobileMoreOpen ? 'Close studio index' : 'Open studio index and settings'}
            className={cn(
              'flex flex-col items-center justify-center gap-0.5 min-h-11 rounded-full transition-colors cursor-pointer',
              mobileMoreOpen
                ? 'bg-ink text-canvas font-semibold'
                : 'text-ink-muted hover:text-ink',
            )}
          >
            {mobileMoreOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            )}
            <span className="studio-type-mono text-[9px] uppercase leading-none">Index</span>
          </button>
        </nav>
      </div>

      {/* Desktop & Tablet Floating Pill Navigation Bar (sm+ untouched) */}
      <div className="hidden sm:flex fixed bottom-6 md:bottom-8 inset-x-0 z-50 justify-center px-4 pointer-events-none">
        <nav
          data-cms-field="navigation.items"
          data-cms-type="navigation"
          data-cms-title="Bottom Navigation Dock"
          data-cms-section="Navigation"
          aria-label="Studio pill navigation"
          className="pointer-events-auto flex items-center justify-center gap-1.5 rounded-full border border-ink/15 dark:border-hairline/80 bg-surface-elevated/95 dark:bg-surface/90 p-1.5 backdrop-blur-2xl shadow-[0_18px_42px_-10px_rgba(20,20,20,0.28)] dark:shadow-[0_20px_50px_-8px_rgba(0,0,0,0.7)] ring-1 ring-black/10 dark:ring-white/10 transition-all duration-300 hover:border-ink/30"
        >
          {/* Navigation Items: Icon by default, Icon + Text when active */}
          {pillItems.map((tab) => {
            const active = tab.isActive;
            const Icon = tab.Icon;

            if (tab.isExternal) {
              return (
                <a
                  key={tab.id}
                  href={tab.route}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={tab.label}
                  title={tab.label}
                  className={cn(
                    'transition-all duration-200 cursor-pointer',
                    active
                      ? 'inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-ink text-canvas font-semibold shadow-xs studio-type-mono text-[11px] uppercase'
                      : 'group relative flex h-9 w-9 items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-surface-elevated/80',
                  )}
                >
                  <Icon
                    className={cn(
                      'h-4 w-4 shrink-0 transition-transform duration-200',
                      !active && 'group-hover:scale-110',
                    )}
                    aria-hidden="true"
                  />
                  {active ? <span>{tab.label}</span> : <span className="sr-only">{tab.label}</span>}
                  {active ? (
                    <ArrowUpRight className="h-3 w-3 opacity-70" aria-hidden="true" />
                  ) : null}
                </a>
              );
            }

            return (
              <Link
                key={tab.id}
                href={tab.route}
                aria-current={active ? 'page' : undefined}
                aria-label={tab.label}
                title={tab.label}
                className={cn(
                  'transition-all duration-200 cursor-pointer',
                  active
                    ? 'inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-ink text-canvas font-semibold shadow-xs studio-type-mono text-[11px] uppercase'
                    : 'group relative flex h-9 w-9 items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-surface-elevated/80',
                )}
              >
                <Icon
                  className={cn(
                    'h-4 w-4 shrink-0 transition-transform duration-200',
                    !active && 'group-hover:scale-110',
                  )}
                  aria-hidden="true"
                />
                {active ? <span>{tab.label}</span> : <span className="sr-only">{tab.label}</span>}
              </Link>
            );
          })}

          <span
            className="inline-block h-4 w-px bg-hairline/80 mx-1"
            aria-hidden="true"
          />

          {/* Contact CTA: Icon by default, expands with text when on /contact */}
          {navigation.cta
            ? (() => {
                const isContactActive = pathname === navigation.cta.route;
                return (
                  <Link
                    href={navigation.cta.route}
                    aria-current={isContactActive ? 'page' : undefined}
                    aria-label={navigation.cta.label}
                    title={navigation.cta.label}
                    className={cn(
                      'transition-all duration-200 cursor-pointer',
                      isContactActive
                        ? 'inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-accent text-white font-semibold shadow-xs studio-type-mono text-[11px] uppercase'
                        : 'group relative flex h-9 w-9 items-center justify-center rounded-full text-accent bg-accent/10 hover:bg-accent hover:text-white',
                    )}
                  >
                    <Mail
                      className={cn(
                        'h-4 w-4 shrink-0 transition-transform duration-200',
                        !isContactActive && 'group-hover:scale-110',
                      )}
                      aria-hidden="true"
                    />
                    {isContactActive ? (
                      <>
                        <span>{navigation.cta.label}</span>
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </>
                    ) : (
                      <span className="sr-only">{navigation.cta.label}</span>
                    )}
                  </Link>
                );
              })()
            : null}

          {/* Integrated Music Mini-Player Toggle (Adapts to Active Album Art) */}
          <button
            type="button"
            onClick={toggleMiniPlayer}
            aria-label={isMiniPlayerOpen ? 'Hide Music Mini-Player' : 'Show Music Mini-Player'}
            aria-pressed={isMiniPlayerOpen}
            title={
              activeSongLabel
                ? `${isMiniPlayerOpen ? 'Hide' : 'Show'} Music Player · ${activeSongLabel}`
                : `${isMiniPlayerOpen ? 'Hide' : 'Show'} Music Mini-Player`
            }
            className={cn(
              'group relative flex h-9 w-9 items-center justify-center rounded-full transition-all duration-500 cursor-pointer',
              !isMiniPlayerOpen &&
                !isMusicPlaying &&
                'text-ink-muted hover:text-ink hover:bg-surface-elevated/80',
            )}
            style={
              isMiniPlayerOpen
                ? {
                    backgroundImage: `linear-gradient(135deg, ${albumPalette.primary}, ${albumPalette.secondary})`,
                    color: albumPalette.onPrimary,
                    boxShadow: `0 0 16px -2px ${albumPalette.glow}`,
                  }
                : isMusicPlaying
                  ? {
                      backgroundColor: albumPalette.tintSoft,
                      border: `1px solid ${albumPalette.border}`,
                      color: albumPalette.primary,
                    }
                  : undefined
            }
          >
            {isMusicPlaying ? (
              <span className="flex items-end gap-[2px] h-3.5" aria-hidden="true">
                <span
                  className="w-[2.5px] h-full rounded-full anim-eq-bar"
                  style={{
                    animationDuration: '0.65s',
                    backgroundColor: isMiniPlayerOpen
                      ? albumPalette.onPrimary
                      : albumPalette.primary,
                  }}
                />
                <span
                  className="w-[2.5px] h-full rounded-full anim-eq-bar"
                  style={{
                    animationDuration: '0.85s',
                    animationDelay: '0.18s',
                    backgroundColor: isMiniPlayerOpen
                      ? albumPalette.onPrimary
                      : albumPalette.secondary,
                  }}
                />
                <span
                  className="w-[2.5px] h-full rounded-full anim-eq-bar"
                  style={{
                    animationDuration: '0.72s',
                    animationDelay: '0.32s',
                    backgroundColor: isMiniPlayerOpen
                      ? albumPalette.onPrimary
                      : albumPalette.primary,
                  }}
                />
              </span>
            ) : (
              <Headphones
                className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110"
                aria-hidden="true"
              />
            )}
            <span className="sr-only">
              {isMiniPlayerOpen ? 'Hide Music Mini-Player' : 'Show Music Mini-Player'}
            </span>
          </button>

          {/* Integrated CLI Terminal Toggle */}
          <button
            type="button"
            onClick={toggleCli}
            aria-label="Toggle Studio CLI Terminal (Alt+T)"
            title="Studio CLI Mode (Alt+T or ~)"
            className="group relative flex h-9 w-9 items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-surface-elevated/80 transition-all duration-200 cursor-pointer"
          >
            <Terminal
              className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110"
              aria-hidden="true"
            />
            <span className="sr-only">Toggle Studio CLI (Alt+T)</span>
          </button>

          {/* Integrated Single-Toggle Theme Switcher */}
          <div className="pl-1">
            <ThemeSwitcher variant="toggle" />
          </div>
        </nav>
      </div>
      <StealthAdminPortal />
    </>
  );
}
