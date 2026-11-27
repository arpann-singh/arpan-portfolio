'use client';

import { useEffect, useState } from 'react';

export interface AlbumPalette {
  /** Primary vibrant color extracted from album artwork: `rgb(r, g, b)` */
  primary: string;
  /** Harmonious secondary color from artwork (or hue-shifted companion): `rgb(r, g, b)` */
  secondary: string;
  /** Soft translucent radial wash tint */
  tintSoft: string;
  /** Secondary translucent wash tint */
  tintSecondary: string;
  /** Whisper-thin luminous border */
  border: string;
  /** Ambient bloom box-shadow color */
  glow: string;
  /** High-contrast icon/text color on top of `primary` */
  onPrimary: string;
}

export const DEFAULT_ALBUM_PALETTE: AlbumPalette = {
  primary: 'rgb(168, 132, 255)',
  secondary: 'rgb(96, 198, 255)',
  tintSoft: 'rgba(168, 132, 255, 0.16)',
  tintSecondary: 'rgba(96, 198, 255, 0.14)',
  border: 'rgba(168, 132, 255, 0.34)',
  glow: 'rgba(168, 132, 255, 0.32)',
  onPrimary: 'rgb(12, 12, 15)',
};

const paletteCache = new Map<string, AlbumPalette>();

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h * 60, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hn = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hn < 60) [r, g, b] = [c, x, 0];
  else if (hn < 120) [r, g, b] = [x, c, 0];
  else if (hn < 180) [r, g, b] = [0, c, x];
  else if (hn < 240) [r, g, b] = [0, x, c];
  else if (hn < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

function tuneAestheticColor(r: number, g: number, b: number): [number, number, number] {
  const [h, s, l] = rgbToHsl(r, g, b);
  // Keep palette rich, luminous, and tasteful — never muddy dark or washed-out gray
  const tunedS = s < 0.14 ? Math.min(0.28, s + 0.12) : Math.max(0.48, Math.min(0.84, s * 1.15));
  const tunedL = Math.max(0.54, Math.min(0.68, l < 0.35 ? 0.58 : l > 0.78 ? 0.66 : l));
  return hslToRgb(h, tunedS, tunedL);
}

function hueDistance(h1: number, h2: number): number {
  const diff = Math.abs(h1 - h2) % 360;
  return diff > 180 ? 360 - diff : diff;
}

function buildPaletteFromRgb(
  p: [number, number, number],
  s: [number, number, number],
): AlbumPalette {
  const [pr, pg, pb] = tuneAestheticColor(p[0], p[1], p[2]);
  const [sr, sg, sb] = tuneAestheticColor(s[0], s[1], s[2]);

  // Relative luminance check for crisp Play button icon contrast
  const luminance = (0.299 * pr + 0.587 * pg + 0.114 * pb) / 255;

  return {
    primary: `rgb(${pr}, ${pg}, ${pb})`,
    secondary: `rgb(${sr}, ${sg}, ${sb})`,
    tintSoft: `rgba(${pr}, ${pg}, ${pb}, 0.18)`,
    tintSecondary: `rgba(${sr}, ${sg}, ${sb}, 0.14)`,
    border: `rgba(${pr}, ${pg}, ${pb}, 0.34)`,
    glow: `rgba(${pr}, ${pg}, ${pb}, 0.36)`,
    onPrimary: luminance > 0.58 ? 'rgb(12, 12, 15)' : 'rgb(255, 255, 255)',
  };
}

function extractPaletteFromImage(imageUrl: string): Promise<AlbumPalette> {
  const cached = paletteCache.get(imageUrl);
  if (cached) return Promise.resolve(cached);

  return new Promise((resolve) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      resolve(DEFAULT_ALBUM_PALETTE);
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';

    img.onload = () => {
      try {
        const size = 28;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(DEFAULT_ALBUM_PALETTE);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        // Bucket quantized colors (4-bit per channel) and score by vibrancy + frequency
        const buckets = new Map<
          string,
          { rSum: number; gSum: number; bSum: number; count: number; satSum: number; hue: number }
        >();

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i] ?? 0;
          const g = data[i + 1] ?? 0;
          const b = data[i + 2] ?? 0;
          const a = data[i + 3] ?? 255;
          if (a < 180) continue;

          const [h, s, l] = rgbToHsl(r, g, b);
          // Skip extreme blacks and pure whites
          if (l < 0.09 || l > 0.92) continue;

          const key = `${r >> 4}-${g >> 4}-${b >> 4}`;
          const existing = buckets.get(key);
          if (existing) {
            existing.rSum += r;
            existing.gSum += g;
            existing.bSum += b;
            existing.count += 1;
            existing.satSum += s;
          } else {
            buckets.set(key, { rSum: r, gSum: g, bSum: b, count: 1, satSum: s, hue: h });
          }
        }

        const scored = [...buckets.values()]
          .map((bucket) => {
            const avgR = Math.round(bucket.rSum / bucket.count);
            const avgG = Math.round(bucket.gSum / bucket.count);
            const avgB = Math.round(bucket.bSum / bucket.count);
            const avgSat = bucket.satSum / bucket.count;
            const [h] = rgbToHsl(avgR, avgG, avgB);
            // Balance saturation vibrancy with visual dominance
            const score = bucket.count * (0.35 + avgSat * avgSat * 2.8);
            return { rgb: [avgR, avgG, avgB] as [number, number, number], hue: h, score };
          })
          .sort((a, b) => b.score - a.score);

        if (scored.length === 0) {
          resolve(DEFAULT_ALBUM_PALETTE);
          return;
        }

        const primaryEntry = scored[0]!;
        const distinctSecondary = scored.find(
          (entry) => hueDistance(entry.hue, primaryEntry.hue) >= 38,
        );

        let secondaryRgb: [number, number, number];
        if (distinctSecondary) {
          secondaryRgb = distinctSecondary.rgb;
        } else {
          // Harmonious analogous companion hue (+36deg) for monochrome covers
          const [ph, ps, pl] = rgbToHsl(
            primaryEntry.rgb[0],
            primaryEntry.rgb[1],
            primaryEntry.rgb[2],
          );
          secondaryRgb = hslToRgb(ph + 36, Math.max(0.45, ps), Math.min(0.68, pl + 0.06));
        }

        const palette = buildPaletteFromRgb(primaryEntry.rgb, secondaryRgb);
        paletteCache.set(imageUrl, palette);
        resolve(palette);
      } catch {
        resolve(DEFAULT_ALBUM_PALETTE);
      }
    };

    img.onerror = () => resolve(DEFAULT_ALBUM_PALETTE);
    img.src = imageUrl;
  });
}

/**
 * React hook that extracts an adaptive, aesthetic color palette directly from an album cover URL.
 */
export function useAlbumPalette(imageUrl?: string | undefined): AlbumPalette {
  const [palette, setPalette] = useState<AlbumPalette>(() =>
    imageUrl ? paletteCache.get(imageUrl) ?? DEFAULT_ALBUM_PALETTE : DEFAULT_ALBUM_PALETTE,
  );

  useEffect(() => {
    if (!imageUrl) {
      setPalette(DEFAULT_ALBUM_PALETTE);
      return;
    }
    const cached = paletteCache.get(imageUrl);
    if (cached) {
      setPalette(cached);
      return;
    }
    let cancelled = false;
    void extractPaletteFromImage(imageUrl).then((extracted) => {
      if (!cancelled) {
        setPalette(extracted);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [imageUrl]);

  return palette;
}
