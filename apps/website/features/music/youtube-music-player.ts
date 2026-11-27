'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/* -------------------------------------------------------------------------- */
/*                      YouTube IFrame Player API Types                       */
/* -------------------------------------------------------------------------- */

interface YTPlayerInstance {
  loadVideoById: (videoId: string) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  setVolume: (volume: number) => void;
  mute: () => void;
  unMute: () => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      height?: string | number;
      width?: string | number;
      videoId?: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: () => void;
        onStateChange?: (event: { data: number }) => void;
        onError?: (event: { data: number }) => void;
      };
    },
  ) => YTPlayerInstance;
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export interface YouTubeTrackMeta {
  id: string;
  title: string;
  artist: string;
  album: string;
  imageUrl?: string | undefined;
  spotifyUrl?: string | undefined;
  youtubeVideoId?: string | undefined;
}

export interface YouTubeCandidateInfo {
  videoId: string;
  title: string;
  channel: string;
  duration: string;
}

export interface YouTubeMusicPlayerController {
  isLoading: boolean;
  isPlaying: boolean;
  currentTrack: YouTubeTrackMeta | null;
  currentVideoId: string | null;
  positionMs: number;
  durationMs: number;
  volume: number;
  isMuted: boolean;
  errorMessage: string | null;
  canSkipPrevious: boolean;
  canSkipNext: boolean;
  sourceIndex: number;
  sourceCount: number;
  activeSourceLabel: string | null;
  playTrack: (track: YouTubeTrackMeta, queue?: YouTubeTrackMeta[]) => Promise<boolean>;
  togglePlay: () => void;
  nextTrack: () => Promise<void>;
  previousTrack: () => Promise<void>;
  cycleAudioSource: () => void;
  seek: (ms: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  stop: () => void;
}

const YT_STATE_ENDED = 0;
const YT_STATE_PLAYING = 1;
const YT_STATE_PAUSED = 2;
const YT_STATE_BUFFERING = 3;

let ytApiLoadPromise: Promise<YTNamespace | null> | null = null;

function loadYouTubeIframeApi(): Promise<YTNamespace | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (ytApiLoadPromise) return ytApiLoadPromise;

  ytApiLoadPromise = new Promise((resolve) => {
    const previousReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previousReady?.();
      resolve(window.YT ?? null);
    };

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]',
    );
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => resolve(null);
      document.body.appendChild(script);
    }

    setTimeout(() => {
      resolve(window.YT?.Player ? window.YT : null);
    }, 10000);
  });

  return ytApiLoadPromise;
}

const clientMatchCache = new Map<string, YouTubeCandidateInfo[]>();

async function resolveYouTubeCandidates(
  title: string,
  artist: string,
): Promise<YouTubeCandidateInfo[]> {
  const key = `${artist.toLowerCase()}::${title.toLowerCase()}`;
  const cached = clientMatchCache.get(key);
  if (cached) return cached;

  const params = new URLSearchParams({ title, artist });
  const res = await fetch(`/api/music/youtube-match?${params.toString()}`);
  if (!res.ok) return [];
  const data = (await res.json()) as {
    videoId?: string | null;
    candidates?: Array<{
      videoId: string;
      title?: string;
      channel?: string;
      duration?: string;
    }>;
  };
  const candidates: YouTubeCandidateInfo[] = (data.candidates ?? [])
    .filter((c): c is { videoId: string; title?: string; channel?: string; duration?: string } =>
      Boolean(c?.videoId),
    )
    .map((c) => ({
      videoId: c.videoId,
      title: c.title?.trim() || title,
      channel: c.channel?.trim() || 'YouTube',
      duration: c.duration?.trim() || '',
    }));

  if (candidates.length === 0 && data.videoId) {
    candidates.push({
      videoId: data.videoId,
      title,
      channel: 'YouTube',
      duration: '',
    });
  }
  if (candidates.length > 0) {
    clientMatchCache.set(key, candidates);
  }
  return candidates;
}

function formatCandidateLabel(candidate: YouTubeCandidateInfo | undefined): string | null {
  if (!candidate) return null;
  const parts = [candidate.channel, candidate.duration].filter(Boolean);
  return parts.length > 0 ? `${candidate.title} (${parts.join(' · ')})` : candidate.title;
}

/* -------------------------------------------------------------------------- */
/*                     useYouTubeMusicPlayer React Hook                       */
/* -------------------------------------------------------------------------- */

export function useYouTubeMusicPlayer(): YouTubeMusicPlayerController {
  const [isLoading, setIsLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTrack, setCurrentTrack] = useState<YouTubeTrackMeta | null>(null);
  const [currentVideoId, setCurrentVideoId] = useState<string | null>(null);
  const [positionMs, setPositionMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const [volume, setVolumeState] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sourceState, setSourceState] = useState<{
    index: number;
    candidates: YouTubeCandidateInfo[];
  }>({ index: 0, candidates: [] });
  const [queueState, setQueueState] = useState<{ items: YouTubeTrackMeta[]; index: number }>({
    items: [],
    index: -1,
  });

  const playerRef = useRef<YTPlayerInstance | null>(null);
  const hostDivRef = useRef<HTMLDivElement | null>(null);
  const playerReadyRef = useRef(false);
  const pendingVideoIdRef = useRef<string | null>(null);
  const candidatesRef = useRef<YouTubeCandidateInfo[]>([]);
  const candidateIndexRef = useRef(0);
  const volumeRef = useRef(0.8);
  const mutedRef = useRef(false);
  const queueRef = useRef<{ items: YouTubeTrackMeta[]; index: number }>({ items: [], index: -1 });
  const playTrackRef = useRef<
    ((track: YouTubeTrackMeta, queue?: YouTubeTrackMeta[]) => Promise<boolean>) | null
  >(null);

  const ensureHostElement = useCallback((): HTMLDivElement | null => {
    if (typeof document === 'undefined') return null;
    if (hostDivRef.current && document.body.contains(hostDivRef.current)) {
      return hostDivRef.current;
    }
    const wrapper = document.createElement('div');
    wrapper.setAttribute('aria-hidden', 'true');
    wrapper.style.position = 'fixed';
    wrapper.style.width = '1px';
    wrapper.style.height = '1px';
    wrapper.style.bottom = '0';
    wrapper.style.left = '0';
    wrapper.style.opacity = '0.001';
    wrapper.style.pointerEvents = 'none';
    wrapper.style.overflow = 'hidden';
    const inner = document.createElement('div');
    wrapper.appendChild(inner);
    document.body.appendChild(wrapper);
    hostDivRef.current = inner;
    return inner;
  }, []);

  const ensurePlayer = useCallback(
    async (initialVideoId: string): Promise<YTPlayerInstance | null> => {
      if (playerRef.current && playerReadyRef.current) {
        return playerRef.current;
      }

      const YT = await loadYouTubeIframeApi();
      if (!YT?.Player) {
        setErrorMessage('Could not load YouTube audio engine.');
        return null;
      }

      const targetEl = ensureHostElement();
      if (!targetEl) return null;

      if (playerRef.current) {
        pendingVideoIdRef.current = initialVideoId;
        return playerRef.current;
      }

      return new Promise((resolve) => {
        const player = new YT.Player(targetEl, {
          height: '1',
          width: '1',
          videoId: initialVideoId,
          playerVars: {
            autoplay: 1,
            controls: 0,
            disablekb: 1,
            fs: 0,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
          },
          events: {
            onReady: () => {
              playerReadyRef.current = true;
              player.setVolume(Math.round(volumeRef.current * 100));
              if (mutedRef.current) player.mute();
              const queuedId = pendingVideoIdRef.current;
              pendingVideoIdRef.current = null;
              if (queuedId && queuedId !== initialVideoId) {
                player.loadVideoById(queuedId);
              } else {
                player.playVideo();
              }
              resolve(player);
            },
            onStateChange: (event) => {
              const st = event.data;
              if (st === YT_STATE_PLAYING) {
                setIsLoading(false);
                setIsPlaying(true);
                setErrorMessage(null);
                const dur = player.getDuration();
                if (Number.isFinite(dur) && dur > 0) {
                  setDurationMs(Math.round(dur * 1000));
                }
              } else if (st === YT_STATE_PAUSED) {
                setIsLoading(false);
                setIsPlaying(false);
              } else if (st === YT_STATE_BUFFERING) {
                setIsLoading(true);
              } else if (st === YT_STATE_ENDED) {
                setIsPlaying(false);
                const q = queueRef.current;
                if (q.items.length > 0 && q.index >= 0 && q.index + 1 < q.items.length) {
                  const next = q.items[q.index + 1]!;
                  void playTrackRef.current?.(next, q.items);
                }
              }
            },
            onError: () => {
              // Automatically try next candidate videoId (handles embed-disabled official videos cleanly)
              const nextIdx = candidateIndexRef.current + 1;
              if (nextIdx < candidatesRef.current.length) {
                candidateIndexRef.current = nextIdx;
                const fallback = candidatesRef.current[nextIdx]!;
                setSourceState({ index: nextIdx, candidates: candidatesRef.current });
                setCurrentVideoId(fallback.videoId);
                player.loadVideoById(fallback.videoId);
              } else {
                setIsLoading(false);
                setIsPlaying(false);
                setErrorMessage('This track could not be streamed from YouTube. Try another song.');
              }
            },
          },
        });
        playerRef.current = player;
      });
    },
    [ensureHostElement],
  );

  // Poll live playback progress while playing
  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      const p = playerRef.current;
      if (!p || !playerReadyRef.current) return;
      try {
        const cur = p.getCurrentTime();
        const dur = p.getDuration();
        if (Number.isFinite(cur) && cur >= 0) setPositionMs(Math.round(cur * 1000));
        if (Number.isFinite(dur) && dur > 0) setDurationMs(Math.round(dur * 1000));
      } catch {
        // ignore transient iframe state
      }
    }, 250);
    return () => clearInterval(timer);
  }, [isPlaying]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      try {
        playerRef.current?.destroy();
      } catch {
        // ignore
      }
      playerRef.current = null;
      playerReadyRef.current = false;
      hostDivRef.current?.parentElement?.remove();
      hostDivRef.current = null;
    };
  }, []);

  const playTrack = useCallback(
    async (track: YouTubeTrackMeta, queue?: YouTubeTrackMeta[]): Promise<boolean> => {
      setIsLoading(true);
      setErrorMessage(null);
      setCurrentTrack(track);
      setPositionMs(0);
      setDurationMs(0);

      if (queue && queue.length > 0) {
        const idx = queue.findIndex(
          (item) =>
            item.id === track.id ||
            (item.title === track.title && item.artist === track.artist),
        );
        const nextQ =
          idx >= 0
            ? { items: queue, index: idx }
            : { items: [track, ...queue], index: 0 };
        queueRef.current = nextQ;
        setQueueState(nextQ);
      } else if (queueRef.current.items.length === 0) {
        const single = { items: [track], index: 0 };
        queueRef.current = single;
        setQueueState(single);
      }

      try {
        const candidates: YouTubeCandidateInfo[] = track.youtubeVideoId
          ? [
              {
                videoId: track.youtubeVideoId,
                title: track.title,
                channel: track.artist,
                duration: '',
              },
            ]
          : await resolveYouTubeCandidates(track.title, track.artist);
        if (candidates.length === 0) {
          candidatesRef.current = [];
          candidateIndexRef.current = 0;
          setSourceState({ index: 0, candidates: [] });
          setIsLoading(false);
          setIsPlaying(false);
          setErrorMessage('No matching full audio stream found for this track.');
          return false;
        }

        candidatesRef.current = candidates;
        candidateIndexRef.current = 0;
        setSourceState({ index: 0, candidates });
        const firstId = candidates[0]!.videoId;
        setCurrentVideoId(firstId);

        if (playerRef.current && playerReadyRef.current) {
          playerRef.current.loadVideoById(firstId);
          playerRef.current.playVideo();
        } else {
          await ensurePlayer(firstId);
        }
        return true;
      } catch {
        setIsLoading(false);
        setIsPlaying(false);
        setErrorMessage('Could not start full audio playback.');
        return false;
      }
    },
    [ensurePlayer],
  );

  playTrackRef.current = playTrack;

  const cycleAudioSource = useCallback(() => {
    const list = candidatesRef.current;
    if (list.length <= 1) return;
    const nextIdx = (candidateIndexRef.current + 1) % list.length;
    const nextCandidate = list[nextIdx];
    if (!nextCandidate) return;

    candidateIndexRef.current = nextIdx;
    setSourceState({ index: nextIdx, candidates: list });
    setCurrentVideoId(nextCandidate.videoId);
    setIsLoading(true);
    setErrorMessage(null);
    setPositionMs(0);
    setDurationMs(0);

    if (playerRef.current && playerReadyRef.current) {
      playerRef.current.loadVideoById(nextCandidate.videoId);
      playerRef.current.playVideo();
    } else {
      void ensurePlayer(nextCandidate.videoId);
    }
  }, [ensurePlayer]);

  const togglePlay = useCallback(() => {
    const p = playerRef.current;
    if (!p || !playerReadyRef.current) return;
    if (isPlaying) {
      p.pauseVideo();
    } else {
      p.playVideo();
    }
  }, [isPlaying]);

  const nextTrack = useCallback(async () => {
    const q = queueRef.current;
    if (q.items.length <= 1 || q.index < 0) return;
    const nextIndex = (q.index + 1) % q.items.length;
    const nextItem = q.items[nextIndex];
    if (nextItem) {
      await playTrack(nextItem, q.items);
    }
  }, [playTrack]);

  const previousTrack = useCallback(async () => {
    const q = queueRef.current;
    if (positionMs > 3000 && playerRef.current && playerReadyRef.current) {
      playerRef.current.seekTo(0, true);
      setPositionMs(0);
      return;
    }
    if (q.items.length <= 1 || q.index < 0) return;
    const prevIndex = (q.index - 1 + q.items.length) % q.items.length;
    const prevItem = q.items[prevIndex];
    if (prevItem) {
      await playTrack(prevItem, q.items);
    }
  }, [playTrack, positionMs]);

  const seek = useCallback((ms: number) => {
    setPositionMs(ms);
    if (playerRef.current && playerReadyRef.current) {
      playerRef.current.seekTo(ms / 1000, true);
    }
  }, []);

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    volumeRef.current = clamped;
    setVolumeState(clamped);
    mutedRef.current = clamped === 0;
    setIsMuted(clamped === 0);
    if (playerRef.current && playerReadyRef.current) {
      playerRef.current.setVolume(Math.round(clamped * 100));
      if (clamped > 0) playerRef.current.unMute();
    }
  }, []);

  const toggleMute = useCallback(() => {
    const nextMuted = !mutedRef.current;
    mutedRef.current = nextMuted;
    setIsMuted(nextMuted);
    if (playerRef.current && playerReadyRef.current) {
      if (nextMuted) playerRef.current.mute();
      else {
        playerRef.current.unMute();
        if (volumeRef.current === 0) {
          volumeRef.current = 0.75;
          setVolumeState(0.75);
          playerRef.current.setVolume(75);
        }
      }
    }
  }, []);

  const stop = useCallback(() => {
    if (playerRef.current && playerReadyRef.current) {
      playerRef.current.pauseVideo();
    }
    setIsPlaying(false);
    setIsLoading(false);
  }, []);

  return {
    isLoading,
    isPlaying,
    currentTrack,
    currentVideoId,
    positionMs,
    durationMs,
    volume,
    isMuted,
    errorMessage,
    canSkipPrevious: queueState.items.length > 1 || positionMs > 3000,
    canSkipNext: queueState.items.length > 1,
    sourceIndex: sourceState.index,
    sourceCount: sourceState.candidates.length,
    activeSourceLabel: formatCandidateLabel(sourceState.candidates[sourceState.index]),
    playTrack,
    togglePlay,
    nextTrack,
    previousTrack,
    cycleAudioSource,
    seek,
    setVolume,
    toggleMute,
    stop,
  };
}
