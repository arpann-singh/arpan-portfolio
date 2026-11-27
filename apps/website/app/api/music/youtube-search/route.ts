import { NextRequest, NextResponse } from 'next/server';

interface YouTubeSearchItem {
  id: string;
  source: 'youtube';
  videoId: string;
  title: string;
  artist: string;
  album: string;
  duration: string;
  imageUrl: string;
}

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

/**
 * Searches YouTube for playable songs so non-logged-in visitors can search and
 * stream any full-length track directly in the YouTube audio player.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q')?.trim() ?? '';

  if (!query || query.length > 140) {
    return NextResponse.json({ results: [] }, { status: 200 });
  }

  try {
    const searchQuery = `${query} song audio`;
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery)}`;

    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      return NextResponse.json({ results: [] }, { status: 200 });
    }

    const html = await res.text();
    const match = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
    if (!match?.[1]) {
      return NextResponse.json({ results: [] }, { status: 200 });
    }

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
      data.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer
        ?.contents ?? [];

    const seen = new Set<string>();
    const results: YouTubeSearchItem[] = [];

    for (const section of sections) {
      for (const item of section.itemSectionRenderer?.contents ?? []) {
        const v = item.videoRenderer;
        const videoId = v?.videoId;
        if (!videoId || seen.has(videoId) || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
          continue;
        }
        const duration = v.lengthText?.simpleText ?? '';
        const durSec = parseDurationSeconds(duration);
        // Filter out livestreams, Shorts (<30s), and multi-hour mixes (>20m)
        if (durSec === null || durSec < 30 || durSec > 1200) {
          continue;
        }
        seen.add(videoId);
        const title = v.title?.runs?.[0]?.text?.trim() || 'Untitled Track';
        const channel = (v.ownerText?.runs?.[0]?.text?.trim() || 'YouTube Music').replace(
          /\s*-\s*Topic$/i,
          '',
        );
        results.push({
          id: `yt-search-${videoId}`,
          source: 'youtube',
          videoId,
          title,
          artist: channel,
          album: 'YouTube Audio',
          duration,
          imageUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        });
        if (results.length >= 8) break;
      }
      if (results.length >= 8) break;
    }

    return NextResponse.json(
      { results },
      { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=900' } },
    );
  } catch {
    return NextResponse.json({ results: [] }, { status: 200 });
  }
}
