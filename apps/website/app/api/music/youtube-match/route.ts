import { NextRequest, NextResponse } from 'next/server';

interface YouTubeCandidate {
  videoId: string;
  title: string;
  channel: string;
  duration: string;
  score: number;
}

interface CacheEntry {
  expiresAt: number;
  candidates: YouTubeCandidate[];
}

const CACHE_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const matchCache = new Map<string, CacheEntry>();

function parseDurationSeconds(text?: string): number | null {
  if (!text) return null;
  const parts = text
    .trim()
    .split(':')
    .map((p) => Number.parseInt(p, 10));
  if (parts.some((n) => !Number.isFinite(n))) return null;
  if (parts.length === 2) return parts[0]! * 60 + parts[1]!;
  if (parts.length === 3) return parts[0]! * 3600 + parts[1]! * 60 + parts[2]!;
  return null;
}

function normalize(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function scoreCandidate(
  videoTitle: string,
  channel: string,
  durationSec: number | null,
  targetTitle: string,
  targetArtist: string,
): number {
  const normVid = normalize(videoTitle);
  const normChan = normalize(channel);
  const normTitle = normalize(targetTitle);
  const primaryArtist = normalize(targetArtist.split(',')[0] ?? targetArtist);

  let score = 0;

  // Title relevance
  if (normTitle && normVid.includes(normTitle)) score += 45;
  else {
    const titleWords = normTitle.split(' ').filter((w) => w.length > 2);
    const matched = titleWords.filter((w) => normVid.includes(w)).length;
    score += titleWords.length > 0 ? Math.round((matched / titleWords.length) * 30) : 0;
  }

  // Artist relevance
  if (primaryArtist) {
    if (normChan.includes(primaryArtist)) score += 35;
    if (normVid.includes(primaryArtist)) score += 20;
  }

  // Prefer official audio / Topic / VEVO / official music video
  if (channel.endsWith(' - Topic')) score += 26;
  if (normChan.includes('vevo')) score += 22;
  if (normVid.includes('official audio')) score += 24;
  if (normVid.includes('official music video') || normVid.includes('official video')) score += 18;
  if (normVid.includes('audio')) score += 8;

  // Penalize unofficial edits unless present in the original track title
  const penaltyKeywords = [
    'slowed',
    'reverb',
    'nightcore',
    '8d',
    'karaoke',
    'instrumental',
    'reaction',
    'tutorial',
    'piano cover',
    'guitar cover',
    'acoustic cover',
    'remix',
    'sped up',
    'mashup',
    'lo fi',
    'lofi',
  ];
  for (const kw of penaltyKeywords) {
    if (normVid.includes(kw) && !normTitle.includes(kw)) {
      score -= 35;
    }
  }
  if (normVid.includes('lyrics') && !normTitle.includes('lyrics')) {
    score -= 8;
  }

  // Duration sanity: standard song length 1:15 – 12:00
  if (durationSec === null) {
    score -= 50; // likely livestream
  } else if (durationSec < 45 || durationSec > 900) {
    score -= 40;
  } else if (durationSec >= 90 && durationSec <= 540) {
    score += 12;
  }

  return score;
}

async function searchYouTubeCandidates(
  title: string,
  artist: string,
): Promise<YouTubeCandidate[]> {
  const query = `${artist.split(',')[0]?.trim() || artist} ${title} official audio`.trim();
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;

  const res = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
    },
    cache: 'no-store',
  });

  if (!res.ok) return [];
  const html = await res.text();
  const match = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
  if (!match?.[1]) return [];

  const data = JSON.parse(match[1]) as {
    contents?: {
      twoColumnSearchResultsRenderer?: {
        primaryContents?: {
          sectionListRenderer?: {
            contents?: Array<{
              itemSectionRenderer?: {
                contents?: Array<{
                  videoRenderer?: {
                    videoId?: string;
                    title?: { runs?: Array<{ text?: string }> };
                    lengthText?: { simpleText?: string };
                    ownerText?: { runs?: Array<{ text?: string }> };
                  };
                }>;
              };
            }>;
          };
        };
      };
    };
  };

  const sections =
    data.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents ??
    [];

  const seen = new Set<string>();
  const candidates: YouTubeCandidate[] = [];

  for (const section of sections) {
    for (const item of section.itemSectionRenderer?.contents ?? []) {
      const v = item.videoRenderer;
      const videoId = v?.videoId;
      if (!videoId || seen.has(videoId) || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
        continue;
      }
      seen.add(videoId);
      const vidTitle = v.title?.runs?.[0]?.text ?? '';
      const channel = v.ownerText?.runs?.[0]?.text ?? '';
      const duration = v.lengthText?.simpleText ?? '';
      const durationSec = parseDurationSeconds(duration);
      const score = scoreCandidate(vidTitle, channel, durationSec, title, artist);
      candidates.push({ videoId, title: vidTitle, channel, duration, score });
    }
  }

  return candidates.sort((a, b) => b.score - a.score).slice(0, 5);
}

/**
 * Resolves a track's title + artist into ranked embeddable YouTube video IDs
 * so any visitor can stream full-length audio without Spotify Premium or login.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const title = searchParams.get('title')?.trim() ?? '';
  const artist = searchParams.get('artist')?.trim() ?? '';

  if (!title || title.length > 160 || artist.length > 160) {
    return NextResponse.json(
      { error: 'Provide a valid track title (and optional artist).' },
      { status: 400 },
    );
  }

  const cacheKey = `${normalize(artist)}::${normalize(title)}`;
  const cached = matchCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json(
      {
        videoId: cached.candidates[0]?.videoId ?? null,
        candidates: cached.candidates,
        cached: true,
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800',
        },
      },
    );
  }

  try {
    const candidates = await searchYouTubeCandidates(title, artist);
    if (candidates.length > 0) {
      if (matchCache.size > 300) {
        const firstKey = matchCache.keys().next().value;
        if (firstKey) matchCache.delete(firstKey);
      }
      matchCache.set(cacheKey, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        candidates,
      });
    }

    return NextResponse.json(
      {
        videoId: candidates[0]?.videoId ?? null,
        candidates,
        cached: false,
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800',
        },
      },
    );
  } catch {
    return NextResponse.json(
      { videoId: null, candidates: [], error: 'YouTube match lookup failed.' },
      { status: 502 },
    );
  }
}
