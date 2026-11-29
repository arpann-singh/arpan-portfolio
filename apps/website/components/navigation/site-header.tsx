'use client';

import { useEffect, useState } from 'react';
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
  User,
  X,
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

  const [authSession, setAuthSession] = useState<{
    spotify: { connected: true; name: string; avatarUrl?: string | undefined } | null;
    youtube: { connected: true; name: string; avatarUrl?: string | undefined } | null;
  } | null>(null);

  useEffect(() => {
    setMobileMoreOpen(false);
  }, [pathname]);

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
            role="dialog"
            aria-label="Studio navigation and controls"
            className="absolute bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] left-3 right-3 mx-auto max-w-[420px] rounded-3xl border border-hairline/80 bg-surface/95 p-4 backdrop-blur-2xl shadow-[0_24px_60px_-12px_rgba(0,0,0,0.45)] space-y-4"
          >
            <div className="flex items-center justify-between border-b border-hairline/60 pb-2.5">
              <span className="studio-type-mono text-[10px] uppercase tracking-wider font-bold text-ink-muted">
                Studio Directory
              </span>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                aria-label="Close menu"
                className="flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-surface-elevated cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* All Pages Grid */}
            <div className="grid grid-cols-2 gap-2">
              {[
                ...pillItems.filter((t) => !['home', 'work', 'music'].includes(t.id)),
                {
                  id: 'cv',
                  label: 'CV / Resume',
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
              ].map((item) => {
                const Icon = item.Icon;
                return (
                  <Link
                    key={item.id}
                    href={item.route}
                    onClick={() => setMobileMoreOpen(false)}
                    className={cn(
                      'flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-xs font-medium transition-colors',
                      item.isActive
                        ? 'border-accent bg-accent/12 text-accent font-semibold'
                        : 'border-hairline/70 bg-canvas/60 text-ink hover:border-ink/30',
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>

            {/* Quick Studio Controls: Mini-Player + CLI + 3-Way Theme */}
            <div className="space-y-2.5 border-t border-hairline/60 pt-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    toggleMiniPlayer();
                    setMobileMoreOpen(false);
                  }}
                  className="flex items-center gap-2 rounded-2xl border border-hairline/70 bg-canvas/60 px-3 py-2.5 text-left text-xs font-medium text-ink hover:border-ink/30 cursor-pointer"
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
                  className="flex items-center gap-2 rounded-2xl border border-hairline/70 bg-canvas/60 px-3 py-2.5 text-left text-xs font-medium text-ink hover:border-ink/30 cursor-pointer"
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

          {/* 4. Contact */}
          <Link
            href="/contact"
            aria-current={pathname.startsWith('/contact') ? 'page' : undefined}
            className={cn(
              'flex flex-col items-center justify-center gap-0.5 min-h-11 rounded-full transition-colors',
              pathname.startsWith('/contact')
                ? 'bg-accent text-white font-semibold'
                : 'text-ink-muted hover:text-ink',
            )}
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            <span className="studio-type-mono text-[9px] uppercase leading-none">Contact</span>
          </Link>

          {/* 5. More / Studio Sheet */}
          <button
            type="button"
            onClick={() => setMobileMoreOpen((prev) => !prev)}
            aria-expanded={mobileMoreOpen}
            aria-label={mobileMoreOpen ? 'Close more menu' : 'Open more pages and settings'}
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
            <span className="studio-type-mono text-[9px] uppercase leading-none">More</span>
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
          className="pointer-events-auto flex items-center justify-center gap-1.5 rounded-full border border-hairline/80 bg-surface/95 dark:bg-surface/90 p-1.5 backdrop-blur-2xl shadow-[0_16px_40px_-8px_rgba(0,0,0,0.22)] dark:shadow-[0_20px_50px_-8px_rgba(0,0,0,0.7)] ring-1 ring-black/5 dark:ring-white/10 transition-all duration-300 hover:border-ink/20"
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
    </>
  );
}
