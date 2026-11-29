'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Disc3, Loader2, Pause, Play, Search, X } from 'lucide-react';
import type { AlbumPalette } from '@/lib/album-color';
import { cn } from '@/lib/cn';
import {
  type GlobalMusicTrackSelection,
  useGlobalMusicPlayer,
} from '@/components/music/global-music-player-context';

interface SearchTrackResult {
  id: string;
  source: 'spotify' | 'youtube';
  title: string;
  artist: string;
  album: string;
  duration: string;
  imageUrl?: string | undefined;
  spotifyUrl?: string | undefined;
  videoId?: string | undefined;
}

export function MusicSearchBar({
  palette,
  onSelectTrack,
}: {
  palette: AlbumPalette;
  onSelectTrack?: (track: GlobalMusicTrackSelection) => void;
}) {
  const { engine, unifiedPlayer, playTrack } = useGlobalMusicPlayer();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchTrackResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const runSearch = useCallback(
    async (rawQuery: string, activeEngine: 'spotify' | 'youtube') => {
      const trimmed = rawQuery.trim();
      abortRef.current?.abort();

      if (trimmed.length < 2) {
        setResults([]);
        setIsSearching(false);
        setHasSearched(false);
        setSearchError(null);
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;
      setIsSearching(true);
      setSearchError(null);

      try {
        const endpoint =
          activeEngine === 'spotify'
            ? `/api/spotify/search?q=${encodeURIComponent(trimmed)}`
            : `/api/music/youtube-search?q=${encodeURIComponent(trimmed)}`;

        const res = await fetch(endpoint, {
          signal: controller.signal,
          cache: 'no-store',
        });

        if (!res.ok) {
          throw new Error(`Search failed (${res.status})`);
        }

        const data = (await res.json()) as {
          results?: SearchTrackResult[];
          error?: string;
        };

        if (controller.signal.aborted) return;

        setResults(Array.isArray(data.results) ? data.results : []);
        setHasSearched(true);
        setSearchError(data.error ?? null);
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        setResults([]);
        setHasSearched(true);
        setSearchError(
          activeEngine === 'spotify'
            ? 'Could not reach Spotify search right now.'
            : 'Could not reach YouTube search right now.',
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void runSearch(query, engine);
    }, 320);

    return () => {
      clearTimeout(timer);
    };
  }, [query, engine, runSearch]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handlePlayResult = (item: SearchTrackResult) => {
    const isSameActive =
      unifiedPlayer.currentTrack &&
      (unifiedPlayer.currentTrack.id === item.id ||
        (unifiedPlayer.currentTrack.title === item.title &&
          unifiedPlayer.currentTrack.artist === item.artist));

    if (isSameActive) {
      void unifiedPlayer.togglePlay();
      return;
    }

    const mappedQueue: GlobalMusicTrackSelection[] = results.map((r) => ({
      id: r.id,
      title: r.title,
      artist: r.artist,
      album: r.album,
      imageUrl: r.imageUrl,
      spotifyUrl: r.spotifyUrl,
      youtubeVideoId: r.videoId,
    }));

    const selected: GlobalMusicTrackSelection = {
      id: item.id,
      title: item.title,
      artist: item.artist,
      album: item.album,
      imageUrl: item.imageUrl,
      spotifyUrl: item.spotifyUrl,
      youtubeVideoId: item.videoId,
    };

    onSelectTrack?.(selected);
    void playTrack(selected, mappedQueue, true);
  };

  const isSpotifyMode = engine === 'spotify';

  return (
    <div
      className="relative overflow-hidden rounded-3xl bg-surface/82 p-4 sm:p-5 backdrop-blur-2xl transition-all duration-500 space-y-3"
      style={{
        border: `1px solid ${palette.border}`,
        boxShadow: `0 18px 40px -22px rgba(0, 0, 0, 0.45), 0 0 32px -18px ${palette.glow}`,
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{
          backgroundImage: `radial-gradient(circle at 8% 15%, ${palette.tintSoft}, transparent 55%)`,
        }}
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runSearch(query, engine);
        }}
        className="relative z-1 flex items-center gap-2.5"
      >
        <div className="relative flex-1 flex items-center">
          <Search
            className="pointer-events-none absolute left-3.5 h-4 w-4 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isSpotifyMode
                ? 'Search Spotify tracks...'
                : 'Search YouTube songs...'
            }
            aria-label={isSpotifyMode ? 'Search Spotify tracks' : 'Search YouTube songs'}
            className="w-full rounded-2xl border border-hairline/80 bg-canvas/75 pl-10 pr-24 sm:pr-9 py-3 sm:py-2.5 text-sm text-ink placeholder:text-ink-muted/75 focus:outline-none transition-colors"
            style={{
              borderColor: query.trim() ? palette.border : undefined,
            }}
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setResults([]);
                setHasSearched(false);
                setSearchError(null);
              }}
              aria-label="Clear search"
              className="absolute right-20 sm:right-2.5 flex h-7 w-7 items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-ink/10 cursor-pointer transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}

          {/* Mobile-only compact inline engine badge inside input */}
          <span
            className="sm:hidden pointer-events-none absolute right-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-1 studio-type-mono text-[9px] uppercase font-semibold"
            style={{
              backgroundColor: palette.tintSoft,
              border: `1px solid ${palette.border}`,
              color: palette.primary,
            }}
          >
            {isSearching ? <Loader2 className="h-2.5 w-2.5 animate-spin" /> : null}
            <span>{isSpotifyMode ? 'Spotify' : 'YouTube'}</span>
          </span>
        </div>

        <span
          className="hidden sm:inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 studio-type-mono text-[10px] uppercase font-semibold"
          style={{
            backgroundColor: palette.tintSoft,
            border: `1px solid ${palette.border}`,
            color: palette.primary,
          }}
        >
          {isSearching ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : null}
          <span>{isSpotifyMode ? 'Spotify Search' : 'YouTube Search'}</span>
        </span>
      </form>

      {searchError ? (
        <p className="relative z-1 studio-type-mono text-[11px] text-amber-400 px-1">
          {searchError}
        </p>
      ) : null}

      {results.length > 0 ? (
        <div className="relative z-1 max-h-72 overflow-y-auto rounded-2xl border border-hairline/70 bg-canvas/70 divide-y divide-hairline/60">
          {results.map((item) => {
            const isActive =
              unifiedPlayer.isPlaying &&
              unifiedPlayer.currentTrack &&
              (unifiedPlayer.currentTrack.id === item.id ||
                (unifiedPlayer.currentTrack.title === item.title &&
                  unifiedPlayer.currentTrack.artist === item.artist));

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handlePlayResult(item)}
                className={cn(
                  'w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors cursor-pointer',
                  isActive ? 'bg-ink/8' : 'hover:bg-ink/5',
                )}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="relative h-10 w-10 shrink-0 rounded-xl overflow-hidden bg-zinc-950 border border-hairline/70">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-ink-muted">
                        <Disc3 className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-sm font-bold text-ink truncate">
                      {item.title}
                    </div>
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
                      isActive
                        ? {
                            backgroundImage: `linear-gradient(135deg, ${palette.primary}, ${palette.secondary})`,
                            color: palette.onPrimary,
                          }
                        : {
                            backgroundColor: palette.tintSoft,
                            color: palette.primary,
                            border: `1px solid ${palette.border}`,
                          }
                    }
                  >
                    {isActive ? (
                      <Pause className="h-3.5 w-3.5 fill-current" />
                    ) : (
                      <Play className="h-3.5 w-3.5 translate-x-0.5 fill-current" />
                    )}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      ) : hasSearched && !isSearching && !searchError ? (
        <p className="relative z-1 studio-type-mono text-[11px] text-ink-muted px-1">
          No matching tracks found on {isSpotifyMode ? 'Spotify' : 'YouTube'} for &ldquo;{query.trim()}&rdquo;.
        </p>
      ) : null}
    </div>
  );
}
