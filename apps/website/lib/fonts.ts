import {
  Bebas_Neue,
  Caveat,
  Instrument_Serif,
  Inter,
  JetBrains_Mono,
  Manrope,
  Space_Grotesk,
  Syne,
} from 'next/font/google';

/**
 * Self-hosted, zero-CLS font loading for both CMS-selectable typography presets
 * (`syne-inter` and `grotesk-manrope`) plus Bebas Neue, Alex Brush, Instrument Serif, and JetBrains Mono.
 */

const syne = Syne({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-syne',
  display: 'swap',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-inter',
  display: 'swap',
});

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-manrope',
  display: 'swap',
});

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-instrument-serif',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

const bebasNeue = Bebas_Neue({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-condensed',
  display: 'swap',
});

const caveat = Caveat({
  subsets: ['latin'],
  weight: ['500', '600'],
  variable: '--font-script',
  display: 'swap',
});

export const STUDIO_FONT_CLASSES = [
  syne.variable,
  spaceGrotesk.variable,
  inter.variable,
  manrope.variable,
  instrumentSerif.variable,
  jetbrainsMono.variable,
  bebasNeue.variable,
  caveat.variable,
].join(' ');

export const NEXT_FONT_VARIABLE_MAP: Readonly<Record<string, string>> = {
  Syne: 'var(--font-syne)',
  'Space Grotesk': 'var(--font-space-grotesk)',
  Inter: 'var(--font-inter)',
  Manrope: 'var(--font-manrope)',
  'Instrument Serif': 'var(--font-instrument-serif)',
  'JetBrains Mono': 'var(--font-jetbrains-mono)',
};
