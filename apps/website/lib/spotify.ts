import type {
  AlbumShowcaseItem,
  GenreBreakdownItem,
  MusicArtistItem,
  MusicTrackItem,
  PeriodSnapshot,
  RecentPlayItem,
  TimePeriodId,
} from '@/features/music/music-universe-view';

const SPOTIFY_TOKEN_ENDPOINT = 'https://accounts.spotify.com/api/token';
const SPOTIFY_API_BASE = 'https://api.spotify.com/v1';
const DEFAULT_REDIRECT_URI = 'http://127.0.0.1:3000/api/spotify/callback';

export const SPOTIFY_SCOPES = [
  'streaming',
  'user-read-email',
  'user-read-private',
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-read-currently-playing',
  'user-read-recently-played',
  'user-top-read',
] as const;

export interface SpotifyNowPlaying {
  isPlaying: boolean;
  title: string;
  artist: string;
  album: string;
  imageUrl?: string | undefined;
  spotifyUrl?: string | undefined;
  durationMs: number;
  progressMs: number;
}

export interface SpotifyCircadianSlot {
  hour: string;
  pct: number;
  zone: string;
}

export interface SpotifyPeriodOverride {
  uniqueArtists: number;
  topArtists: MusicArtistItem[];
  topTracks: MusicTrackItem[];
  genres: GenreBreakdownItem[];
  peakWindow?: string | undefined;
  subtitle?: string | undefined;
}

export interface SpotifyMusicData {
  connected: true;
  syncedAt: string;
  profileName?: string | undefined;
  profileUrl?: string | undefined;
  nowPlaying: SpotifyNowPlaying | null;
  periods: Partial<Record<TimePeriodId, SpotifyPeriodOverride>>;
  mostPlayedAlbums: AlbumShowcaseItem[];
  recentlyPlayed: RecentPlayItem[];
  circadian24h: SpotifyCircadianSlot[] | null;
}

/* -------------------------------------------------------------------------- */
/*                       Spotify Web API Response Shapes                      */
/* -------------------------------------------------------------------------- */

interface SpotifyImage {
  url: string;
  width?: number | null;
  height?: number | null;
}

interface SpotifyArtistRaw {
  id: string;
  name: string;
  genres?: string[];
  popularity?: number;
  followers?: { total?: number };
  images?: SpotifyImage[];
  external_urls?: { spotify?: string };
}

interface SpotifyAlbumRaw {
  id: string;
  name: string;
  release_date?: string;
  images?: SpotifyImage[];
  artists?: Array<{ id: string; name: string }>;
  external_urls?: { spotify?: string };
}

interface SpotifyTrackRaw {
  id: string;
  name: string;
  duration_ms: number;
  popularity?: number;
  artists: Array<{ id: string; name: string }>;
  album: SpotifyAlbumRaw;
  external_urls?: { spotify?: string };
}

interface SpotifyPagedResponse<T> {
  items: T[];
}

interface SpotifyRecentItemRaw {
  track: SpotifyTrackRaw;
  played_at: string;
  context?: { type?: string } | null;
}

interface SpotifyCurrentlyPlayingRaw {
  is_playing: boolean;
  progress_ms?: number | null;
  item?: SpotifyTrackRaw | null;
}

interface SpotifyProfileRaw {
  display_name?: string | null;
  external_urls?: { spotify?: string };
}

/* -------------------------------------------------------------------------- */
/*                             Helper Utilities                               */
/* -------------------------------------------------------------------------- */

const ACCENT_GRADIENTS = [
  'from-rose-500/30 via-purple-500/20 to-transparent',
  'from-amber-500/30 via-cyan-500/20 to-transparent',
  'from-cyan-500/30 via-blue-500/20 to-transparent',
  'from-emerald-500/30 via-teal-500/20 to-transparent',
  'from-indigo-500/30 via-violet-500/20 to-transparent',
  'from-fuchsia-500/30 via-amber-500/20 to-transparent',
];

const ALBUM_GRADIENTS = [
  'from-amber-500/30 via-cyan-500/20 to-surface-elevated',
  'from-rose-500/30 via-purple-500/20 to-surface-elevated',
  'from-indigo-500/30 via-cyan-500/20 to-surface-elevated',
  'from-fuchsia-500/30 via-amber-500/20 to-surface-elevated',
  'from-emerald-500/30 via-amber-500/20 to-surface-elevated',
  'from-cyan-500/30 via-blue-500/20 to-surface-elevated',
];

const GENRE_BAR_CLASSES = [
  'bg-accent',
  'bg-cyan-400',
  'bg-emerald-400',
  'bg-amber-400',
  'bg-fuchsia-400',
  'bg-indigo-400',
];

const MUSICAL_KEYS = [
  'A Minor',
  'C Minor',
  'D Minor',
  'F# Minor',
  'E Minor',
  'G Minor',
  'Bb Major',
  'Eb Major',
];

const BASE_FREQS = [174.61, 196, 220, 246.94, 261.63, 277.18, 293.66, 329.63];

function stableHash(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function formatDurationMs(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function makeMonogram(name: string): string {
  const words = name
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return `${words[0]![0] ?? ''}${words[1]![0] ?? ''}`.toUpperCase();
  }
  return (words[0]?.slice(0, 2) || 'SP').toUpperCase();
}

function titleCaseGenre(raw: string): string {
  return raw
    .split(/\s+/)
    .map((w) => (w.length > 0 ? w[0]!.toUpperCase() + w.slice(1) : w))
    .join(' ');
}

function formatFollowers(count?: number): string {
  if (!count || !Number.isFinite(count)) return 'Spotify Top Artist';
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M followers`;
  if (count >= 1_000) return `${Math.round(count / 1_000)}K followers`;
  return `${count} followers`;
}

function formatRelativeTime(isoDate: string): string {
  const playedMs = Date.parse(isoDate);
  if (!Number.isFinite(playedMs)) return 'Recently';
  const diffMins = Math.max(0, Math.round((Date.now() - playedMs) / 60_000));
  if (diffMins < 2) return 'Just now';
  if (diffMins < 60) return `${diffMins} mins ago`;
  const diffHours = Math.floor(diffMins / 60);
  const remMins = diffMins % 60;
  if (diffHours < 24) {
    return remMins > 0 ? `${diffHours} hr ${remMins}m ago` : `${diffHours} hr ago`;
  }
  const diffDays = Math.floor(diffHours / 24);
  return diffDays === 1 ? 'Yesterday' : `${diffDays} days ago`;
}

function hourZoneLabel(hour: number): string {
  if (hour >= 22 || hour <= 2) return 'Peak Code';
  if (hour <= 4) return 'Cooldown';
  if (hour <= 7) return 'Rest';
  if (hour <= 9) return 'Morning';
  if (hour <= 11) return 'Sprint';
  if (hour <= 13) return 'Midday';
  if (hour <= 16) return 'Afternoon';
  if (hour <= 17) return 'Transit';
  if (hour <= 19) return 'Evening';
  return 'Night';
}

export function getSpotifyRedirectUri(): string {
  return process.env.SPOTIFY_REDIRECT_URI?.trim() || DEFAULT_REDIRECT_URI;
}

export function getSpotifyAuthorizeUrl(state: string): string | null {
  const clientId = process.env.SPOTIFY_CLIENT_ID?.trim();
  if (!clientId) return null;

  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: getSpotifyRedirectUri(),
    scope: SPOTIFY_SCOPES.join(' '),
    state,
    show_dialog: 'true',
  });
  return `https://accounts.spotify.com/authorize?${params.toString()}`;
}

export async function exchangeSpotifyAuthCode(code: string): Promise<{
  refreshToken: string | null;
  accessToken: string | null;
  scope: string | null;
  error?: string;
}> {
  const clientId = process.env.SPOTIFY_CLIENT_ID?.trim();
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return {
      refreshToken: null,
      accessToken: null,
      scope: null,
      error: 'Missing SPOTIFY_CLIENT_ID or SPOTIFY_CLIENT_SECRET in apps/website/.env.local.',
    };
  }

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const response = await fetch(SPOTIFY_TOKEN_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: getSpotifyRedirectUri(),
    }),
    cache: 'no-store',
  });

  const payload = (await response.json().catch(() => ({}))) as {
    access_token?: string;
    refresh_token?: string;
    scope?: string;
    error?: string;
    error_description?: string;
  };

  if (!response.ok || !payload.refresh_token) {
    return {
      refreshToken: payload.refresh_token ?? null,
      accessToken: payload.access_token ?? null,
      scope: payload.scope ?? null,
      error: payload.error_description || payload.error || `HTTP ${response.status}`,
    };
  }

  return {
    refreshToken: payload.refresh_token,
    accessToken: payload.access_token ?? null,
    scope: payload.scope ?? null,
  };
}

let cachedAccessToken: { token: string; expiresAt: number } | null = null;
let lastKnownMusicData: SpotifyMusicData | null = null;

async function getSpotifyAccessToken(): Promise<string | null> {
  const clientId = process.env.SPOTIFY_CLIENT_ID?.trim();
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET?.trim();
  const refreshToken = process.env.SPOTIFY_REFRESH_TOKEN?.trim();

  if (!clientId || !clientSecret || !refreshToken) {
    return null;
  }

  if (cachedAccessToken && cachedAccessToken.expiresAt > Date.now()) {
    return cachedAccessToken.token;
  }

  try {
    const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    const response = await fetch(SPOTIFY_TOKEN_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basic}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as { access_token?: string; expires_in?: number };
    if (!data.access_token) {
      return null;
    }

    const ttlMs = Math.max(60, (data.expires_in ?? 3600) - 300) * 1000;
    cachedAccessToken = {
      token: data.access_token,
      expiresAt: Date.now() + ttlMs,
    };
    return data.access_token;
  } catch {
    return null;
  }
}

async function spotifyGet<T>(
  accessToken: string,
  endpoint: string,
  revalidateSeconds?: number,
): Promise<T | null> {
  try {
    const response = await fetch(`${SPOTIFY_API_BASE}${endpoint}`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      signal: AbortSignal.timeout(8000),
      ...(revalidateSeconds !== undefined
        ? { next: { revalidate: revalidateSeconds } }
        : { cache: 'no-store' }),
    });

    if (response.status === 401) {
      cachedAccessToken = null;
      return null;
    }

    if (response.status === 204 || !response.ok) {
      return null;
    }

    return (await response.json()) as T;
  } catch {
    return null;
  }
}

/* -------------------------------------------------------------------------- */
/*                               Data Mappers                                 */
/* -------------------------------------------------------------------------- */

function mapTopArtists(
  artists: SpotifyArtistRaw[],
  tracks: SpotifyTrackRaw[],
): MusicArtistItem[] {
  return artists.slice(0, 10).map((artist, index) => {
    const hash = stableHash(artist.id || artist.name);
    const matchingTrack = tracks.find((t) =>
      t.artists.some((a) => a.id === artist.id || a.name === artist.name),
    );
    const primaryGenre =
      artist.genres && artist.genres.length > 0
        ? artist.genres.slice(0, 2).map(titleCaseGenre).join(' · ')
        : 'Spotify Heavy Rotation';

    const affinity = Math.max(78, Math.min(99, 99 - index * 2));
    return {
      rank: index + 1,
      id: `sp-art-${artist.id}`,
      name: artist.name,
      monogram: makeMonogram(artist.name),
      primaryGenre,
      origin: formatFollowers(artist.followers?.total),
      affinity,
      streams: `Pop ${artist.popularity ?? affinity}/100`,
      hoursSpun: Number(Math.max(4.2, (22 - index * 1.6)).toFixed(1)),
      signatureTrack: matchingTrack?.name ?? 'Heavy Rotation Cut',
      bpm: 92 + (hash % 46),
      baseFreq: BASE_FREQS[hash % BASE_FREQS.length]!,
      accentClass: ACCENT_GRADIENTS[index % ACCENT_GRADIENTS.length]!,
      imageUrl: artist.images?.[0]?.url,
      spotifyUrl: matchingTrack?.external_urls?.spotify ?? artist.external_urls?.spotify,
    };
  });
}

function mapTopTracks(tracks: SpotifyTrackRaw[]): MusicTrackItem[] {
  return tracks.slice(0, 10).map((track, index) => {
    const hash = stableHash(track.id || track.name);
    const popularity = track.popularity ?? Math.max(60, 96 - index * 3);
    return {
      rank: index + 1,
      id: `sp-trk-${track.id}`,
      title: track.name,
      artist: track.artists.map((a) => a.name).join(', '),
      album: track.album?.name ?? 'Single',
      duration: formatDurationMs(track.duration_ms),
      bpm: 94 + (hash % 44),
      musicalKey: MUSICAL_KEYS[hash % MUSICAL_KEYS.length]!,
      energy: Math.min(98, 66 + (hash % 30)),
      focus: Math.min(98, 72 + ((hash >> 3) % 25)),
      plays: popularity,
      baseFreq: BASE_FREQS[hash % BASE_FREQS.length]!,
      imageUrl: track.album?.images?.[0]?.url,
      spotifyUrl: track.external_urls?.spotify,
    };
  });
}

function buildGenresFromArtists(artists: SpotifyArtistRaw[]): GenreBreakdownItem[] {
  const counts = new Map<string, number>();
  artists.forEach((artist, idx) => {
    const weight = Math.max(1, 12 - idx);
    for (const genre of artist.genres ?? []) {
      const normalized = genre.trim().toLowerCase();
      if (!normalized) continue;
      counts.set(normalized, (counts.get(normalized) ?? 0) + weight);
    }
  });

  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  const totalWeight = sorted.reduce((acc, [, w]) => acc + w, 0);
  if (sorted.length === 0 || totalWeight === 0) {
    return [];
  }

  return sorted.map(([genre, weight], idx) => {
    const share = Math.max(6, Math.round((weight / totalWeight) * 100));
    const hash = stableHash(genre);
    const lowBpm = 90 + (hash % 28);
    return {
      id: `sp-genre-${idx}`,
      name: titleCaseGenre(genre),
      share,
      delta: 'Live Spotify',
      bpmRange: `${lowBpm}–${lowBpm + 18} BPM`,
      subgenres: [titleCaseGenre(genre), 'Spotify Top Artists'],
      barClass: GENRE_BAR_CLASSES[idx % GENRE_BAR_CLASSES.length]!,
    };
  });
}

function buildAlbumsFromTracks(tracks: SpotifyTrackRaw[]): AlbumShowcaseItem[] {
  const albumMap = new Map<
    string,
    {
      album: SpotifyAlbumRaw;
      artist: string;
      standoutTrack: string;
      score: number;
      totalMs: number;
    }
  >();

  tracks.forEach((track, idx) => {
    const album = track.album;
    if (!album?.id) return;
    const existing = albumMap.get(album.id);
    const weight = Math.max(1, 20 - idx);
    if (existing) {
      existing.score += weight;
      existing.totalMs += track.duration_ms;
    } else {
      albumMap.set(album.id, {
        album,
        artist: track.artists.map((a) => a.name).join(', '),
        standoutTrack: track.name,
        score: weight,
        totalMs: track.duration_ms,
      });
    }
  });

  return [...albumMap.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map((entry, idx) => {
      const hash = stableHash(entry.album.id);
      const parsedYear = Number.parseInt(entry.album.release_date?.slice(0, 4) ?? '', 10);
      return {
        id: `sp-alb-${entry.album.id}`,
        title: entry.album.name,
        artist: entry.artist,
        year: Number.isFinite(parsedYear) ? parsedYear : new Date().getFullYear(),
        label: 'Spotify Library',
        minutesSpun: Math.max(45, Math.round((entry.totalMs / 60_000) * (12 - idx))),
        completionRate: Math.max(91, 99 - idx),
        standoutTrack: entry.standoutTrack,
        sonicTag: 'SPOTIFY TOP ROTATION',
        bpm: 96 + (hash % 40),
        baseFreq: BASE_FREQS[hash % BASE_FREQS.length]!,
        gradientClass: ALBUM_GRADIENTS[idx % ALBUM_GRADIENTS.length]!,
        imageUrl: entry.album.images?.[0]?.url,
        spotifyUrl: entry.album.external_urls?.spotify,
      };
    });
}

function mapRecentlyPlayed(
  recentItems: SpotifyRecentItemRaw[],
  nowPlaying: SpotifyNowPlaying | null,
): RecentPlayItem[] {
  const mapped: RecentPlayItem[] = [];

  if (nowPlaying && nowPlaying.isPlaying) {
    const hash = stableHash(nowPlaying.title + nowPlaying.artist);
    mapped.push({
      id: `sp-now-${hash}`,
      title: nowPlaying.title,
      artist: nowPlaying.artist,
      album: nowPlaying.album,
      playedAgo: 'Now Playing · Live on Spotify',
      context: 'Spotify Active Session',
      mood: 'Live Stream',
      bpm: 100 + (hash % 36),
      duration: formatDurationMs(nowPlaying.durationMs),
      baseFreq: BASE_FREQS[hash % BASE_FREQS.length]!,
      imageUrl: nowPlaying.imageUrl,
      spotifyUrl: nowPlaying.spotifyUrl,
    });
  }

  for (const item of recentItems.slice(0, 12)) {
    const track = item.track;
    if (!track?.id) continue;
    const hash = stableHash(track.id + item.played_at);
    mapped.push({
      id: `sp-rec-${track.id}-${item.played_at}`,
      title: track.name,
      artist: track.artists.map((a) => a.name).join(', '),
      album: track.album?.name ?? 'Single',
      playedAgo: formatRelativeTime(item.played_at),
      context: item.context?.type
        ? `Spotify · ${titleCaseGenre(item.context.type)}`
        : 'Spotify History',
      mood: 'Synced Play',
      bpm: 94 + (hash % 42),
      duration: formatDurationMs(track.duration_ms),
      baseFreq: BASE_FREQS[hash % BASE_FREQS.length]!,
      imageUrl: track.album?.images?.[0]?.url,
      spotifyUrl: track.external_urls?.spotify,
    });
  }

  return mapped.slice(0, 12);
}

function buildCircadianFromRecent(
  recentItems: SpotifyRecentItemRaw[],
): SpotifyCircadianSlot[] | null {
  if (recentItems.length < 6) return null;
  const buckets = new Array<number>(24).fill(0);

  for (const item of recentItems) {
    const ms = Date.parse(item.played_at);
    if (!Number.isFinite(ms)) continue;
    // Shift UTC to IST (+5:30) for studio local clock alignment
    const istDate = new Date(ms + 5.5 * 60 * 60 * 1000);
    const hour = istDate.getUTCHours();
    buckets[hour] = (buckets[hour] ?? 0) + 1;
  }

  const maxCount = Math.max(...buckets, 1);
  return buckets.map((count, hour) => ({
    hour: hour.toString().padStart(2, '0'),
    pct: Math.max(8, Math.round((count / maxCount) * 100)),
    zone: hourZoneLabel(hour),
  }));
}

/* -------------------------------------------------------------------------- */
/*                           Public Server Loaders                            */
/* -------------------------------------------------------------------------- */

export async function fetchSpotifyNowPlaying(): Promise<SpotifyNowPlaying | null> {
  const accessToken = await getSpotifyAccessToken();
  if (!accessToken) return null;

  const raw = await spotifyGet<SpotifyCurrentlyPlayingRaw>(
    accessToken,
    '/me/player/currently-playing',
  );
  if (!raw?.item) return null;

  return {
    isPlaying: Boolean(raw.is_playing),
    title: raw.item.name,
    artist: raw.item.artists.map((a) => a.name).join(', '),
    album: raw.item.album?.name ?? 'Single',
    imageUrl: raw.item.album?.images?.[0]?.url,
    spotifyUrl: raw.item.external_urls?.spotify,
    durationMs: raw.item.duration_ms,
    progressMs: raw.progress_ms ?? 0,
  };
}

export async function fetchSpotifyDefaultTrack(): Promise<SpotifyNowPlaying | null> {
  const accessToken = await getSpotifyAccessToken();
  if (!accessToken) return null;

  const topRaw = await spotifyGet<SpotifyPagedResponse<SpotifyTrackRaw>>(
    accessToken,
    '/me/top/tracks?time_range=short_term&limit=1',
    300,
  );
  const track = topRaw?.items?.[0];
  if (!track) return null;

  return {
    isPlaying: false,
    title: track.name,
    artist: track.artists.map((a) => a.name).join(', '),
    album: track.album?.name ?? 'Single',
    imageUrl: track.album?.images?.[0]?.url,
    spotifyUrl: track.external_urls?.spotify,
    durationMs: track.duration_ms,
    progressMs: 0,
  };
}

export async function fetchSpotifyMusicUniverseData(): Promise<SpotifyMusicData | null> {
  const accessToken = await getSpotifyAccessToken();
  if (!accessToken) return lastKnownMusicData;

  const [
    profile,
    shortArtists,
    mediumArtists,
    longArtists,
    shortTracks,
    mediumTracks,
    longTracks,
    recentRaw,
    currentlyPlayingRaw,
  ] = await Promise.all([
    spotifyGet<SpotifyProfileRaw>(accessToken, '/me', 3600),
    spotifyGet<SpotifyPagedResponse<SpotifyArtistRaw>>(
      accessToken,
      '/me/top/artists?time_range=short_term&limit=10',
      300,
    ),
    spotifyGet<SpotifyPagedResponse<SpotifyArtistRaw>>(
      accessToken,
      '/me/top/artists?time_range=medium_term&limit=10',
      600,
    ),
    spotifyGet<SpotifyPagedResponse<SpotifyArtistRaw>>(
      accessToken,
      '/me/top/artists?time_range=long_term&limit=10',
      1800,
    ),
    spotifyGet<SpotifyPagedResponse<SpotifyTrackRaw>>(
      accessToken,
      '/me/top/tracks?time_range=short_term&limit=10',
      300,
    ),
    spotifyGet<SpotifyPagedResponse<SpotifyTrackRaw>>(
      accessToken,
      '/me/top/tracks?time_range=medium_term&limit=10',
      600,
    ),
    spotifyGet<SpotifyPagedResponse<SpotifyTrackRaw>>(
      accessToken,
      '/me/top/tracks?time_range=long_term&limit=10',
      1800,
    ),
    spotifyGet<SpotifyPagedResponse<SpotifyRecentItemRaw>>(
      accessToken,
      '/me/player/recently-played?limit=50',
      120,
    ),
    spotifyGet<SpotifyCurrentlyPlayingRaw>(accessToken, '/me/player/currently-playing'),
  ]);

  const sArtists = shortArtists?.items ?? [];
  const mArtists = mediumArtists?.items ?? [];
  const lArtists = longArtists?.items ?? [];
  const sTracks = shortTracks?.items ?? [];
  const mTracks = mediumTracks?.items ?? [];
  const lTracks = longTracks?.items ?? [];
  const recentItems = recentRaw?.items ?? [];

  if (
    sArtists.length === 0 &&
    mArtists.length === 0 &&
    lArtists.length === 0 &&
    sTracks.length === 0 &&
    recentItems.length === 0
  ) {
    return lastKnownMusicData;
  }

  const nowPlaying: SpotifyNowPlaying | null = currentlyPlayingRaw?.item
    ? {
        isPlaying: Boolean(currentlyPlayingRaw.is_playing),
        title: currentlyPlayingRaw.item.name,
        artist: currentlyPlayingRaw.item.artists.map((a) => a.name).join(', '),
        album: currentlyPlayingRaw.item.album?.name ?? 'Single',
        imageUrl: currentlyPlayingRaw.item.album?.images?.[0]?.url,
        spotifyUrl: currentlyPlayingRaw.item.external_urls?.spotify,
        durationMs: currentlyPlayingRaw.item.duration_ms,
        progressMs: currentlyPlayingRaw.progress_ms ?? 0,
      }
    : null;

  const buildPeriod = (
    artists: SpotifyArtistRaw[],
    tracks: SpotifyTrackRaw[],
  ): SpotifyPeriodOverride | undefined => {
    if (artists.length === 0 && tracks.length === 0) return undefined;
    const mappedArtists = mapTopArtists(artists, tracks);
    const mappedTracks = mapTopTracks(tracks);
    const uniqueArtistNames = new Set([
      ...artists.map((a) => a.name),
      ...tracks.flatMap((t) => t.artists.map((a) => a.name)),
    ]);
    return {
      uniqueArtists: uniqueArtistNames.size,
      topArtists: mappedArtists,
      topTracks: mappedTracks,
      genres: buildGenresFromArtists(artists),
    };
  };

  // Late-night rotation derived from 22:00–05:00 IST recently played tracks (falling back to short-term)
  const lateNightTracksRaw = recentItems
    .filter((item) => {
      const ms = Date.parse(item.played_at);
      if (!Number.isFinite(ms)) return false;
      const hour = new Date(ms + 5.5 * 60 * 60 * 1000).getUTCHours();
      return hour >= 22 || hour <= 4;
    })
    .map((i) => i.track);

  const uniqueLateNightTracks: SpotifyTrackRaw[] = [];
  const seenLateIds = new Set<string>();
  for (const t of lateNightTracksRaw) {
    if (t?.id && !seenLateIds.has(t.id)) {
      seenLateIds.add(t.id);
      uniqueLateNightTracks.push(t);
    }
  }

  const shortOverride = buildPeriod(sArtists, sTracks);
  const mediumOverride = buildPeriod(mArtists, mTracks);
  const longOverride = buildPeriod(lArtists, lTracks);
  const lateOverride =
    uniqueLateNightTracks.length >= 3
      ? buildPeriod(sArtists.length > 0 ? sArtists : lArtists, uniqueLateNightTracks)
      : shortOverride;

  const allTracksPool = [...sTracks, ...mTracks, ...lTracks, ...recentItems.map((r) => r.track)];
  const mostPlayedAlbums = buildAlbumsFromTracks(allTracksPool);
  const recentlyPlayed = mapRecentlyPlayed(recentItems, nowPlaying);
  const circadian24h = buildCircadianFromRecent(recentItems);

  const result: SpotifyMusicData = {
    connected: true,
    syncedAt: new Date().toISOString(),
    profileName: profile?.display_name ?? undefined,
    profileUrl: profile?.external_urls?.spotify,
    nowPlaying,
    periods: {
      ...(shortOverride ? { '4_weeks': shortOverride } : {}),
      ...(mediumOverride ? { '6_months': mediumOverride } : {}),
      ...(longOverride ? { all_time: longOverride } : {}),
      ...(lateOverride ? { late_night: lateOverride } : {}),
    },
    mostPlayedAlbums,
    recentlyPlayed,
    circadian24h,
  };
  lastKnownMusicData = result;
  return result;
}

export function mergePeriodSnapshot(
  base: PeriodSnapshot,
  override?: SpotifyPeriodOverride,
): PeriodSnapshot {
  if (!override) return base;
  return {
    ...base,
    uniqueArtists: override.uniqueArtists || base.uniqueArtists,
    topArtists: override.topArtists.length > 0 ? override.topArtists : base.topArtists,
    topTracks: override.topTracks.length > 0 ? override.topTracks : base.topTracks,
    genres: override.genres.length > 0 ? override.genres : base.genres,
  };
}
