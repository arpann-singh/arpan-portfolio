import type { ReadonlyRequestCookies } from 'next/dist/server/web/spec-extension/adapters/request-cookies';

const SPOTIFY_TOKEN_ENDPOINT = 'https://accounts.spotify.com/api/token';
const SPOTIFY_API_BASE = 'https://api.spotify.com/v1';

const GOOGLE_AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_ENDPOINT = 'https://www.googleapis.com/oauth2/v3/userinfo';
const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';

export const YOUTUBE_OAUTH_SCOPES = [
  'openid',
  'profile',
  'email',
  'https://www.googleapis.com/auth/youtube.readonly',
] as const;

export interface ProfileTrackItem {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: string;
  imageUrl?: string | undefined;
  spotifyUrl?: string | undefined;
  youtubeVideoId?: string | undefined;
  subtitle?: string | undefined;
}

export interface ProfileArtistItem {
  id: string;
  name: string;
  imageUrl?: string | undefined;
  followers?: string | undefined;
  spotifyUrl?: string | undefined;
}

export interface ProfilePlaylistItem {
  id: string;
  title: string;
  itemCount: number;
  imageUrl?: string | undefined;
  url: string;
}

export interface SpotifyUserProfile {
  connected: true;
  displayName: string;
  email?: string | undefined;
  avatarUrl?: string | undefined;
  country?: string | undefined;
  product?: string | undefined;
  followers?: number | undefined;
  profileUrl?: string | undefined;
  topTracks: ProfileTrackItem[];
  topArtists: ProfileArtistItem[];
  recentlyPlayed: ProfileTrackItem[];
}

export interface YouTubeUserProfile {
  connected: true;
  displayName: string;
  email?: string | undefined;
  avatarUrl?: string | undefined;
  channelTitle?: string | undefined;
  channelHandle?: string | undefined;
  channelUrl?: string | undefined;
  subscriberCount?: string | undefined;
  videoCount?: string | undefined;
  likedVideos: ProfileTrackItem[];
  playlists: ProfilePlaylistItem[];
}

export interface VisitorProfileSession {
  spotify: SpotifyUserProfile | null;
  youtube: YouTubeUserProfile | null;
  spotifyOAuthConfigured: boolean;
  youtubeOAuthConfigured: boolean;
}

export interface VisitorSessionSummary {
  spotify: {
    connected: true;
    name: string;
    avatarUrl?: string | undefined;
    product?: string | undefined;
    profileUrl?: string | undefined;
  } | null;
  youtube: {
    connected: true;
    name: string;
    avatarUrl?: string | undefined;
    handle?: string | undefined;
    channelUrl?: string | undefined;
  } | null;
  spotifyOAuthConfigured: boolean;
  youtubeOAuthConfigured: boolean;
}

function formatDurationMs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function formatIsoDuration(iso?: string): string {
  if (!iso) return '';
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!match) return '';
  const hours = Number.parseInt(match[1] ?? '0', 10);
  const mins = Number.parseInt(match[2] ?? '0', 10);
  const secs = Number.parseInt(match[3] ?? '0', 10);
  if (hours > 0) {
    return `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function formatCompactNumber(raw?: string | number): string | undefined {
  const num = typeof raw === 'number' ? raw : Number.parseInt(raw ?? '', 10);
  if (!Number.isFinite(num)) return undefined;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return num.toString();
}

export function sanitizeNextPath(raw?: string | null, fallback = '/profile'): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return fallback;
  return trimmed;
}

export function isSpotifyOAuthConfigured(): boolean {
  return Boolean(process.env.SPOTIFY_CLIENT_ID?.trim() && process.env.SPOTIFY_CLIENT_SECRET?.trim());
}

export function isYouTubeOAuthConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim());
}

export function getYouTubeRedirectUri(requestOrigin?: string): string {
  const configured = process.env.GOOGLE_REDIRECT_URI?.trim();
  if (configured) return configured;
  if (requestOrigin) {
    return `${requestOrigin.replace(/\/$/, '')}/api/youtube/callback`;
  }
  return 'http://localhost:3000/api/youtube/callback';
}

export function getYouTubeAuthorizeUrl(state: string, requestOrigin?: string): string | null {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!clientId) return null;

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: getYouTubeRedirectUri(requestOrigin),
    response_type: 'code',
    scope: YOUTUBE_OAUTH_SCOPES.join(' '),
    access_type: 'offline',
    prompt: 'consent',
    state,
  });

  return `${GOOGLE_AUTH_ENDPOINT}?${params.toString()}`;
}

export async function exchangeYouTubeAuthCode(
  code: string,
  requestOrigin?: string,
): Promise<{
  accessToken: string | null;
  refreshToken: string | null;
  expiresIn: number;
  error?: string;
}> {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return {
      accessToken: null,
      refreshToken: null,
      expiresIn: 0,
      error: 'Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET.',
    };
  }

  try {
    const response = await fetch(GOOGLE_TOKEN_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: getYouTubeRedirectUri(requestOrigin),
        grant_type: 'authorization_code',
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });

    const data = (await response.json().catch(() => ({}))) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
      error?: string;
      error_description?: string;
    };

    if (!response.ok || !data.access_token) {
      return {
        accessToken: null,
        refreshToken: null,
        expiresIn: 0,
        error: data.error_description || data.error || `HTTP ${response.status}`,
      };
    }

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token ?? null,
      expiresIn: data.expires_in ?? 3600,
    };
  } catch {
    return {
      accessToken: null,
      refreshToken: null,
      expiresIn: 0,
      error: 'Network error communicating with Google OAuth.',
    };
  }
}

/* -------------------------------------------------------------------------- */
/*                      Spotify Visitor Token & Profile                       */
/* -------------------------------------------------------------------------- */

async function getVisitorSpotifyAccessToken(
  cookies: ReadonlyRequestCookies,
): Promise<string | null> {
  const clientId = process.env.SPOTIFY_CLIENT_ID?.trim();
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET?.trim();
  const explicitlyLoggedOut = cookies.get('spotify_player_logged_out')?.value === '1';
  const cookieRefresh = cookies.get('spotify_player_refresh')?.value?.trim();
  const devFallback =
    !explicitlyLoggedOut && process.env.NODE_ENV !== 'production'
      ? process.env.SPOTIFY_REFRESH_TOKEN?.trim()
      : undefined;
  const refreshToken = cookieRefresh || devFallback;

  if (!clientId || !clientSecret || !refreshToken) return null;

  try {
    const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    const res = await fetch(SPOTIFY_TOKEN_ENDPOINT, {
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

    if (!res.ok) return null;
    const data = (await res.json()) as { access_token?: string };
    return data.access_token ?? null;
  } catch {
    return null;
  }
}

async function spotifyUserGet<T>(accessToken: string, endpoint: string): Promise<T | null> {
  try {
    const res = await fetch(`${SPOTIFY_API_BASE}${endpoint}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok || res.status === 204) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

interface SpotifyMeRaw {
  display_name?: string | null;
  email?: string | null;
  country?: string | null;
  product?: string | null;
  followers?: { total?: number };
  images?: Array<{ url: string }>;
  external_urls?: { spotify?: string };
}

interface SpotifyTrackLite {
  id: string;
  name: string;
  duration_ms: number;
  artists: Array<{ name: string }>;
  album: {
    name: string;
    images?: Array<{ url: string }>;
  };
  external_urls?: { spotify?: string };
}

interface SpotifyArtistLite {
  id: string;
  name: string;
  followers?: { total?: number };
  images?: Array<{ url: string }>;
  external_urls?: { spotify?: string };
}

async function fetchSpotifyVisitorProfile(
  cookies: ReadonlyRequestCookies,
  includeDetails: boolean,
): Promise<SpotifyUserProfile | null> {
  const token = await getVisitorSpotifyAccessToken(cookies);
  if (!token) return null;

  const me = await spotifyUserGet<SpotifyMeRaw>(token, '/me');
  if (!me) return null;

  if (!includeDetails) {
    return {
      connected: true,
      displayName: me.display_name?.trim() || 'Spotify Listener',
      email: me.email ?? undefined,
      avatarUrl: me.images?.[0]?.url,
      country: me.country ?? undefined,
      product: me.product ?? undefined,
      followers: me.followers?.total,
      profileUrl: me.external_urls?.spotify,
      topTracks: [],
      topArtists: [],
      recentlyPlayed: [],
    };
  }

  const [topTracksRaw, topArtistsRaw, recentRaw] = await Promise.all([
    spotifyUserGet<{ items?: SpotifyTrackLite[] }>(
      token,
      '/me/top/tracks?time_range=short_term&limit=6',
    ),
    spotifyUserGet<{ items?: SpotifyArtistLite[] }>(
      token,
      '/me/top/artists?time_range=short_term&limit=6',
    ),
    spotifyUserGet<{ items?: Array<{ track: SpotifyTrackLite; played_at: string }> }>(
      token,
      '/me/player/recently-played?limit=6',
    ),
  ]);

  const mapTrack = (t: SpotifyTrackLite, prefix: string): ProfileTrackItem => ({
    id: `${prefix}-${t.id}`,
    title: t.name,
    artist: t.artists.map((a) => a.name).join(', '),
    album: t.album?.name ?? 'Single',
    duration: formatDurationMs(t.duration_ms),
    imageUrl: t.album?.images?.[0]?.url,
    spotifyUrl: t.external_urls?.spotify ?? `https://open.spotify.com/track/${t.id}`,
  });

  return {
    connected: true,
    displayName: me.display_name?.trim() || 'Spotify Listener',
    email: me.email ?? undefined,
    avatarUrl: me.images?.[0]?.url,
    country: me.country ?? undefined,
    product: me.product ?? undefined,
    followers: me.followers?.total,
    profileUrl: me.external_urls?.spotify,
    topTracks: (topTracksRaw?.items ?? []).map((t) => mapTrack(t, 'sp-prof-top')),
    topArtists: (topArtistsRaw?.items ?? []).map((a) => ({
      id: `sp-prof-art-${a.id}`,
      name: a.name,
      imageUrl: a.images?.[0]?.url,
      followers: formatCompactNumber(a.followers?.total),
      spotifyUrl: a.external_urls?.spotify,
    })),
    recentlyPlayed: (recentRaw?.items ?? [])
      .filter((r) => Boolean(r.track?.id))
      .map((r, idx) => mapTrack(r.track, `sp-prof-rec-${idx}`)),
  };
}

/* -------------------------------------------------------------------------- */
/*                      YouTube Visitor Token & Profile                       */
/* -------------------------------------------------------------------------- */

async function getVisitorYouTubeAccessToken(
  cookies: ReadonlyRequestCookies,
): Promise<string | null> {
  const existingAccess = cookies.get('youtube_access')?.value?.trim();
  if (existingAccess) return existingAccess;

  const refreshToken = cookies.get('youtube_refresh')?.value?.trim();
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!refreshToken || !clientId || !clientSecret) return null;

  try {
    const res = await fetch(GOOGLE_TOKEN_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as { access_token?: string };
    return data.access_token ?? null;
  } catch {
    return null;
  }
}

async function googleApiGet<T>(accessToken: string, url: string): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

interface GoogleUserInfoRaw {
  name?: string;
  email?: string;
  picture?: string;
}

interface YouTubeChannelResponseRaw {
  items?: Array<{
    id: string;
    snippet?: {
      title?: string;
      customUrl?: string;
      thumbnails?: { high?: { url?: string }; default?: { url?: string } };
    };
    statistics?: {
      subscriberCount?: string;
      videoCount?: string;
    };
  }>;
}

interface YouTubeLikedVideosRaw {
  items?: Array<{
    id: string;
    snippet?: {
      title?: string;
      channelTitle?: string;
      thumbnails?: { high?: { url?: string }; medium?: { url?: string } };
    };
    contentDetails?: {
      duration?: string;
    };
  }>;
}

interface YouTubePlaylistsRaw {
  items?: Array<{
    id: string;
    snippet?: {
      title?: string;
      thumbnails?: { high?: { url?: string }; medium?: { url?: string } };
    };
    contentDetails?: {
      itemCount?: number;
    };
  }>;
}

async function fetchYouTubeVisitorProfile(
  cookies: ReadonlyRequestCookies,
  includeDetails: boolean,
): Promise<YouTubeUserProfile | null> {
  const token = await getVisitorYouTubeAccessToken(cookies);
  if (!token) return null;

  const [userInfo, channelRes] = await Promise.all([
    googleApiGet<GoogleUserInfoRaw>(token, GOOGLE_USERINFO_ENDPOINT),
    googleApiGet<YouTubeChannelResponseRaw>(
      token,
      `${YOUTUBE_API_BASE}/channels?part=snippet,statistics&mine=true`,
    ),
  ]);

  if (!userInfo && !channelRes?.items?.[0]) return null;

  const channel = channelRes?.items?.[0];
  const channelTitle = channel?.snippet?.title;
  const channelHandle = channel?.snippet?.customUrl;
  const channelUrl = channelHandle
    ? `https://www.youtube.com/${channelHandle}`
    : channel?.id
      ? `https://www.youtube.com/channel/${channel.id}`
      : 'https://www.youtube.com';

  const baseProfile: YouTubeUserProfile = {
    connected: true,
    displayName: userInfo?.name || channelTitle || 'YouTube Listener',
    email: userInfo?.email,
    avatarUrl:
      channel?.snippet?.thumbnails?.high?.url ||
      userInfo?.picture ||
      channel?.snippet?.thumbnails?.default?.url,
    channelTitle,
    channelHandle,
    channelUrl,
    subscriberCount: formatCompactNumber(channel?.statistics?.subscriberCount),
    videoCount: formatCompactNumber(channel?.statistics?.videoCount),
    likedVideos: [],
    playlists: [],
  };

  if (!includeDetails) return baseProfile;

  const [likedRaw, playlistsRaw] = await Promise.all([
    googleApiGet<YouTubeLikedVideosRaw>(
      token,
      `${YOUTUBE_API_BASE}/videos?part=snippet,contentDetails&myRating=like&maxResults=6`,
    ),
    googleApiGet<YouTubePlaylistsRaw>(
      token,
      `${YOUTUBE_API_BASE}/playlists?part=snippet,contentDetails&mine=true&maxResults=6`,
    ),
  ]);

  baseProfile.likedVideos = (likedRaw?.items ?? []).map((v) => ({
    id: `yt-liked-${v.id}`,
    title: v.snippet?.title || 'Liked YouTube Video',
    artist: (v.snippet?.channelTitle || 'YouTube').replace(/\s*-\s*Topic$/i, ''),
    album: 'YouTube Liked',
    duration: formatIsoDuration(v.contentDetails?.duration),
    imageUrl:
      v.snippet?.thumbnails?.high?.url ||
      v.snippet?.thumbnails?.medium?.url ||
      `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
    youtubeVideoId: v.id,
  }));

  baseProfile.playlists = (playlistsRaw?.items ?? []).map((p) => ({
    id: p.id,
    title: p.snippet?.title || 'Untitled Playlist',
    itemCount: p.contentDetails?.itemCount ?? 0,
    imageUrl: p.snippet?.thumbnails?.high?.url || p.snippet?.thumbnails?.medium?.url,
    url: `https://www.youtube.com/playlist?list=${p.id}`,
  }));

  return baseProfile;
}

/* -------------------------------------------------------------------------- */
/*                           Public Session Loaders                           */
/* -------------------------------------------------------------------------- */

export async function fetchVisitorProfileSession(
  cookies: ReadonlyRequestCookies,
): Promise<VisitorProfileSession> {
  const [spotify, youtube] = await Promise.all([
    fetchSpotifyVisitorProfile(cookies, true),
    fetchYouTubeVisitorProfile(cookies, true),
  ]);

  return {
    spotify,
    youtube,
    spotifyOAuthConfigured: isSpotifyOAuthConfigured(),
    youtubeOAuthConfigured: isYouTubeOAuthConfigured(),
  };
}

export async function fetchVisitorSessionSummary(
  cookies: ReadonlyRequestCookies,
): Promise<VisitorSessionSummary> {
  const [spotify, youtube] = await Promise.all([
    fetchSpotifyVisitorProfile(cookies, false),
    fetchYouTubeVisitorProfile(cookies, false),
  ]);

  return {
    spotify: spotify
      ? {
          connected: true,
          name: spotify.displayName,
          avatarUrl: spotify.avatarUrl,
          product: spotify.product,
          profileUrl: spotify.profileUrl,
        }
      : null,
    youtube: youtube
      ? {
          connected: true,
          name: youtube.displayName,
          avatarUrl: youtube.avatarUrl,
          handle: youtube.channelHandle,
          channelUrl: youtube.channelUrl,
        }
      : null,
    spotifyOAuthConfigured: isSpotifyOAuthConfigured(),
    youtubeOAuthConfigured: isYouTubeOAuthConfigured(),
  };
}
