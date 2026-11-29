'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Disc3,
  ExternalLink,
  LogOut,
  Pause,
  Play,
  RefreshCw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { type AlbumPalette, DEFAULT_ALBUM_PALETTE } from '@/lib/album-color';

/* -------------------------------------------------------------------------- */
/*                       Spotify Web Playback SDK Types                       */
/* -------------------------------------------------------------------------- */

interface SpotifySdkTrack {
  id: string | null;
  uri: string;
  name: string;
  duration_ms: number;
  artists: Array<{ name: string; uri: string }>;
  album: {
    name: string;
    uri: string;
    images: Array<{ url: string }>;
  };
}

interface SpotifyPlaybackState {
  paused: boolean;
  position: number;
  duration: number;
  track_window: {
    current_track: SpotifySdkTrack;
    previous_tracks: SpotifySdkTrack[];
    next_tracks: SpotifySdkTrack[];
  };
}

interface SpotifySdkPlayer {
  connect: () => Promise<boolean>;
  disconnect: () => void;
  activateElement?: () => Promise<void>;
  resume?: () => Promise<void>;
  togglePlay: () => Promise<void>;
  previousTrack: () => Promise<void>;
  nextTrack: () => Promise<void>;
  seek: (positionMs: number) => Promise<void>;
  setVolume: (volume: number) => Promise<void>;
  addListener: (event: string, cb: (payload: unknown) => void) => boolean;
}

interface SpotifyNamespace {
  Player: new (options: {
    name: string;
    getOAuthToken: (cb: (token: string) => void) => void;
    volume?: number;
  }) => SpotifySdkPlayer;
}

declare global {
  interface Window {
    Spotify?: SpotifyNamespace;
    onSpotifyWebPlaybackSDKReady?: () => void;
  }
}

export interface SpotifyWebPlayerTrack {
  id: string;
  uri: string;
  title: string;
  artist: string;
  album: string;
  imageUrl?: string | undefined;
  spotifyUrl?: string | undefined;
  durationMs: number;
}

export type SpotifySdkStatus =
  | 'checking'
  | 'disconnected'
  | 'connecting'
  | 'ready'
  | 'premium_required'
  | 'error';

export function toSpotifyUri(spotifyUrl?: string | undefined): string | null {
  if (!spotifyUrl) return null;
  const match = spotifyUrl.match(
    /^https:\/\/open\.spotify\.com\/(track|album|artist|playlist)\/([a-zA-Z0-9]+)/,
  );
  if (!match) return null;
  const [, type, id] = match;
  return `spotify:${type}:${id}`;
}

export function getSpotifyPlayerLoginHref(): string {
  return '/api/spotify/login?mode=player';
}

function formatMs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/* -------------------------------------------------------------------------- */
/*                     useSpotifyWebPlayer React Hook                         */
/* -------------------------------------------------------------------------- */

export interface SpotifyWebPlayerController {
  status: SpotifySdkStatus;
  isLoading: boolean;
  errorMessage: string | null;
  deviceId: string | null;
  isPlaying: boolean;
  currentTrack: SpotifyWebPlayerTrack | null;
  positionMs: number;
  durationMs: number;
  volume: number;
  isMuted: boolean;
  playFromSpotifyUrl: (spotifyUrl: string, queueTrackUrls?: string[]) => Promise<boolean>;
  togglePlay: () => Promise<void>;
  nextTrack: () => Promise<void>;
  previousTrack: () => Promise<void>;
  seek: (ms: number) => Promise<void>;
  setVolume: (vol: number) => Promise<void>;
  toggleMute: () => Promise<void>;
  disconnect: () => Promise<void>;
}

export function useSpotifyWebPlayer(enabled: boolean): SpotifyWebPlayerController {
  const [status, setStatus] = useState<SpotifySdkStatus>(enabled ? 'checking' : 'disconnected');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTrack, setCurrentTrack] = useState<SpotifyWebPlayerTrack | null>(null);
  const [positionMs, setPositionMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const [volume, setVolumeState] = useState(0.75);
  const [isMuted, setIsMuted] = useState(false);

  const playerRef = useRef<SpotifySdkPlayer | null>(null);
  const tokenRef = useRef<string | null>(null);
  const lastVolumeRef = useRef(0.75);

  const fetchFreshToken = useCallback(async (): Promise<{
    token: string | null;
    connected: boolean;
    hasStreamingScope: boolean;
  }> => {
    try {
      const res = await fetch('/api/spotify/player-token', { cache: 'no-store' });
      if (!res.ok) return { token: null, connected: false, hasStreamingScope: false };
      const data = (await res.json()) as {
        connected?: boolean;
        hasStreamingScope?: boolean;
        accessToken?: string | null;
      };
      const token = data.accessToken ?? null;
      tokenRef.current = token;
      return {
        token,
        connected: Boolean(data.connected && token),
        hasStreamingScope: Boolean(data.hasStreamingScope),
      };
    } catch {
      return { token: null, connected: false, hasStreamingScope: false };
    }
  }, []);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') {
      setStatus('disconnected');
      return;
    }

    let cancelled = false;

    const initPlayer = () => {
      if (cancelled || !window.Spotify || playerRef.current) return;

      const player = new window.Spotify.Player({
        name: 'Arpan Studio · Music Universe',
        volume: 0.75,
        getOAuthToken: (cb) => {
          void fetchFreshToken().then((res) => {
            if (res.token) cb(res.token);
          });
        },
      });

      player.addListener('ready', (raw) => {
        if (cancelled) return;
        const payload = raw as { device_id?: string };
        if (payload.device_id) {
          const readyDeviceId = payload.device_id;
          setDeviceId(readyDeviceId);
          setStatus('ready');
          setErrorMessage(null);
          // Register this browser device with Spotify Connect so PUT /me/player/play works immediately
          void (async () => {
            const token = tokenRef.current || (await fetchFreshToken()).token;
            if (!token || cancelled) return;
            await fetch('https://api.spotify.com/v1/me/player', {
              method: 'PUT',
              headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ device_ids: [readyDeviceId], play: false }),
            }).catch(() => {});
          })();
        }
      });

      player.addListener('not_ready', () => {
        if (cancelled) return;
        setDeviceId(null);
        setStatus('connecting');
      });

      player.addListener('player_state_changed', (raw) => {
        if (cancelled) return;
        const state = raw as SpotifyPlaybackState | null;
        if (!state) {
          setIsPlaying(false);
          setIsLoading(false);
          return;
        }
        const trk = state.track_window?.current_track;
        if (trk) {
          const trackId = trk.id || trk.uri.split(':').pop() || trk.uri;
          setCurrentTrack({
            id: trackId,
            uri: trk.uri,
            title: trk.name,
            artist: trk.artists.map((a) => a.name).join(', '),
            album: trk.album?.name ?? '',
            imageUrl: trk.album?.images?.[0]?.url,
            spotifyUrl: trackId ? `https://open.spotify.com/track/${trackId}` : undefined,
            durationMs: state.duration || trk.duration_ms || 0,
          });
        }
        setIsLoading(false);
        setIsPlaying(!state.paused);
        setPositionMs(state.position ?? 0);
        setDurationMs(state.duration ?? trk?.duration_ms ?? 0);
      });

      player.addListener('account_error', (raw) => {
        if (cancelled) return;
        const msg = (raw as { message?: string })?.message;
        setIsLoading(false);
        setStatus('premium_required');
        setErrorMessage(
          msg ||
            'Spotify Web Playback SDK requires a Spotify Premium account. Using YouTube audio.',
        );
      });

      player.addListener('authentication_error', (raw) => {
        if (cancelled) return;
        const msg = (raw as { message?: string })?.message;
        setIsLoading(false);
        setStatus('disconnected');
        setErrorMessage(msg || 'Spotify session expired. Click Spotify Login to reconnect.');
      });

      player.addListener('initialization_error', (raw) => {
        if (cancelled) return;
        const msg = (raw as { message?: string })?.message;
        setIsLoading(false);
        setStatus('error');
        setErrorMessage(
          msg ||
            'Browser DRM (Widevine) is disabled. Enable Widevine in brave://settings/extensions for Spotify playback.',
        );
      });

      player.addListener('playback_error', (raw) => {
        if (cancelled) return;
        const msg = (raw as { message?: string })?.message;
        setIsLoading(false);
        setErrorMessage(msg || 'Spotify playback error occurred.');
      });

      playerRef.current = player;
      void player.connect();
    };

    void (async () => {
      setStatus('checking');
      const tokenCheck = await fetchFreshToken();
      if (cancelled) return;

      if (!tokenCheck.connected || !tokenCheck.hasStreamingScope) {
        setStatus('disconnected');
        return;
      }

      setStatus('connecting');

      if (window.Spotify) {
        initPlayer();
        return;
      }

      window.onSpotifyWebPlaybackSDKReady = () => {
        initPlayer();
      };

      const existingScript = document.querySelector<HTMLScriptElement>(
        'script[src="https://sdk.scdn.co/spotify-player.js"]',
      );
      if (!existingScript) {
        const script = document.createElement('script');
        script.src = 'https://sdk.scdn.co/spotify-player.js';
        script.async = true;
        document.body.appendChild(script);
      }
    })();

    return () => {
      cancelled = true;
      if (playerRef.current) {
        playerRef.current.disconnect();
        playerRef.current = null;
      }
    };
  }, [enabled, fetchFreshToken]);

  useEffect(() => {
    if (!isPlaying || durationMs <= 0) return;
    const timer = setInterval(() => {
      setPositionMs((prev) => Math.min(durationMs, prev + 250));
    }, 250);
    return () => clearInterval(timer);
  }, [isPlaying, durationMs]);

  const playFromSpotifyUrl = useCallback(
    async (spotifyUrl: string, queueTrackUrls?: string[]): Promise<boolean> => {
      if (status !== 'ready' || !deviceId) return false;
      const uri = toSpotifyUri(spotifyUrl);
      if (!uri) return false;

      // IMPORTANT: activateElement() must be called synchronously inside the click gesture
      // before any await so Chrome/Brave unlocks the audio element for full playback.
      const activatePromise = playerRef.current?.activateElement?.();
      setIsLoading(true);
      setErrorMessage(null);

      try {
        if (activatePromise) {
          await activatePromise.catch(() => {});
        }

        let token = tokenRef.current;
        if (!token) {
          const fresh = await fetchFreshToken();
          token = fresh.token;
        }
        if (!token) return false;

        let body: Record<string, unknown>;
        if (uri.startsWith('spotify:track:')) {
          const queueUris = (queueTrackUrls ?? [])
            .map((u) => toSpotifyUri(u))
            .filter((u): u is string => Boolean(u && u.startsWith('spotify:track:')));
          const uniqueUris = [uri, ...queueUris.filter((u) => u !== uri)].slice(0, 25);
          body = { uris: uniqueUris };
        } else {
          body = { context_uri: uri };
        }

        const sendPlay = (bearer: string) =>
          fetch(
            `https://api.spotify.com/v1/me/player/play?device_id=${encodeURIComponent(deviceId)}`,
            {
              method: 'PUT',
              headers: {
                Authorization: `Bearer ${bearer}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(body),
            },
          );

        let res = await sendPlay(token);

        // Retry once with a fresh token if expired
        if (res.status === 401) {
          tokenRef.current = null;
          const fresh = await fetchFreshToken();
          if (fresh.token) {
            token = fresh.token;
            res = await sendPlay(token);
          }
        }

        // If Spotify Connect hasn't activated this browser device yet (404), transfer and retry
        if (res.status === 404) {
          await fetch('https://api.spotify.com/v1/me/player', {
            method: 'PUT',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ device_ids: [deviceId], play: false }),
          }).catch(() => {});
          await new Promise((r) => setTimeout(r, 350));
          res = await sendPlay(token);
        }

        if (res.status === 403) {
          setStatus('premium_required');
          setErrorMessage('Full-length Spotify playback requires Spotify Premium.');
          return false;
        }

        if (!res.ok) {
          const errText = await res.text().catch(() => '');
          setErrorMessage(`Could not start Spotify track (${res.status}). ${errText.slice(0, 120)}`);
          return false;
        }

        // Ensure browser audio element actually resumes after remote Play command
        await new Promise((r) => setTimeout(r, 140));
        await playerRef.current?.resume?.().catch(() => {});

        setErrorMessage(null);
        return true;
      } catch {
        setErrorMessage('Network error while starting Spotify playback.');
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [status, deviceId, fetchFreshToken],
  );

  const togglePlay = useCallback(async () => {
    if (!playerRef.current) return;
    const activatePromise = playerRef.current.activateElement?.();
    if (activatePromise) {
      await activatePromise.catch(() => {});
    }
    await playerRef.current.togglePlay();
  }, []);

  const nextTrack = useCallback(async () => {
    await playerRef.current?.nextTrack();
  }, []);

  const previousTrack = useCallback(async () => {
    await playerRef.current?.previousTrack();
  }, []);

  const seek = useCallback(async (ms: number) => {
    setPositionMs(ms);
    await playerRef.current?.seek(ms);
  }, []);

  const setVolume = useCallback(async (vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setVolumeState(clamped);
    setIsMuted(clamped === 0);
    if (clamped > 0) lastVolumeRef.current = clamped;
    await playerRef.current?.setVolume(clamped);
  }, []);

  const toggleMute = useCallback(async () => {
    if (isMuted || volume === 0) {
      const restore = lastVolumeRef.current > 0 ? lastVolumeRef.current : 0.75;
      await setVolume(restore);
    } else {
      lastVolumeRef.current = volume;
      await setVolume(0);
    }
  }, [isMuted, volume, setVolume]);

  const disconnect = useCallback(async () => {
    playerRef.current?.disconnect();
    playerRef.current = null;
    tokenRef.current = null;
    setDeviceId(null);
    setIsLoading(false);
    setIsPlaying(false);
    setCurrentTrack(null);
    setStatus('disconnected');
    setErrorMessage(null);
    await fetch('/api/spotify/player-token', { method: 'DELETE' }).catch(() => {});
  }, []);

  return {
    status,
    isLoading,
    errorMessage,
    deviceId,
    isPlaying,
    currentTrack,
    positionMs,
    durationMs,
    volume,
    isMuted,
    playFromSpotifyUrl,
    togglePlay,
    nextTrack,
    previousTrack,
    seek,
    setVolume,
    toggleMute,
    disconnect,
  };
}

/* -------------------------------------------------------------------------- */
/*              Minimal Adaptive Album-Art UI Primitives                      */
/* -------------------------------------------------------------------------- */

export function AdaptiveEqualizerBars({
  isPlaying,
  palette,
  bars = 3,
  heightClass = 'h-3.5',
}: {
  isPlaying: boolean;
  palette: AlbumPalette;
  bars?: number;
  heightClass?: string;
}) {
  return (
    <span className={cn('inline-flex items-end gap-[2.5px]', heightClass)} aria-hidden="true">
      {Array.from({ length: bars }).map((_, idx) => {
        const durationSec = (0.62 + (idx % 4) * 0.14).toFixed(2);
        const delaySec = (idx * 0.14).toFixed(2);
        const idlePct = 30 + ((idx * 23) % 42);
        return (
          <span
            key={idx}
            className={cn(
              'w-[2.5px] rounded-full transition-opacity duration-300',
              isPlaying ? 'anim-eq-bar h-full opacity-100' : 'opacity-45',
            )}
            style={{
              backgroundImage: `linear-gradient(to top, ${palette.primary}, ${palette.secondary})`,
              ...(isPlaying
                ? { animationDuration: `${durationSec}s`, animationDelay: `${delaySec}s` }
                : { height: `${idlePct}%` }),
            }}
          />
        );
      })}
    </span>
  );
}

export function AdaptiveRangeSlider({
  value,
  max,
  step = 1,
  disabled = false,
  palette,
  ariaLabel,
  onChange,
  compact = false,
}: {
  value: number;
  max: number;
  step?: number;
  disabled?: boolean;
  palette: AlbumPalette;
  ariaLabel: string;
  onChange: (next: number) => void;
  compact?: boolean;
}) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;

  return (
    <div
      className={cn(
        'group relative flex items-center w-full select-none',
        compact ? 'h-4' : 'h-5',
        disabled && 'opacity-35',
      )}
    >
      <div
        className={cn(
          'relative w-full rounded-full bg-ink/12 overflow-hidden transition-[height] duration-150',
          compact ? 'h-[3px] group-hover:h-1' : 'h-1 group-hover:h-1.5',
        )}
      >
        <div
          className="h-full rounded-full transition-[width] duration-150"
          style={{
            width: `${pct}%`,
            backgroundImage: `linear-gradient(90deg, ${palette.primary}, ${palette.secondary})`,
          }}
        />
      </div>
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute -translate-x-1/2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-150',
          compact ? 'h-2.5 w-2.5' : 'h-3 w-3',
        )}
        style={{
          left: `${pct}%`,
          backgroundColor: palette.primary,
          boxShadow: `0 0 10px ${palette.glow}`,
        }}
      />
      <input
        type="range"
        min={0}
        max={max || 100}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={ariaLabel}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*              Minimal Adaptive-Color Spotify Hero Player Deck               */
/* -------------------------------------------------------------------------- */

export interface UnifiedFullDeckController {
  isPlaying: boolean;
  isLoading?: boolean;
  errorMessage: string | null;
  currentTrack: {
    id: string;
    title: string;
    artist: string;
    album: string;
    imageUrl?: string | undefined;
    spotifyUrl?: string | undefined;
  } | null;
  positionMs: number;
  durationMs: number;
  volume: number;
  isMuted: boolean;
  canSkipPrevious?: boolean;
  canSkipNext?: boolean;
  sourceIndex?: number;
  sourceCount?: number;
  activeSourceLabel?: string | null;
  togglePlay: () => void | Promise<void>;
  nextTrack: () => void | Promise<void>;
  previousTrack: () => void | Promise<void>;
  cycleAudioSource?: (() => void) | undefined;
  seek: (ms: number) => void | Promise<void>;
  setVolume: (vol: number) => void | Promise<void>;
  toggleMute: () => void | Promise<void>;
  disconnect?: (() => void | Promise<void>) | undefined;
}

export function SpotifyFullPlayerDeck({
  controller,
  fallbackTrack,
  palette = DEFAULT_ALBUM_PALETTE,
  onStartFallbackTrack,
}: {
  controller: UnifiedFullDeckController;
  fallbackTrack: {
    title: string;
    artist: string;
    album: string;
    imageUrl?: string | undefined;
    spotifyUrl?: string | undefined;
  };
  palette?: AlbumPalette;
  onStartFallbackTrack: () => void;
}) {
  const displayTrack = controller.currentTrack ?? fallbackTrack;
  const duration = controller.durationMs || 0;
  const position = Math.min(controller.positionMs, duration || controller.positionMs);
  const canPrev = controller.canSkipPrevious ?? Boolean(controller.currentTrack);
  const canNext = controller.canSkipNext ?? Boolean(controller.currentTrack);
  const hasAltSources = Boolean(controller.cycleAudioSource && (controller.sourceCount ?? 0) > 1);

  return (
    <div className="relative pt-4 sm:pt-5 space-y-5 sm:space-y-6">
      {/* Album Art + Clean Editorial Track Info (Centered Stage on Mobile, Side-by-Side on sm+) */}
      <div className="relative z-1 flex flex-col items-center text-center gap-4 sm:flex-row sm:items-center sm:text-left sm:gap-5">
        <div
          className={cn(
            'relative h-44 w-44 sm:h-26 sm:w-26 shrink-0 rounded-3xl sm:rounded-2xl overflow-hidden bg-zinc-950 transition-all duration-700',
            controller.isPlaying ? 'scale-[1.03]' : 'scale-100',
          )}
          style={{
            boxShadow: `0 22px 48px -12px ${palette.glow}`,
            border: `1px solid ${palette.border}`,
          }}
        >
          {displayTrack.imageUrl ? (
            <img
              src={displayTrack.imageUrl}
              alt={`${displayTrack.album} cover art`}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-ink-muted">
              <Disc3 className="h-10 w-10 sm:h-8 sm:w-8" />
            </div>
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-3xl sm:rounded-2xl ring-1 ring-inset ring-white/15"
          />
        </div>

        <div className="min-w-0 w-full sm:flex-1 space-y-1 sm:space-y-1.5">
          <div className="flex items-center justify-center sm:justify-start gap-2">
            <AdaptiveEqualizerBars
              isPlaying={controller.isPlaying}
              palette={palette}
              bars={3}
              heightClass="h-3"
            />
            <span
              className="studio-type-mono text-[10px] uppercase tracking-wider font-semibold truncate"
              style={{ color: palette.primary }}
            >
              {controller.isLoading
                ? 'Loading full track...'
                : controller.isPlaying
                  ? 'Now Playing'
                  : displayTrack.album || 'Ready to Play'}
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-[26px] font-extrabold sm:font-bold tracking-tight text-ink leading-tight truncate">
            {displayTrack.title}
          </h2>
          <p className="studio-type-small text-ink-muted truncate">{displayTrack.artist}</p>
        </div>
      </div>

      {/* Minimal Hairline Seek Bar */}
      <div className="relative z-1 space-y-1">
        <AdaptiveRangeSlider
          value={duration > 0 ? position : 0}
          max={duration || 100}
          disabled={duration <= 0}
          palette={palette}
          ariaLabel="Seek track position"
          onChange={(next) => void controller.seek(next)}
        />
        <div className="flex items-center justify-between studio-type-mono text-[10px] tabular-nums text-ink-muted">
          <span>{formatMs(position)}</span>
          <span>{duration > 0 ? formatMs(duration) : '--:--'}</span>
        </div>
      </div>

      {/* Thumb-First Transport Row (Centered on Mobile; Transport + Volume on sm+) */}
      <div className="relative z-1 flex flex-col items-center gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex items-center justify-center gap-4 sm:gap-2">
          <button
            type="button"
            onClick={() => void controller.previousTrack()}
            disabled={!canPrev}
            aria-label="Previous track"
            className="flex h-11 w-11 sm:h-10 sm:w-10 items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-ink/8 disabled:opacity-30 cursor-pointer transition-colors"
          >
            <SkipBack className="h-5 w-5 sm:h-4 sm:w-4 fill-current" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (controller.currentTrack) {
                void controller.togglePlay();
              } else {
                onStartFallbackTrack();
              }
            }}
            aria-label={controller.isPlaying ? 'Pause track' : 'Play full track'}
            className="flex h-14 w-14 sm:h-12 sm:w-12 items-center justify-center rounded-full cursor-pointer transition-all duration-300 hover:scale-105 active:scale-95"
            style={{
              backgroundImage: `linear-gradient(135deg, ${palette.primary}, ${palette.secondary})`,
              color: palette.onPrimary,
              boxShadow: `0 12px 32px -6px ${palette.glow}`,
            }}
          >
            {controller.isLoading ? (
              <span className="h-5 w-5 sm:h-4 sm:w-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
            ) : controller.isPlaying ? (
              <Pause className="h-6 w-6 sm:h-5 sm:w-5 fill-current" />
            ) : (
              <Play className="h-6 w-6 sm:h-5 sm:w-5 translate-x-0.5 fill-current" />
            )}
          </button>

          <button
            type="button"
            onClick={() => void controller.nextTrack()}
            disabled={!canNext}
            aria-label="Next track"
            className="flex h-11 w-11 sm:h-10 sm:w-10 items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-ink/8 disabled:opacity-30 cursor-pointer transition-colors"
          >
            <SkipForward className="h-5 w-5 sm:h-4 sm:w-4 fill-current" />
          </button>
        </div>

        {/* Quiet Volume (Desktop sm+ only), Switch Audio Source & Optional Disconnect */}
        {(hasAltSources || controller.disconnect) || true ? (
          <div className="flex items-center justify-center gap-2">
            {hasAltSources ? (
              <button
                type="button"
                onClick={() => controller.cycleAudioSource?.()}
                title={
                  controller.activeSourceLabel
                    ? `Switch audio source (${(controller.sourceIndex ?? 0) + 1}/${controller.sourceCount}) · Playing: ${controller.activeSourceLabel}`
                    : 'Switch audio source'
                }
                aria-label="Switch audio source"
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 sm:px-2.5 sm:py-1 studio-type-mono text-[10px] sm:text-[9px] uppercase text-ink-muted hover:text-ink transition-colors cursor-pointer"
                style={{
                  backgroundColor: palette.tintSoft,
                  border: `1px solid ${palette.border}`,
                }}
              >
                <RefreshCw
                  className={cn('h-3 w-3', controller.isLoading && 'animate-spin')}
                  style={{ color: palette.primary }}
                />
                <span>
                  Audio {(controller.sourceIndex ?? 0) + 1}/{controller.sourceCount}
                </span>
              </button>
            ) : null}

            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={() => void controller.toggleMute()}
                aria-label={controller.isMuted ? 'Unmute' : 'Mute'}
                className="flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:text-ink cursor-pointer transition-colors"
              >
                {controller.isMuted || controller.volume === 0 ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" style={{ color: palette.primary }} />
                )}
              </button>
              <div className="w-20">
                <AdaptiveRangeSlider
                  value={controller.isMuted ? 0 : controller.volume}
                  max={1}
                  step={0.05}
                  palette={palette}
                  ariaLabel="Player volume"
                  compact
                  onChange={(next) => void controller.setVolume(next)}
                />
              </div>
            </div>

            {controller.disconnect ? (
              <button
                type="button"
                onClick={() => void controller.disconnect?.()}
                title="Disconnect Spotify Full Player"
                aria-label="Disconnect Spotify Full Player"
                className="inline-flex sm:flex h-8 sm:w-8 items-center justify-center gap-1.5 rounded-full px-2.5 sm:px-0 border border-hairline/70 sm:border-transparent text-ink-muted/80 hover:text-ink cursor-pointer transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="sm:hidden studio-type-mono text-[9px] uppercase">Sign Out</span>
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {controller.errorMessage ? (
        <p className="relative z-1 rounded-2xl border border-hairline bg-canvas/60 px-3.5 py-2 text-xs text-ink-muted">
          {controller.errorMessage}
        </p>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*           Minimal Album-Tinted Full-Playback Connect Strip                 */
/* -------------------------------------------------------------------------- */

export function SpotifyPremiumConnectBanner({
  status,
  errorMessage,
  palette = DEFAULT_ALBUM_PALETTE,
}: {
  status: SpotifySdkStatus;
  errorMessage: string | null;
  palette?: AlbumPalette;
}) {
  if (status === 'ready') return null;

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 backdrop-blur-md transition-colors duration-700"
      style={{
        backgroundColor: palette.tintSoft,
        border: `1px solid ${palette.border}`,
      }}
    >
      <span className="studio-type-mono text-[10px] text-ink/85">
        {status === 'connecting' || status === 'checking'
          ? 'Connecting Spotify player...'
          : status === 'premium_required'
            ? errorMessage || 'Spotify Premium required for full tracks.'
            : status === 'error'
              ? errorMessage || 'Enable Widevine DRM for full playback.'
              : 'Play full-length tracks with Spotify Premium'}
      </span>
      {status !== 'connecting' && status !== 'checking' ? (
        <a
          href={getSpotifyPlayerLoginHref()}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 studio-type-mono text-[10px] font-bold uppercase transition-transform hover:scale-105 shrink-0"
          style={{
            backgroundImage: `linear-gradient(135deg, ${palette.primary}, ${palette.secondary})`,
            color: palette.onPrimary,
          }}
        >
          <span>Connect</span>
          <ExternalLink className="h-2.5 w-2.5" />
        </a>
      ) : null}
    </div>
  );
}
