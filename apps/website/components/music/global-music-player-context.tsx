'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ChevronUp,
  Disc3,
  Pause,
  Play,
  RefreshCw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { type AlbumPalette, useAlbumPalette } from '@/lib/album-color';
import {
  AdaptiveEqualizerBars,
  AdaptiveRangeSlider,
  type SpotifyWebPlayerController,
  type UnifiedFullDeckController,
  useSpotifyWebPlayer,
} from '@/features/music/spotify-web-player';
import {
  type YouTubeMusicPlayerController,
  useYouTubeMusicPlayer,
} from '@/features/music/youtube-music-player';

export type MusicEngineMode = 'youtube' | 'spotify';

export interface GlobalMusicTrackSelection {
  id: string;
  title: string;
  artist: string;
  album: string;
  imageUrl?: string | undefined;
  spotifyUrl?: string | undefined;
  youtubeVideoId?: string | undefined;
}

export function toSpotifyEmbedUrl(spotifyUrl?: string | undefined): string | null {
  if (!spotifyUrl) return null;
  const match = spotifyUrl.match(
    /^https:\/\/open\.spotify\.com\/(track|album|artist|playlist)\/([a-zA-Z0-9]+)/,
  );
  if (!match) return null;
  const [, type, id] = match;
  return `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=0`;
}

function formatMs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

interface GlobalMusicPlayerContextValue {
  isMiniPlayerOpen: boolean;
  setMiniPlayerOpen: (open: boolean) => void;
  toggleMiniPlayer: () => void;
  engine: MusicEngineMode;
  setEngine: (mode: MusicEngineMode) => void;
  selectedTrack: GlobalMusicTrackSelection | null;
  setSelectedTrack: (track: GlobalMusicTrackSelection) => void;
  albumPalette: AlbumPalette;
  spotifyConnected: boolean;
  spotifySdk: SpotifyWebPlayerController;
  youtubePlayer: YouTubeMusicPlayerController;
  unifiedPlayer: UnifiedFullDeckController;
  playTrack: (
    track: GlobalMusicTrackSelection,
    queue?: GlobalMusicTrackSelection[],
    openMiniPlayer?: boolean,
  ) => Promise<void>;
}

const GlobalMusicPlayerContext = createContext<GlobalMusicPlayerContextValue | null>(null);

export function GlobalMusicPlayerProvider({ children }: { children: React.ReactNode }) {
  const [isMiniPlayerOpen, setMiniPlayerOpen] = useState(false);
  // Logged-in Spotify Premium visitors auto-upgrade to 'spotify'; guests default to full-length 'youtube'
  const [engine, setEngineState] = useState<MusicEngineMode>('youtube');
  const userManuallyPickedEngineRef = useRef(false);
  const [selectedTrack, setSelectedTrack] = useState<GlobalMusicTrackSelection | null>(null);
  const [spotifyConnected, setSpotifyConnected] = useState(false);

  const youtubePlayer = useYouTubeMusicPlayer();
  const spotifySdk = useSpotifyWebPlayer(true);

  useEffect(() => {
    if (spotifySdk.status === 'ready' && !userManuallyPickedEngineRef.current) {
      setEngineState('spotify');
    } else if (spotifySdk.status !== 'ready' && engine === 'spotify') {
      setEngineState('youtube');
    }
  }, [spotifySdk.status, engine]);

  const effectiveEngine: MusicEngineMode =
    engine === 'spotify' && spotifySdk.status === 'ready' ? 'spotify' : 'youtube';

  const setEngine = useCallback(
    (nextMode: MusicEngineMode) => {
      userManuallyPickedEngineRef.current = true;
      if (nextMode === 'spotify') {
        youtubePlayer.stop();
      } else if (spotifySdk.isPlaying) {
        void spotifySdk.togglePlay();
      }
      setEngineState(nextMode);
    },
    [youtubePlayer, spotifySdk],
  );

  const activeTrack =
    effectiveEngine === 'spotify'
      ? spotifySdk.currentTrack ?? selectedTrack
      : youtubePlayer.currentTrack ?? selectedTrack;

  const albumPalette = useAlbumPalette(activeTrack?.imageUrl);

  // Hydrate initial track on mount so the navbar mini-player works on every page
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/spotify/now-playing', { cache: 'no-store' });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          connected?: boolean;
          track?: {
            title: string;
            artist: string;
            album: string;
            imageUrl?: string;
            spotifyUrl?: string;
          } | null;
          fallbackTrack?: {
            title: string;
            artist: string;
            album: string;
            imageUrl?: string;
            spotifyUrl?: string;
          } | null;
        };
        if (cancelled) return;
        setSpotifyConnected(Boolean(data.connected));
        const picked = data.track ?? data.fallbackTrack;
        if (picked) {
          setSelectedTrack((prev) =>
            prev
              ? prev
              : {
                  id: 'spotify-initial',
                  title: picked.title,
                  artist: picked.artist,
                  album: picked.album,
                  imageUrl: picked.imageUrl,
                  spotifyUrl: picked.spotifyUrl,
                },
          );
        }
      } catch {
        // ignore network errors
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const toggleMiniPlayer = useCallback(() => {
    setMiniPlayerOpen((prev) => !prev);
  }, []);

  const playTrack = useCallback(
    async (
      track: GlobalMusicTrackSelection,
      queue?: GlobalMusicTrackSelection[],
      openMiniPlayer: boolean = true,
    ) => {
      setSelectedTrack(track);
      if (openMiniPlayer) {
        setMiniPlayerOpen(true);
      }

      // Direct YouTube Search selection always streams in YouTube Audio mode
      if (track.youtubeVideoId) {
        if (spotifySdk.isPlaying) {
          void spotifySdk.togglePlay();
        }
        setEngineState('youtube');
        await youtubePlayer.playTrack(track, queue);
        return;
      }

      if (effectiveEngine === 'spotify' && track.spotifyUrl) {
        youtubePlayer.stop();
        const queueUrls = (queue ?? [])
          .map((q) => q.spotifyUrl)
          .filter((u): u is string => Boolean(u));
        await spotifySdk.playFromSpotifyUrl(track.spotifyUrl, queueUrls);
        return;
      }

      // Full-length YouTube Audio playback (works for every visitor without login)
      if (effectiveEngine === 'spotify') {
        setEngineState('youtube');
      }
      await youtubePlayer.playTrack(track, queue);
    },
    [effectiveEngine, spotifySdk, youtubePlayer],
  );

  const unifiedPlayer = useMemo<UnifiedFullDeckController>(() => {
    if (effectiveEngine === 'spotify') {
      return {
        isPlaying: spotifySdk.isPlaying,
        isLoading: spotifySdk.isLoading,
        errorMessage: spotifySdk.errorMessage,
        currentTrack: spotifySdk.currentTrack,
        positionMs: spotifySdk.positionMs,
        durationMs: spotifySdk.durationMs,
        volume: spotifySdk.volume,
        isMuted: spotifySdk.isMuted,
        canSkipPrevious: Boolean(spotifySdk.currentTrack),
        canSkipNext: Boolean(spotifySdk.currentTrack),
        togglePlay: spotifySdk.togglePlay,
        nextTrack: spotifySdk.nextTrack,
        previousTrack: spotifySdk.previousTrack,
        seek: spotifySdk.seek,
        setVolume: spotifySdk.setVolume,
        toggleMute: spotifySdk.toggleMute,
        disconnect: spotifySdk.disconnect,
      };
    }

    return {
      isPlaying: youtubePlayer.isPlaying,
      isLoading: youtubePlayer.isLoading,
      errorMessage: youtubePlayer.errorMessage,
      currentTrack: youtubePlayer.currentTrack,
      positionMs: youtubePlayer.positionMs,
      durationMs: youtubePlayer.durationMs,
      volume: youtubePlayer.volume,
      isMuted: youtubePlayer.isMuted,
      canSkipPrevious: youtubePlayer.canSkipPrevious,
      canSkipNext: youtubePlayer.canSkipNext,
      sourceIndex: youtubePlayer.sourceIndex,
      sourceCount: youtubePlayer.sourceCount,
      activeSourceLabel: youtubePlayer.activeSourceLabel,
      togglePlay: youtubePlayer.togglePlay,
      nextTrack: youtubePlayer.nextTrack,
      previousTrack: youtubePlayer.previousTrack,
      cycleAudioSource: youtubePlayer.cycleAudioSource,
      seek: youtubePlayer.seek,
      setVolume: youtubePlayer.setVolume,
      toggleMute: youtubePlayer.toggleMute,
    };
  }, [effectiveEngine, spotifySdk, youtubePlayer]);

  const value = useMemo<GlobalMusicPlayerContextValue>(
    () => ({
      isMiniPlayerOpen,
      setMiniPlayerOpen,
      toggleMiniPlayer,
      engine: effectiveEngine,
      setEngine,
      selectedTrack,
      setSelectedTrack,
      albumPalette,
      spotifyConnected,
      spotifySdk,
      youtubePlayer,
      unifiedPlayer,
      playTrack,
    }),
    [
      isMiniPlayerOpen,
      toggleMiniPlayer,
      effectiveEngine,
      setEngine,
      selectedTrack,
      albumPalette,
      spotifyConnected,
      spotifySdk,
      youtubePlayer,
      unifiedPlayer,
      playTrack,
    ],
  );

  return (
    <GlobalMusicPlayerContext.Provider value={value}>
      {children}
    </GlobalMusicPlayerContext.Provider>
  );
}

export function useGlobalMusicPlayer(): GlobalMusicPlayerContextValue {
  const ctx = useContext(GlobalMusicPlayerContext);
  if (!ctx) {
    throw new Error('useGlobalMusicPlayer must be used within a GlobalMusicPlayerProvider');
  }
  return ctx;
}

/* -------------------------------------------------------------------------- */
/*          Minimal Adaptive-Color Floating Glass Mini-Player                 */
/* -------------------------------------------------------------------------- */

export function GlobalMusicMiniPlayer() {
  const pathname = usePathname() ?? '/';
  const {
    isMiniPlayerOpen,
    setMiniPlayerOpen,
    selectedTrack,
    albumPalette,
    unifiedPlayer,
    playTrack,
  } = useGlobalMusicPlayer();
  const [compactDismissed, setCompactDismissed] = useState(false);

  const currentTrackId = unifiedPlayer.currentTrack?.id;
  useEffect(() => {
    if (currentTrackId || unifiedPlayer.isPlaying) {
      setCompactDismissed(false);
    }
  }, [currentTrackId, unifiedPlayer.isPlaying]);

  const hasActivePlayback = Boolean(
    unifiedPlayer.currentTrack || unifiedPlayer.isPlaying || unifiedPlayer.isLoading,
  );
  const showMobileCompactPill =
    !isMiniPlayerOpen &&
    hasActivePlayback &&
    !compactDismissed &&
    !pathname.startsWith('/music');

  if (!isMiniPlayerOpen && !showMobileCompactPill) return null;

  const activeTrack = unifiedPlayer.currentTrack ?? selectedTrack;
  const duration = unifiedPlayer.durationMs || 0;
  const position = Math.min(unifiedPlayer.positionMs, duration || unifiedPlayer.positionMs);
  const progressPct = duration > 0 ? Math.min(100, (position / duration) * 100) : 0;

  // Option 2: Slim 1-row Auto-Docked Now-Playing Pill on mobile across other pages
  if (showMobileCompactPill) {
    return (
      <aside
        aria-label="Now playing mini bar"
        className="sm:hidden fixed bottom-[calc(4.85rem+env(safe-area-inset-bottom,0px))] left-1/2 -translate-x-1/2 z-40 w-[min(420px,calc(100vw-1.5rem))] overflow-hidden rounded-full bg-surface/90 backdrop-blur-2xl transition-all duration-500"
        style={{
          border: `1px solid ${albumPalette.border}`,
          boxShadow: `0 16px 40px -12px rgba(0, 0, 0, 0.5), 0 0 28px -12px ${albumPalette.glow}`,
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: `radial-gradient(circle at 12% 50%, ${albumPalette.tintSoft}, transparent 60%)`,
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] bg-ink/10"
        >
          <div
            className="h-full transition-[width] duration-200"
            style={{
              width: `${progressPct}%`,
              backgroundImage: `linear-gradient(90deg, ${albumPalette.primary}, ${albumPalette.secondary})`,
            }}
          />
        </div>

        <div className="relative z-1 flex items-center justify-between gap-2 px-2.5 py-1.5">
          <button
            type="button"
            onClick={() => setMiniPlayerOpen(true)}
            aria-label="Expand full mini-player"
            className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
          >
            <span
              className="relative h-9 w-9 shrink-0 rounded-full overflow-hidden bg-zinc-950 anim-vinyl-spin"
              style={{
                animationPlayState: unifiedPlayer.isPlaying ? 'running' : 'paused',
                border: `1px solid ${albumPalette.border}`,
              }}
            >
              {activeTrack?.imageUrl ? (
                <img
                  src={activeTrack.imageUrl}
                  alt={activeTrack.album}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-ink-muted">
                  <Disc3 className="h-4 w-4" />
                </span>
              )}
              <span className="absolute inset-0 m-auto h-2 w-2 rounded-full bg-zinc-950/90 ring-1 ring-white/25" />
            </span>

            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5">
                <AdaptiveEqualizerBars
                  isPlaying={unifiedPlayer.isPlaying}
                  palette={albumPalette}
                  bars={3}
                  heightClass="h-2.5"
                />
                <span className="font-display text-xs font-bold text-ink truncate">
                  {activeTrack?.title ?? 'Now Playing'}
                </span>
              </span>
              <span className="block text-[11px] text-ink-muted truncate">
                {unifiedPlayer.isLoading
                  ? 'Loading audio...'
                  : activeTrack?.artist ?? 'Tap to expand'}
              </span>
            </span>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (unifiedPlayer.currentTrack) {
                  void unifiedPlayer.togglePlay();
                } else if (selectedTrack) {
                  void playTrack(selectedTrack, [selectedTrack], false);
                }
              }}
              aria-label={unifiedPlayer.isPlaying ? 'Pause' : 'Play'}
              className="flex h-9 w-9 items-center justify-center rounded-full cursor-pointer transition-transform active:scale-95"
              style={{
                backgroundImage: `linear-gradient(135deg, ${albumPalette.primary}, ${albumPalette.secondary})`,
                color: albumPalette.onPrimary,
              }}
            >
              {unifiedPlayer.isLoading ? (
                <span className="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
              ) : unifiedPlayer.isPlaying ? (
                <Pause className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Play className="h-3.5 w-3.5 translate-x-0.5 fill-current" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setMiniPlayerOpen(true)}
              aria-label="Expand mini-player controls"
              className="flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:text-ink cursor-pointer"
            >
              <ChevronUp className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setCompactDismissed(true)}
              aria-label="Dismiss now playing pill"
              className="flex h-7 w-7 items-center justify-center rounded-full text-ink-muted/70 hover:text-ink cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>
    );
  }

  return (
    <aside
      aria-label="Global music mini-player"
      className="fixed bottom-[calc(4.85rem+env(safe-area-inset-bottom,0px))] sm:bottom-24 md:bottom-28 left-1/2 -translate-x-1/2 z-40 w-[min(680px,calc(100vw-1.5rem))] overflow-hidden rounded-3xl sm:rounded-full bg-surface/85 backdrop-blur-2xl transition-all duration-700"
      style={{
        border: `1px solid ${albumPalette.border}`,
        boxShadow: `0 22px 54px -16px rgba(0, 0, 0, 0.55), 0 0 36px -14px ${albumPalette.glow}`,
      }}
    >
      {/* Soft Album-Art Ambient Wash */}
      {activeTrack?.imageUrl ? (
        <img
          src={activeTrack.imageUrl}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -inset-8 h-[160%] w-[120%] object-cover opacity-20 blur-3xl saturate-150 transition-opacity duration-700"
        />
      ) : null}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{
          backgroundImage: `radial-gradient(circle at 12% 50%, ${albumPalette.tintSoft}, transparent 55%), radial-gradient(circle at 88% 50%, ${albumPalette.tintSecondary}, transparent 55%)`,
        }}
      />

      {/* Interactive Hairline Progress Bar along Bottom Edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 right-0 h-[2.5px] bg-ink/10"
      >
        <div
          className="h-full transition-[width] duration-200"
          style={{
            width: `${progressPct}%`,
            backgroundImage: `linear-gradient(90deg, ${albumPalette.primary}, ${albumPalette.secondary})`,
          }}
        />
      </div>

      <div className="relative z-1 flex flex-col gap-2.5 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-4 sm:py-2.5">
        {/* Top Row (Mobile) / Left+Right Wrapper */}
        <div className="flex items-center justify-between gap-2.5 min-w-0 sm:flex-1">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <Link
              href="/music"
              title="Open Music Universe"
              className="relative h-10 w-10 shrink-0 rounded-full overflow-hidden bg-zinc-950 anim-vinyl-spin"
              style={{
                animationPlayState: unifiedPlayer.isPlaying ? 'running' : 'paused',
                border: `1px solid ${albumPalette.border}`,
              }}
            >
              {activeTrack?.imageUrl ? (
                <img
                  src={activeTrack.imageUrl}
                  alt={activeTrack.album}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-ink-muted">
                  <Disc3 className="h-4 w-4" />
                </div>
              )}
              <span className="absolute inset-0 m-auto h-2.5 w-2.5 rounded-full bg-zinc-950/90 ring-1 ring-white/25" />
            </Link>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <AdaptiveEqualizerBars
                  isPlaying={unifiedPlayer.isPlaying}
                  palette={albumPalette}
                  bars={3}
                  heightClass="h-3"
                />
                <span className="font-display text-sm font-bold text-ink truncate">
                  {activeTrack?.title ?? 'Ready to Play'}
                </span>
              </div>
              <p className="text-xs text-ink-muted truncate">
                {unifiedPlayer.isLoading
                  ? 'Loading full audio...'
                  : activeTrack?.artist ?? 'Open /music to pick a track'}
              </p>
            </div>
          </div>

          {/* Mobile-only top-right Source Switcher & Close */}
          <div className="flex items-center gap-1 shrink-0 sm:hidden">
            {unifiedPlayer.cycleAudioSource && (unifiedPlayer.sourceCount ?? 0) > 1 ? (
              <button
                type="button"
                onClick={() => unifiedPlayer.cycleAudioSource?.()}
                aria-label="Switch audio source"
                className="flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-ink/8 cursor-pointer transition-colors"
              >
                <RefreshCw
                  className="h-3.5 w-3.5"
                  style={{ color: albumPalette.primary }}
                />
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setMiniPlayerOpen(false)}
              aria-label="Hide mini-player"
              className="flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-ink/8 cursor-pointer transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mobile-only Interactive Seek + Transport Row */}
        <div className="flex items-center gap-2.5 sm:hidden">
          <span className="studio-type-mono text-[10px] tabular-nums text-ink-muted shrink-0">
            {formatMs(position)}
          </span>
          <div className="flex-1 min-w-0">
            <AdaptiveRangeSlider
              value={position}
              max={duration || 100}
              step={500}
              disabled={!unifiedPlayer.currentTrack || duration === 0}
              palette={albumPalette}
              ariaLabel="Seek track position"
              compact
              onChange={(next) => void unifiedPlayer.seek(next)}
            />
          </div>
          <span className="studio-type-mono text-[10px] tabular-nums text-ink-muted shrink-0">
            {duration > 0 ? formatMs(duration) : '--:--'}
          </span>
          <div className="flex items-center gap-1 shrink-0 pl-1">
            <button
              type="button"
              onClick={() => void unifiedPlayer.previousTrack()}
              disabled={!unifiedPlayer.canSkipPrevious}
              aria-label="Previous track"
              className="flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-ink/8 disabled:opacity-30 cursor-pointer transition-colors"
            >
              <SkipBack className="h-3.5 w-3.5 fill-current" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (unifiedPlayer.currentTrack) {
                  void unifiedPlayer.togglePlay();
                } else if (selectedTrack) {
                  void playTrack(selectedTrack, [selectedTrack], true);
                }
              }}
              aria-label={unifiedPlayer.isPlaying ? 'Pause' : 'Play full track'}
              className="flex h-9 w-9 items-center justify-center rounded-full cursor-pointer transition-transform active:scale-95"
              style={{
                backgroundImage: `linear-gradient(135deg, ${albumPalette.primary}, ${albumPalette.secondary})`,
                color: albumPalette.onPrimary,
                boxShadow: `0 6px 20px -4px ${albumPalette.glow}`,
              }}
            >
              {unifiedPlayer.isLoading ? (
                <span className="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
              ) : unifiedPlayer.isPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="h-4 w-4 translate-x-0.5 fill-current" />
              )}
            </button>
            <button
              type="button"
              onClick={() => void unifiedPlayer.nextTrack()}
              disabled={!unifiedPlayer.canSkipNext}
              aria-label="Next track"
              className="flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-ink/8 disabled:opacity-30 cursor-pointer transition-colors"
            >
              <SkipForward className="h-3.5 w-3.5 fill-current" />
            </button>
          </div>
        </div>

        {/* Desktop Transport + Volume + Close (sm+ untouched) */}
        <div className="hidden sm:flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => void unifiedPlayer.previousTrack()}
            disabled={!unifiedPlayer.canSkipPrevious}
            aria-label="Previous track"
            className="flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-ink/8 disabled:opacity-30 cursor-pointer transition-colors"
          >
            <SkipBack className="h-3.5 w-3.5 fill-current" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (unifiedPlayer.currentTrack) {
                void unifiedPlayer.togglePlay();
              } else if (selectedTrack) {
                void playTrack(selectedTrack, [selectedTrack], true);
              }
            }}
            aria-label={unifiedPlayer.isPlaying ? 'Pause' : 'Play full track'}
            className="flex h-9 w-9 items-center justify-center rounded-full cursor-pointer transition-transform hover:scale-105 active:scale-95"
            style={{
              backgroundImage: `linear-gradient(135deg, ${albumPalette.primary}, ${albumPalette.secondary})`,
              color: albumPalette.onPrimary,
              boxShadow: `0 6px 20px -4px ${albumPalette.glow}`,
            }}
          >
            {unifiedPlayer.isLoading ? (
              <span className="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
            ) : unifiedPlayer.isPlaying ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="h-4 w-4 translate-x-0.5 fill-current" />
            )}
          </button>
          <button
            type="button"
            onClick={() => void unifiedPlayer.nextTrack()}
            disabled={!unifiedPlayer.canSkipNext}
            aria-label="Next track"
            className="flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-ink/8 disabled:opacity-30 cursor-pointer transition-colors"
          >
            <SkipForward className="h-3.5 w-3.5 fill-current" />
          </button>
        </div>

        <div className="hidden sm:flex items-center gap-2.5 shrink-0">
          <span className="studio-type-mono text-[10px] tabular-nums text-ink-muted">
            {formatMs(position)} / {duration > 0 ? formatMs(duration) : '--:--'}
          </span>
          <div className="hidden md:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void unifiedPlayer.toggleMute()}
              aria-label={unifiedPlayer.isMuted ? 'Unmute' : 'Mute'}
              className="text-ink-muted hover:text-ink cursor-pointer"
            >
              {unifiedPlayer.isMuted || unifiedPlayer.volume === 0 ? (
                <VolumeX className="h-3.5 w-3.5" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" style={{ color: albumPalette.primary }} />
              )}
            </button>
            <div className="w-14">
              <AdaptiveRangeSlider
                value={unifiedPlayer.isMuted ? 0 : unifiedPlayer.volume}
                max={1}
                step={0.05}
                palette={albumPalette}
                ariaLabel="Volume"
                compact
                onChange={(next) => void unifiedPlayer.setVolume(next)}
              />
            </div>
          </div>
          {unifiedPlayer.cycleAudioSource && (unifiedPlayer.sourceCount ?? 0) > 1 ? (
            <button
              type="button"
              onClick={() => unifiedPlayer.cycleAudioSource?.()}
              title={
                unifiedPlayer.activeSourceLabel
                  ? `Switch audio (${(unifiedPlayer.sourceIndex ?? 0) + 1}/${unifiedPlayer.sourceCount}) · ${unifiedPlayer.activeSourceLabel}`
                  : 'Switch audio source'
              }
              aria-label="Switch audio source"
              className="flex h-7 w-7 items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-ink/8 cursor-pointer transition-colors"
            >
              <RefreshCw
                className="h-3.5 w-3.5"
                style={{ color: albumPalette.primary }}
              />
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setMiniPlayerOpen(false)}
            aria-label="Hide mini-player"
            className="flex h-7 w-7 items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-ink/8 cursor-pointer transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
}
