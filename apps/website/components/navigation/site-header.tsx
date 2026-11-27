'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowUpRight,
  Briefcase,
  Camera,
  Disc3,
  Globe,
  Headphones,
  Home,
  LogIn,
  Mail,
  Palette,
  Sparkles,
  Terminal,
  User,
} from 'lucide-react';
import type { AvailabilityStatus, NavItem, NavigationContent } from '@studio/shared-types';
import { Container } from '@/components/layout/container';
import { ThemeSwitcher } from '@/components/theme/theme-switcher';
import { useStudioCli } from '@/components/cli';
import { useGlobalMusicPlayer } from '@/components/music/global-music-player-context';
import { cn } from '@/lib/cn';

export interface SiteHeaderProps {
  siteName: string;
  navigation: NavigationContent;
  availability: {
    status: AvailabilityStatus;
    message: string | null;
  };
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
    case 'journal':
      return Sparkles;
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

  const [authSession, setAuthSession] = useState<{
    spotify: { connected: true; name: string; avatarUrl?: string | undefined } | null;
    youtube: { connected: true; name: string; avatarUrl?: string | undefined } | null;
  } | null>(null);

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
  const effectiveItems: NavItem[] = hasExplicitMusicItem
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
        <Container className="flex h-14 sm:h-16 items-center justify-between gap-4">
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
              className="group inline-flex items-baseline gap-2 text-ink hover:text-accent transition-colors"
            >
              <span className="font-display text-base md:text-lg font-bold tracking-tight truncate">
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
          <div className="flex items-center gap-2">
            <Link
              href="/profile"
              aria-current={isProfileActive ? 'page' : undefined}
              title={
                loggedInUser
                  ? `Signed in as ${loggedInUser.name} · View Profile`
                  : 'Login with Spotify or YouTube'
              }
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 backdrop-blur-xs studio-type-mono text-[10px] uppercase transition-colors',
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
                  <span className="max-w-[78px] sm:max-w-[110px] truncate font-medium text-ink">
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
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-hairline/80 bg-surface/60 hover:bg-surface hover:border-ink/30 backdrop-blur-xs studio-type-mono text-[10px] uppercase text-ink-muted hover:text-ink transition-colors cursor-pointer"
            >
              <Terminal className="h-3 w-3 text-accent" />
              <span className="font-medium">CLI</span>
              <kbd className="hidden sm:inline-block text-[8px] px-1 py-0.2 rounded bg-surface-elevated border border-hairline text-ink-muted">⌥T</kbd>
            </button>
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

      {/* Universal Floating Pill Navigation Bar (PC + Mobile) — Centered Bottom Dock for Every Screen */}
      <div className="fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] sm:bottom-6 md:bottom-8 inset-x-0 z-50 flex justify-center px-2 sm:px-4 pointer-events-none">
        <nav
          data-cms-field="navigation.items"
          data-cms-type="navigation"
          data-cms-title="Bottom Navigation Dock"
          data-cms-section="Navigation"
          aria-label="Studio pill navigation"
          className="pointer-events-auto flex items-center justify-center gap-1 sm:gap-1.5 rounded-full border border-hairline/80 bg-surface/95 dark:bg-surface/90 p-1 sm:p-1.5 backdrop-blur-2xl shadow-[0_16px_40px_-8px_rgba(0,0,0,0.22)] dark:shadow-[0_20px_50px_-8px_rgba(0,0,0,0.7)] ring-1 ring-black/5 dark:ring-white/10 transition-all duration-300 hover:border-ink/20"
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
                      ? 'inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-full bg-ink text-canvas font-semibold shadow-xs studio-type-mono text-[9px] sm:text-[11px] uppercase'
                      : 'group relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-surface-elevated/80',
                  )}
                >
                  <Icon
                    className={cn(
                      'h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 transition-transform duration-200',
                      !active && 'group-hover:scale-110',
                    )}
                    aria-hidden="true"
                  />
                  {active ? (
                    <span>
                      <span className="inline sm:hidden">{tab.shortLabel}</span>
                      <span className="hidden sm:inline">{tab.label}</span>
                    </span>
                  ) : (
                    <span className="sr-only">{tab.label}</span>
                  )}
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
                    ? 'inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-full bg-ink text-canvas font-semibold shadow-xs studio-type-mono text-[9px] sm:text-[11px] uppercase'
                    : 'group relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-surface-elevated/80',
                )}
              >
                <Icon
                  className={cn(
                    'h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 transition-transform duration-200',
                    !active && 'group-hover:scale-110',
                  )}
                  aria-hidden="true"
                />
                {active ? (
                  <span>
                    <span className="inline sm:hidden">{tab.shortLabel}</span>
                    <span className="hidden sm:inline">{tab.label}</span>
                  </span>
                ) : (
                  <span className="sr-only">{tab.label}</span>
                )}
              </Link>
            );
          })}

          <span
            className="inline-block h-3.5 sm:h-4 w-px bg-hairline/80 mx-0.5 sm:mx-1"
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
                        ? 'inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-full bg-accent text-white font-semibold shadow-xs studio-type-mono text-[9px] sm:text-[11px] uppercase'
                        : 'group relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full text-accent bg-accent/10 hover:bg-accent hover:text-white',
                    )}
                  >
                    <Mail
                      className={cn(
                        'h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 transition-transform duration-200',
                        !isContactActive && 'group-hover:scale-110',
                      )}
                      aria-hidden="true"
                    />
                    {isContactActive ? (
                      <>
                        <span>{navigation.cta.label}</span>
                        <ArrowUpRight className="hidden sm:inline h-3 w-3" aria-hidden="true" />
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
              'group relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full transition-all duration-500 cursor-pointer',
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
                className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 transition-transform duration-200 group-hover:scale-110"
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
            className="group relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-surface-elevated/80 transition-all duration-200 cursor-pointer"
          >
            <Terminal
              className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 transition-transform duration-200 group-hover:scale-110"
              aria-hidden="true"
            />
            <span className="sr-only">Toggle Studio CLI (Alt+T)</span>
          </button>

          {/* Integrated Single-Toggle Theme Switcher */}
          <div className="pl-0.5 sm:pl-1">
            <ThemeSwitcher variant="toggle" />
          </div>
        </nav>
      </div>
    </>
  );
}
