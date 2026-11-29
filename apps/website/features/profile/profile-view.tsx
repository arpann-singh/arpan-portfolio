'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  CheckCircle2,
  Disc3,
  ExternalLink,
  Headphones,
  ListMusic,
  LogIn,
  LogOut,
  Music,
  Pause,
  Play,
  Radio,
  Sparkles,
  User,
} from 'lucide-react';
import { Container } from '@/components/layout/container';

function YouTubeMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="5" width="20" height="14" rx="4" />
      <polygon points="10 9 15 12 10 15 10 9" fill="currentColor" stroke="none" />
    </svg>
  );
}
import { Eyebrow } from '@/components/ui/typography';
import { cn } from '@/lib/cn';
import {
  type GlobalMusicTrackSelection,
  useGlobalMusicPlayer,
} from '@/components/music/global-music-player-context';
import type { ProfileTrackItem, VisitorProfileSession } from '@/lib/user-profile';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ''}${parts[1]![0] ?? ''}`.toUpperCase();
  }
  return (parts[0]?.slice(0, 2) || 'ME').toUpperCase();
}

export function ProfileView({
  session,
  notice,
}: {
  session: VisitorProfileSession;
  notice?: { tone: 'success' | 'info' | 'warn'; message: string } | null;
}) {
  const router = useRouter();
  const { albumPalette, engine, setEngine, spotifySdk, unifiedPlayer, playTrack } =
    useGlobalMusicPlayer();
  const [disconnecting, setDisconnecting] = useState<'spotify' | 'youtube' | null>(null);

  const isSpotifyLoggedIn = Boolean(session.spotify?.connected);
  const isYouTubeLoggedIn = Boolean(session.youtube?.connected);
  const isLoggedIn = isSpotifyLoggedIn || isYouTubeLoggedIn;

  const primaryName =
    session.spotify?.displayName || session.youtube?.displayName || 'Guest Listener';
  const primaryEmail = session.spotify?.email || session.youtube?.email;
  const primaryAvatar = session.spotify?.avatarUrl || session.youtube?.avatarUrl;

  const handleDisconnectSpotify = async () => {
    setDisconnecting('spotify');
    try {
      await spotifySdk.disconnect();
      router.refresh();
    } finally {
      setDisconnecting(null);
    }
  };

  const handleDisconnectYouTube = async () => {
    setDisconnecting('youtube');
    try {
      await fetch('/api/youtube/session', { method: 'DELETE' });
      router.refresh();
    } finally {
      setDisconnecting(null);
    }
  };

  const handlePlayProfileTrack = (item: ProfileTrackItem, list: ProfileTrackItem[]) => {
    const isSame =
      unifiedPlayer.currentTrack &&
      (unifiedPlayer.currentTrack.id === item.id ||
        (unifiedPlayer.currentTrack.title === item.title &&
          unifiedPlayer.currentTrack.artist === item.artist));

    if (isSame) {
      void unifiedPlayer.togglePlay();
      return;
    }

    const mappedQueue: GlobalMusicTrackSelection[] = list.map((t) => ({
      id: t.id,
      title: t.title,
      artist: t.artist,
      album: t.album,
      imageUrl: t.imageUrl,
      spotifyUrl: t.spotifyUrl,
      youtubeVideoId: t.youtubeVideoId,
    }));

    void playTrack(
      {
        id: item.id,
        title: item.title,
        artist: item.artist,
        album: item.album,
        imageUrl: item.imageUrl,
        spotifyUrl: item.spotifyUrl,
        youtubeVideoId: item.youtubeVideoId,
      },
      mappedQueue,
      true,
    );
  };

  const renderTrackRow = (item: ProfileTrackItem, list: ProfileTrackItem[]) => {
    const active =
      unifiedPlayer.isPlaying &&
      unifiedPlayer.currentTrack &&
      (unifiedPlayer.currentTrack.id === item.id ||
        (unifiedPlayer.currentTrack.title === item.title &&
          unifiedPlayer.currentTrack.artist === item.artist));

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handlePlayProfileTrack(item, list)}
        className={cn(
          'w-full flex items-center justify-between gap-3 px-4 py-3 text-left transition-colors cursor-pointer',
          active ? 'bg-ink/8' : 'hover:bg-surface-elevated/60',
        )}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="relative h-10 w-10 shrink-0 rounded-xl overflow-hidden bg-zinc-950 border border-hairline/70">
            {item.imageUrl ? (
              <img src={item.imageUrl} alt={item.title} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-ink-muted">
                <Disc3 className="h-4 w-4" />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-display text-sm font-bold text-ink truncate">{item.title}</div>
            <div className="text-xs text-ink-muted truncate">
              {item.artist}
              {item.album ? ` · ${item.album}` : ''}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          {item.duration ? (
            <span className="studio-type-mono text-[10px] tabular-nums text-ink-muted">
              {item.duration}
            </span>
          ) : null}
          <span
            className="flex h-8 w-8 items-center justify-center rounded-full transition-transform hover:scale-105"
            style={
              active
                ? {
                    backgroundImage: `linear-gradient(135deg, ${albumPalette.primary}, ${albumPalette.secondary})`,
                    color: albumPalette.onPrimary,
                  }
                : {
                    backgroundColor: albumPalette.tintSoft,
                    border: `1px solid ${albumPalette.border}`,
                    color: albumPalette.primary,
                  }
            }
          >
            {active ? (
              <Pause className="h-3.5 w-3.5 fill-current" />
            ) : (
              <Play className="h-3.5 w-3.5 translate-x-0.5 fill-current" />
            )}
          </span>
        </div>
      </button>
    );
  };

  return (
    <div className="relative overflow-hidden py-12 sm:py-16 md:py-20">
      <Container className="space-y-10">
        {notice ? (
          <div
            className={cn(
              'rounded-2xl border px-4 py-3 studio-type-mono text-xs flex items-center gap-2.5',
              notice.tone === 'success' &&
                'border-emerald-500/40 bg-emerald-500/10 text-emerald-400',
              notice.tone === 'warn' && 'border-amber-500/40 bg-amber-500/10 text-amber-300',
              notice.tone === 'info' && 'border-hairline bg-surface text-ink-muted',
            )}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notice.message}</span>
          </div>
        ) : null}

        {!isLoggedIn ? (
          /* ================================================================ */
          /*                     LOGGED-OUT SIGN-IN HUB                       */
          /* ================================================================ */
          <section className="space-y-8 max-w-3xl mx-auto">
            <div className="space-y-3 text-center">
              <div className="flex justify-center">
                <Eyebrow withRule>Listener Account · Profile</Eyebrow>
              </div>
              <h1 className="font-display text-4xl sm:text-5xl font-black tracking-tight text-ink uppercase">
                Connect your{' '}
                <span className="font-serif italic font-normal text-accent lowercase">
                  music profile.
                </span>
              </h1>
              <p className="studio-type-body text-ink-muted max-w-xl mx-auto text-pretty">
                Sign in with Spotify or YouTube to unlock your personal profile, top tracks,
                liked library, and tailored search right inside the Music Universe.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Spotify Login Card */}
              <div
                className="relative overflow-hidden rounded-3xl bg-surface/85 p-6 backdrop-blur-2xl flex flex-col justify-between gap-6 transition-all duration-500"
                style={{
                  border: `1px solid ${albumPalette.border}`,
                  boxShadow: `0 20px 48px -24px rgba(0, 0, 0, 0.45), 0 0 36px -20px ${albumPalette.glow}`,
                }}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-400">
                      <Music className="h-5 w-5" />
                    </span>
                    <span className="rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 studio-type-mono text-[10px] uppercase text-emerald-400 font-semibold">
                      {session.spotifyOAuthConfigured ? 'Ready' : 'Not Configured'}
                    </span>
                  </div>
                  <h2 className="font-display text-2xl font-extrabold text-ink">
                    Login with Spotify
                  </h2>
                  <p className="text-sm text-ink-muted leading-relaxed">
                    View your Spotify profile, top tracks, top artists, and recently played songs —
                    plus stream full tracks natively with Spotify Premium &amp; Spotify Search.
                  </p>
                </div>

                <a
                  href="/api/spotify/login?mode=player&next=/profile"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-500 px-5 py-3 font-mono text-xs font-bold uppercase text-zinc-950 hover:opacity-90 transition-opacity"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Continue with Spotify</span>
                </a>
              </div>

              {/* YouTube Login Card */}
              <div className="relative overflow-hidden rounded-3xl border border-hairline bg-surface/85 p-6 backdrop-blur-2xl flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-500/15 border border-rose-500/35 text-rose-400">
                      <YouTubeMark className="h-5 w-5" />
                    </span>
                    <span
                      className={cn(
                        'rounded-full border px-2.5 py-0.5 studio-type-mono text-[10px] uppercase font-semibold',
                        session.youtubeOAuthConfigured
                          ? 'border-rose-500/35 bg-rose-500/10 text-rose-400'
                          : 'border-hairline bg-canvas text-ink-muted',
                      )}
                    >
                      {session.youtubeOAuthConfigured ? 'Ready' : 'Needs Google OAuth Keys'}
                    </span>
                  </div>
                  <h2 className="font-display text-2xl font-extrabold text-ink">
                    Login with YouTube
                  </h2>
                  <p className="text-sm text-ink-muted leading-relaxed">
                    Connect your Google / YouTube account to display your channel profile, play
                    your Liked Songs directly, and browse your YouTube playlists.
                  </p>
                </div>

                <div className="space-y-2.5">
                  <a
                    href="/api/youtube/login?next=/profile"
                    className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-rose-500 px-5 py-3 font-mono text-xs font-bold uppercase text-white hover:opacity-90 transition-opacity"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>Continue with YouTube</span>
                  </a>
                  {!session.youtubeOAuthConfigured ? (
                    <p className="studio-type-mono text-[10px] text-ink-muted leading-relaxed">
                      Owner note: set <code>GOOGLE_CLIENT_ID</code> &amp;{' '}
                      <code>GOOGLE_CLIENT_SECRET</code> (redirect URI{' '}
                      <code>/api/youtube/callback</code>) to activate Google sign-in.
                    </p>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="text-center pt-2">
              <Link
                href="/music"
                className="inline-flex items-center gap-2 rounded-full border border-hairline bg-surface px-4 py-2 studio-type-mono text-[11px] uppercase text-ink-muted hover:text-ink hover:border-ink/40 transition-colors"
              >
                <Headphones className="h-3.5 w-3.5 text-accent" />
                <span>Continue as Guest on YouTube Player</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>
        ) : (
          /* ================================================================ */
          /*                   LOGGED-IN PROFILE DASHBOARD                    */
          /* ================================================================ */
          <>
            {/* Profile Hero Card */}
            <section
              className="relative overflow-hidden rounded-3xl bg-surface/85 p-6 sm:p-8 backdrop-blur-2xl transition-all duration-700"
              style={{
                border: `1px solid ${albumPalette.border}`,
                boxShadow: `0 24px 60px -24px rgba(0, 0, 0, 0.5), 0 0 42px -18px ${albumPalette.glow}`,
              }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 transition-all duration-700"
                style={{
                  backgroundImage: `radial-gradient(circle at 10% 12%, ${albumPalette.tintSoft}, transparent 55%), radial-gradient(circle at 92% 90%, ${albumPalette.tintSecondary}, transparent 55%)`,
                }}
              />

              <div className="relative z-1 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-4 sm:gap-5 min-w-0">
                  <div
                    className="relative h-20 w-20 sm:h-24 sm:w-24 shrink-0 rounded-full overflow-hidden bg-zinc-950 flex items-center justify-center font-display text-2xl font-black text-ink"
                    style={{ border: `2px solid ${albumPalette.border}` }}
                  >
                    {primaryAvatar ? (
                      <img
                        src={primaryAvatar}
                        alt={primaryName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span>{getInitials(primaryName)}</span>
                    )}
                  </div>

                  <div className="min-w-0 space-y-1.5">
                    <Eyebrow>Connected Listener Profile</Eyebrow>
                    <h1 className="font-display text-3xl sm:text-4xl font-black text-ink tracking-tight truncate">
                      {primaryName}
                    </h1>
                    {primaryEmail ? (
                      <p className="studio-type-mono text-xs text-ink-muted truncate">
                        {primaryEmail}
                      </p>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {isSpotifyLoggedIn ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 studio-type-mono text-[10px] uppercase font-semibold text-emerald-400">
                          <Music className="h-3 w-3" />
                          <span>
                            Spotify{' '}
                            {session.spotify?.product === 'premium' ? 'Premium' : 'Connected'}
                          </span>
                        </span>
                      ) : null}
                      {isYouTubeLoggedIn ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/15 px-3 py-1 studio-type-mono text-[10px] uppercase font-semibold text-rose-400">
                          <YouTubeMark className="h-3 w-3" />
                          <span>YouTube Connected</span>
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                {/* Quick Actions: Link other provider / Switch Player / Sign Out */}
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <Link
                    href="/music"
                    className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 studio-type-mono text-[10px] uppercase font-bold transition-transform hover:scale-102"
                    style={{
                      backgroundImage: `linear-gradient(135deg, ${albumPalette.primary}, ${albumPalette.secondary})`,
                      color: albumPalette.onPrimary,
                    }}
                  >
                    <Radio className="h-3.5 w-3.5" />
                    <span>Open Music Universe</span>
                  </Link>

                  {!isSpotifyLoggedIn ? (
                    <a
                      href="/api/spotify/login?mode=player&next=/profile"
                      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 studio-type-mono text-[10px] uppercase font-semibold text-emerald-400 hover:bg-emerald-500/20 transition-colors"
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      <span>Link Spotify</span>
                    </a>
                  ) : null}

                  {!isYouTubeLoggedIn ? (
                    <a
                      href="/api/youtube/login?next=/profile"
                      className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 studio-type-mono text-[10px] uppercase font-semibold text-rose-400 hover:bg-rose-500/20 transition-colors"
                    >
                      <YouTubeMark className="h-3.5 w-3.5" />
                      <span>Link YouTube</span>
                    </a>
                  ) : null}
                </div>
              </div>
            </section>

            {/* ============================================================== */}
            {/*                    SPOTIFY ACCOUNT SECTION                     */}
            {/* ============================================================== */}
            {session.spotify ? (
              <section className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline/70 pb-4">
                  <div className="space-y-1">
                    <Eyebrow withRule>Spotify Account</Eyebrow>
                    <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-ink">
                      {session.spotify.displayName}&apos;s Spotify Space
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {spotifySdk.status === 'ready' ? (
                      <div
                        className="inline-flex items-center rounded-full border border-hairline bg-surface p-0.5 studio-type-mono text-[10px] uppercase"
                        role="group"
                        aria-label="Audio playback engine"
                      >
                        <button
                          type="button"
                          onClick={() => setEngine('spotify')}
                          className={cn(
                            'rounded-full px-3 py-1 transition-colors cursor-pointer',
                            engine === 'spotify'
                              ? 'bg-ink text-canvas font-bold'
                              : 'text-ink-muted hover:text-ink',
                          )}
                        >
                          Spotify Player
                        </button>
                        <button
                          type="button"
                          onClick={() => setEngine('youtube')}
                          className={cn(
                            'rounded-full px-3 py-1 transition-colors cursor-pointer',
                            engine === 'youtube'
                              ? 'bg-ink text-canvas font-bold'
                              : 'text-ink-muted hover:text-ink',
                          )}
                        >
                          YouTube Player
                        </button>
                      </div>
                    ) : null}

                    {session.spotify.profileUrl ? (
                      <a
                        href={session.spotify.profileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface px-3.5 py-1.5 studio-type-mono text-[10px] uppercase text-ink-muted hover:text-ink transition-colors"
                      >
                        <span>Spotify Profile</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => void handleDisconnectSpotify()}
                      disabled={disconnecting === 'spotify'}
                      className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface px-3.5 py-1.5 studio-type-mono text-[10px] uppercase text-ink-muted hover:text-rose-400 hover:border-rose-500/40 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <LogOut className="h-3 w-3" />
                      <span>
                        {disconnecting === 'spotify' ? 'Signing out...' : 'Logout Spotify'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Spotify Account Metadata Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-2xl border border-hairline bg-surface p-3.5 sm:p-4 min-w-0">
                    <div className="studio-type-mono text-[10px] uppercase text-ink-muted">Plan</div>
                    <div className="font-display text-base sm:text-lg font-extrabold text-ink capitalize mt-0.5 truncate">
                      {session.spotify.product || 'Standard'}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-hairline bg-surface p-3.5 sm:p-4 min-w-0">
                    <div className="studio-type-mono text-[10px] uppercase text-ink-muted">
                      Region
                    </div>
                    <div className="font-display text-base sm:text-lg font-extrabold text-ink uppercase mt-0.5 truncate">
                      {session.spotify.country || 'Global'}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-hairline bg-surface p-3.5 sm:p-4 min-w-0">
                    <div className="studio-type-mono text-[10px] uppercase text-ink-muted">
                      Followers
                    </div>
                    <div className="font-display text-base sm:text-lg font-extrabold text-ink mt-0.5 truncate">
                      {(session.spotify.followers ?? 0).toLocaleString()}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-hairline bg-surface p-3.5 sm:p-4 min-w-0">
                    <div className="studio-type-mono text-[10px] uppercase text-ink-muted">
                      Web Playback
                    </div>
                    <div className="font-display text-base sm:text-lg font-extrabold text-emerald-400 mt-0.5 truncate">
                      {spotifySdk.status === 'ready'
                        ? 'SDK Ready'
                        : session.spotify.product === 'premium'
                          ? 'Connecting'
                          : 'YouTube Mode'}
                    </div>
                  </div>
                </div>

                {/* Top Artists Chips */}
                {session.spotify.topArtists.length > 0 ? (
                  <div className="space-y-3">
                    <h3 className="studio-type-mono text-[11px] uppercase font-bold text-ink-muted flex items-center gap-2">
                      <Sparkles className="h-3.5 w-3.5 text-accent" />
                      <span>Your Current Top Artists</span>
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                      {session.spotify.topArtists.map((artist) => (
                        <a
                          key={artist.id}
                          href={artist.spotifyUrl || '#'}
                          target={artist.spotifyUrl ? '_blank' : undefined}
                          rel={artist.spotifyUrl ? 'noreferrer' : undefined}
                          className="group rounded-2xl border border-hairline bg-surface p-3.5 flex flex-col items-center text-center gap-2.5 hover:border-ink/40 transition-colors"
                        >
                          <div className="h-14 w-14 rounded-full overflow-hidden bg-zinc-950 border border-hairline">
                            {artist.imageUrl ? (
                              <img
                                src={artist.imageUrl}
                                alt={artist.name}
                                className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-ink-muted">
                                <User className="h-5 w-5" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 w-full">
                            <div className="font-display text-xs font-bold text-ink truncate">
                              {artist.name}
                            </div>
                            {artist.followers ? (
                              <div className="studio-type-mono text-[9px] text-ink-muted">
                                {artist.followers} followers
                              </div>
                            ) : null}
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                ) : null}

                {/* Top Tracks & Recently Played Two-Column Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {session.spotify.topTracks.length > 0 ? (
                    <div className="space-y-3">
                      <h3 className="studio-type-mono text-[11px] uppercase font-bold text-ink-muted">
                        Your Top Tracks (Click to Play)
                      </h3>
                      <div className="rounded-3xl border border-hairline bg-surface overflow-hidden divide-y divide-hairline/70">
                        {session.spotify.topTracks.map((track) =>
                          renderTrackRow(track, session.spotify!.topTracks),
                        )}
                      </div>
                    </div>
                  ) : null}

                  {session.spotify.recentlyPlayed.length > 0 ? (
                    <div className="space-y-3">
                      <h3 className="studio-type-mono text-[11px] uppercase font-bold text-ink-muted">
                        Your Recently Played
                      </h3>
                      <div className="rounded-3xl border border-hairline bg-surface overflow-hidden divide-y divide-hairline/70">
                        {session.spotify.recentlyPlayed.map((track) =>
                          renderTrackRow(track, session.spotify!.recentlyPlayed),
                        )}
                      </div>
                    </div>
                  ) : null}
                </div>
              </section>
            ) : null}

            {/* ============================================================== */}
            {/*                    YOUTUBE ACCOUNT SECTION                     */}
            {/* ============================================================== */}
            {session.youtube ? (
              <section className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline/70 pb-4">
                  <div className="space-y-1">
                    <Eyebrow withRule>YouTube Account</Eyebrow>
                    <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-ink">
                      {session.youtube.channelTitle || session.youtube.displayName}
                    </h2>
                    {session.youtube.channelHandle ? (
                      <p className="studio-type-mono text-xs text-ink-muted">
                        {session.youtube.channelHandle}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {session.youtube.channelUrl ? (
                      <a
                        href={session.youtube.channelUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface px-3.5 py-1.5 studio-type-mono text-[10px] uppercase text-ink-muted hover:text-ink transition-colors"
                      >
                        <span>YouTube Channel</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => void handleDisconnectYouTube()}
                      disabled={disconnecting === 'youtube'}
                      className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface px-3.5 py-1.5 studio-type-mono text-[10px] uppercase text-ink-muted hover:text-rose-400 hover:border-rose-500/40 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <LogOut className="h-3 w-3" />
                      <span>
                        {disconnecting === 'youtube' ? 'Signing out...' : 'Logout YouTube'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* YouTube Channel Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="rounded-2xl border border-hairline bg-surface p-4">
                    <div className="studio-type-mono text-[10px] uppercase text-ink-muted">
                      Subscribers
                    </div>
                    <div className="font-display text-lg font-extrabold text-ink mt-0.5">
                      {session.youtube.subscriberCount || 'Private'}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-hairline bg-surface p-4">
                    <div className="studio-type-mono text-[10px] uppercase text-ink-muted">
                      Uploads
                    </div>
                    <div className="font-display text-lg font-extrabold text-ink mt-0.5">
                      {session.youtube.videoCount || '0'}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-hairline bg-surface p-4 col-span-2 sm:col-span-1">
                    <div className="studio-type-mono text-[10px] uppercase text-ink-muted">
                      Liked Library
                    </div>
                    <div className="font-display text-lg font-extrabold text-rose-400 mt-0.5">
                      {session.youtube.likedVideos.length} Playable Ready
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {session.youtube.likedVideos.length > 0 ? (
                    <div className="space-y-3">
                      <h3 className="studio-type-mono text-[11px] uppercase font-bold text-ink-muted">
                        Your Liked YouTube Songs &amp; Videos (Click to Stream Audio)
                      </h3>
                      <div className="rounded-3xl border border-hairline bg-surface overflow-hidden divide-y divide-hairline/70">
                        {session.youtube.likedVideos.map((vid) =>
                          renderTrackRow(vid, session.youtube!.likedVideos),
                        )}
                      </div>
                    </div>
                  ) : null}

                  {session.youtube.playlists.length > 0 ? (
                    <div className="space-y-3">
                      <h3 className="studio-type-mono text-[11px] uppercase font-bold text-ink-muted flex items-center gap-2">
                        <ListMusic className="h-3.5 w-3.5 text-rose-400" />
                        <span>Your YouTube Playlists</span>
                      </h3>
                      <div className="rounded-3xl border border-hairline bg-surface overflow-hidden divide-y divide-hairline/70">
                        {session.youtube.playlists.map((pl) => (
                          <a
                            key={pl.id}
                            href={pl.url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-surface-elevated/60 transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <div className="h-10 w-10 shrink-0 rounded-xl overflow-hidden bg-zinc-950 border border-hairline/70">
                                {pl.imageUrl ? (
                                  <img
                                    src={pl.imageUrl}
                                    alt={pl.title}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center text-ink-muted">
                                    <ListMusic className="h-4 w-4" />
                                  </div>
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="font-display text-sm font-bold text-ink truncate">
                                  {pl.title}
                                </div>
                                <div className="studio-type-mono text-[10px] text-ink-muted">
                                  {pl.itemCount} items
                                </div>
                              </div>
                            </div>
                            <ExternalLink className="h-3.5 w-3.5 text-ink-muted shrink-0" />
                          </a>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              </section>
            ) : null}
          </>
        )}
      </Container>
    </div>
  );
}
