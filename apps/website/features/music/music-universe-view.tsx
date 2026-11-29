'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Check,
  Clock,
  Compass,
  Copy,
  Disc3,
  Download,
  ExternalLink,
  Flame,
  Headphones,
  Heart,
  Layers,
  Music,
  Pause,
  Play,
  Radio,
  RefreshCw,
  Share2,
  Sliders,
  Sparkles,
  TrendingUp,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { Container } from '@/components/layout/container';
import { EditorialGrid, GridCell } from '@/components/layout/editorial-grid';
import { HairlineDivider } from '@/components/layout/hairline-divider';
import { Eyebrow } from '@/components/ui/typography';
import type { ResolvedSiteShell } from '@/lib/site-defaults';
import type { SpotifyMusicData } from '@/lib/spotify';
import { cn } from '@/lib/cn';
import { useAlbumPalette } from '@/lib/album-color';
import { useGlobalMusicPlayer } from '@/components/music/global-music-player-context';
import {
  SpotifyFullPlayerDeck,
  getSpotifyPlayerLoginHref,
} from './spotify-web-player';
import { MusicSearchBar } from './music-search-bar';

/* -------------------------------------------------------------------------- */
/*                               Data Models                                  */
/* -------------------------------------------------------------------------- */

export type TimePeriodId = '4_weeks' | '6_months' | 'all_time' | 'late_night';

export interface MusicArtistItem {
  rank: number;
  id: string;
  name: string;
  monogram: string;
  primaryGenre: string;
  origin: string;
  affinity: number;
  streams: string;
  hoursSpun: number;
  signatureTrack: string;
  bpm: number;
  baseFreq: number;
  accentClass: string;
  imageUrl?: string | undefined;
  spotifyUrl?: string | undefined;
}

export interface MusicTrackItem {
  rank: number;
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: string;
  bpm: number;
  musicalKey: string;
  energy: number;
  focus: number;
  plays: number;
  baseFreq: number;
  imageUrl?: string | undefined;
  spotifyUrl?: string | undefined;
}

export interface RecentPlayItem {
  id: string;
  title: string;
  artist: string;
  album: string;
  playedAgo: string;
  context: string;
  mood: string;
  bpm: number;
  duration: string;
  baseFreq: number;
  imageUrl?: string | undefined;
  spotifyUrl?: string | undefined;
}

export interface GenreBreakdownItem {
  id: string;
  name: string;
  share: number;
  delta: string;
  bpmRange: string;
  subgenres: string[];
  barClass: string;
}

export interface AlbumShowcaseItem {
  id: string;
  title: string;
  artist: string;
  year: number;
  label: string;
  minutesSpun: number;
  completionRate: number;
  standoutTrack: string;
  sonicTag: string;
  bpm: number;
  baseFreq: number;
  gradientClass: string;
  imageUrl?: string | undefined;
  spotifyUrl?: string | undefined;
}

export interface PersonalityDimension {
  code: string;
  title: string;
  leftPole: string;
  rightPole: string;
  score: number;
  badge: string;
  summary: string;
}

export interface PeriodSnapshot {
  id: TimePeriodId;
  label: string;
  shortLabel: string;
  badge: string;
  subtitle: string;
  minutesStreamed: string;
  tracksCompleted: string;
  uniqueArtists: number;
  discoveryRate: string;
  peakWindow: string;
  archetypeCode: string;
  archetypeName: string;
  archetypeTagline: string;
  audioDna: {
    energy: number;
    focus: number;
    valence: number;
    rhythmicDrive: number;
    acousticWarmth: number;
    nocturnalIndex: number;
    avgBpm: number;
  };
  topArtists: MusicArtistItem[];
  topTracks: MusicTrackItem[];
  genres: GenreBreakdownItem[];
}

/* -------------------------------------------------------------------------- */
/*                     Curated Multi-Period Sonic Dataset                     */
/* -------------------------------------------------------------------------- */

const PERIOD_SNAPSHOTS: Record<TimePeriodId, PeriodSnapshot> = {
  '4_weeks': {
    id: '4_weeks',
    label: 'Last 4 Weeks',
    shortLabel: '4 Weeks',
    badge: 'SHORT-TERM ROTATION',
    subtitle: 'High-velocity electronic, synthwave, and late-night deep-focus engineering loops.',
    minutesStreamed: '4,890',
    tracksCompleted: '1,412',
    uniqueArtists: 148,
    discoveryRate: '38% New Artists',
    peakWindow: '22:30 – 02:30 IST',
    archetypeCode: 'ENVU',
    archetypeName: 'The Nocturnal Sonic Architect',
    archetypeTagline:
      'Engineers complex codebases to high-BPM synthwave, UK garage, and cinematic analog textures.',
    audioDna: {
      energy: 86,
      focus: 91,
      valence: 72,
      rhythmicDrive: 84,
      acousticWarmth: 38,
      nocturnalIndex: 94,
      avgBpm: 124,
    },
    topArtists: [
      {
        rank: 1,
        id: 'art-weeknd',
        name: 'The Weeknd',
        monogram: 'XO',
        primaryGenre: 'Dark Synth-Pop · Alt-R&B',
        origin: 'Toronto, CA',
        affinity: 99,
        streams: '318 plays',
        hoursSpun: 21.4,
        signatureTrack: 'After Hours',
        bpm: 112,
        baseFreq: 220,
        accentClass: 'from-rose-500/30 via-purple-500/20 to-transparent',
      },
      {
        rank: 2,
        id: 'art-daft-punk',
        name: 'Daft Punk',
        monogram: 'DP',
        primaryGenre: 'French Touch · Analog Electro',
        origin: 'Paris, FR',
        affinity: 98,
        streams: '284 plays',
        hoursSpun: 19.8,
        signatureTrack: 'Giorgio by Moroder',
        bpm: 113,
        baseFreq: 246.94,
        accentClass: 'from-amber-500/30 via-cyan-500/20 to-transparent',
      },
      {
        rank: 3,
        id: 'art-fred-again',
        name: 'Fred again..',
        monogram: 'FA',
        primaryGenre: 'Stutter House · Emotional Garage',
        origin: 'London, UK',
        affinity: 96,
        streams: '256 plays',
        hoursSpun: 16.5,
        signatureTrack: 'Delilah (pull me out of this)',
        bpm: 134,
        baseFreq: 261.63,
        accentClass: 'from-cyan-500/30 via-blue-500/20 to-transparent',
      },
      {
        rank: 4,
        id: 'art-ar-rahman',
        name: 'A.R. Rahman',
        monogram: 'AR',
        primaryGenre: 'Neo-Orchestral Fusion · Score',
        origin: 'Chennai, IN',
        affinity: 95,
        streams: '232 plays',
        hoursSpun: 17.2,
        signatureTrack: 'Kun Faya Kun',
        bpm: 96,
        baseFreq: 196,
        accentClass: 'from-emerald-500/30 via-teal-500/20 to-transparent',
      },
      {
        rank: 5,
        id: 'art-hans-zimmer',
        name: 'Hans Zimmer',
        monogram: 'HZ',
        primaryGenre: 'Cinematic Minimalist Score',
        origin: 'Frankfurt, DE',
        affinity: 94,
        streams: '214 plays',
        hoursSpun: 18.9,
        signatureTrack: 'Cornfield Chase',
        bpm: 108,
        baseFreq: 174.61,
        accentClass: 'from-indigo-500/30 via-violet-500/20 to-transparent',
      },
      {
        rank: 6,
        id: 'art-tame-impala',
        name: 'Tame Impala',
        monogram: 'TI',
        primaryGenre: 'Psychedelic Synth-Rock',
        origin: 'Perth, AU',
        affinity: 92,
        streams: '198 plays',
        hoursSpun: 13.6,
        signatureTrack: 'Let It Happen',
        bpm: 125,
        baseFreq: 293.66,
        accentClass: 'from-fuchsia-500/30 via-amber-500/20 to-transparent',
      },
      {
        rank: 7,
        id: 'art-seedhe-maut',
        name: 'Seedhe Maut',
        monogram: 'SM',
        primaryGenre: 'Desi Hip-Hop · Lyrical Rap',
        origin: 'New Delhi, IN',
        affinity: 91,
        streams: '184 plays',
        hoursSpun: 11.4,
        signatureTrack: 'Nanchaku',
        bpm: 140,
        baseFreq: 164.81,
        accentClass: 'from-red-500/30 via-orange-500/20 to-transparent',
      },
      {
        rank: 8,
        id: 'art-kavinsky',
        name: 'Kavinsky',
        monogram: 'KV',
        primaryGenre: 'Outrun · French Synthwave',
        origin: 'Paris, FR',
        affinity: 89,
        streams: '172 plays',
        hoursSpun: 10.9,
        signatureTrack: 'Nightcall',
        bpm: 91,
        baseFreq: 220,
        accentClass: 'from-blue-500/30 via-rose-500/20 to-transparent',
      },
      {
        rank: 9,
        id: 'art-odesza',
        name: 'ODESZA',
        monogram: 'OD',
        primaryGenre: 'Indietronica · Cinematic Bass',
        origin: 'Seattle, US',
        affinity: 88,
        streams: '165 plays',
        hoursSpun: 10.2,
        signatureTrack: 'A Moment Apart',
        bpm: 116,
        baseFreq: 329.63,
        accentClass: 'from-sky-500/30 via-emerald-500/20 to-transparent',
      },
      {
        rank: 10,
        id: 'art-kendrick',
        name: 'Kendrick Lamar',
        monogram: 'KL',
        primaryGenre: 'Conscious Hip-Hop · Jazz Rap',
        origin: 'Compton, US',
        affinity: 87,
        streams: '154 plays',
        hoursSpun: 9.7,
        signatureTrack: 'Money Trees',
        bpm: 72,
        baseFreq: 196,
        accentClass: 'from-amber-500/30 via-red-500/20 to-transparent',
      },
    ],
    topTracks: [
      {
        rank: 1,
        id: 'trk-after-hours',
        title: 'After Hours',
        artist: 'The Weeknd',
        album: 'After Hours',
        duration: '6:01',
        bpm: 112,
        musicalKey: 'C Minor',
        energy: 84,
        focus: 93,
        plays: 142,
        baseFreq: 261.63,
      },
      {
        rank: 2,
        id: 'trk-veridis-quo',
        title: 'Veridis Quo',
        artist: 'Daft Punk',
        album: 'Discovery',
        duration: '5:45',
        bpm: 114,
        musicalKey: 'G Minor',
        energy: 78,
        focus: 97,
        plays: 129,
        baseFreq: 196,
      },
      {
        rank: 3,
        id: 'trk-delilah',
        title: 'Delilah (pull me out of this)',
        artist: 'Fred again..',
        album: 'Actual Life 3',
        duration: '4:11',
        bpm: 134,
        musicalKey: 'E Major',
        energy: 92,
        focus: 88,
        plays: 118,
        baseFreq: 329.63,
      },
      {
        rank: 4,
        id: 'trk-cornfield-chase',
        title: 'Cornfield Chase',
        artist: 'Hans Zimmer',
        album: 'Interstellar (OST)',
        duration: '2:06',
        bpm: 108,
        musicalKey: 'A Minor',
        energy: 76,
        focus: 99,
        plays: 114,
        baseFreq: 220,
      },
      {
        rank: 5,
        id: 'trk-let-it-happen',
        title: 'Let It Happen',
        artist: 'Tame Impala',
        album: 'Currents',
        duration: '7:47',
        bpm: 125,
        musicalKey: 'C# Minor',
        energy: 89,
        focus: 87,
        plays: 106,
        baseFreq: 277.18,
      },
      {
        rank: 6,
        id: 'trk-nightcall',
        title: 'Nightcall',
        artist: 'Kavinsky',
        album: 'OutRun',
        duration: '4:18',
        bpm: 91,
        musicalKey: 'A Minor',
        energy: 74,
        focus: 92,
        plays: 98,
        baseFreq: 220,
      },
      {
        rank: 7,
        id: 'trk-kun-faya-kun',
        title: 'Kun Faya Kun',
        artist: 'A.R. Rahman',
        album: 'Rockstar',
        duration: '7:53',
        bpm: 96,
        musicalKey: 'F Major',
        energy: 69,
        focus: 94,
        plays: 94,
        baseFreq: 174.61,
      },
      {
        rank: 8,
        id: 'trk-khatta-flow',
        title: 'Khatta Flow',
        artist: 'Seedhe Maut ft. KR$NA',
        album: 'Lunch Break',
        duration: '2:49',
        bpm: 142,
        musicalKey: 'F# Minor',
        energy: 95,
        focus: 82,
        plays: 89,
        baseFreq: 185,
      },
      {
        rank: 9,
        id: 'trk-moment-apart',
        title: 'A Moment Apart',
        artist: 'ODESZA',
        album: 'A Moment Apart',
        duration: '3:54',
        bpm: 116,
        musicalKey: 'D Major',
        energy: 86,
        focus: 91,
        plays: 84,
        baseFreq: 293.66,
      },
      {
        rank: 10,
        id: 'trk-midnight-city',
        title: 'Midnight City',
        artist: 'M83',
        album: "Hurry Up, We're Dreaming",
        duration: '4:03',
        bpm: 105,
        musicalKey: 'B Minor',
        energy: 90,
        focus: 85,
        plays: 79,
        baseFreq: 246.94,
      },
    ],
    genres: [
      {
        id: 'gen-synthwave',
        name: 'Synthwave & Analog Electro',
        share: 28,
        delta: '+6.4% vs last month',
        bpmRange: '90 – 126 BPM',
        subgenres: ['French Touch', 'Outrun', 'Cyberpunk Synth'],
        barClass: 'bg-accent',
      },
      {
        id: 'gen-alt-rnb',
        name: 'Dark Synth-Pop & Alt-R&B',
        share: 22,
        delta: '+3.1% vs last month',
        bpmRange: '98 – 122 BPM',
        subgenres: ['Nocturnal Pop', 'Toronto Sound', 'Electro-Soul'],
        barClass: 'bg-rose-500',
      },
      {
        id: 'gen-cinematic',
        name: 'Cinematic Score & Neo-Classical',
        share: 18,
        delta: '+4.8% vs last month',
        bpmRange: '70 – 115 BPM',
        subgenres: ['Minimalist Organ', 'Film Score', 'Ambient Strings'],
        barClass: 'bg-cyan-500',
      },
      {
        id: 'gen-uk-garage',
        name: 'UK Garage & Melodic House',
        share: 14,
        delta: '+5.2% vs last month',
        bpmRange: '124 – 136 BPM',
        subgenres: ['Stutter House', 'Deep Progressive', 'Future Garage'],
        barClass: 'bg-emerald-500',
      },
      {
        id: 'gen-desi-hiphop',
        name: 'Desi Hip-Hop & Neo-Fusion',
        share: 10,
        delta: '+1.9% vs last month',
        bpmRange: '92 – 145 BPM',
        subgenres: ['Delhi Underground', 'Sufi Fusion', 'Boom Bap'],
        barClass: 'bg-amber-500',
      },
      {
        id: 'gen-psych-indie',
        name: 'Psychedelic Indie & Post-Rock',
        share: 8,
        delta: 'Steady rotation',
        bpmRange: '105 – 128 BPM',
        subgenres: ['Dream Pop', 'Phaser Rock', 'Lo-Fi Code'],
        barClass: 'bg-fuchsia-500',
      },
    ],
  },

  '6_months': {
    id: '6_months',
    label: 'Last 6 Months',
    shortLabel: '6 Months',
    badge: 'HALF-YEAR ARCHITECTURE',
    subtitle: 'Balanced equilibrium of progressive electronica, Indian fusion, and lyrical hip-hop.',
    minutesStreamed: '26,410',
    tracksCompleted: '7,280',
    uniqueArtists: 412,
    discoveryRate: '42% New Artists',
    peakWindow: '21:30 – 01:30 IST',
    archetypeCode: 'ENVL',
    archetypeName: 'The Polymath Frequency Curator',
    archetypeTagline:
      'Bridges continental sonic traditions with modern electronic production and full-album immersion.',
    audioDna: {
      energy: 81,
      focus: 87,
      valence: 76,
      rhythmicDrive: 80,
      acousticWarmth: 49,
      nocturnalIndex: 88,
      avgBpm: 119,
    },
    topArtists: [
      {
        rank: 1,
        id: 'art-daft-punk-6m',
        name: 'Daft Punk',
        monogram: 'DP',
        primaryGenre: 'French Touch · Analog Electro',
        origin: 'Paris, FR',
        affinity: 99,
        streams: '1,420 plays',
        hoursSpun: 94.2,
        signatureTrack: 'Instant Crush',
        bpm: 110,
        baseFreq: 246.94,
        accentClass: 'from-amber-500/30 via-cyan-500/20 to-transparent',
      },
      {
        rank: 2,
        id: 'art-weeknd-6m',
        name: 'The Weeknd',
        monogram: 'XO',
        primaryGenre: 'Dark Synth-Pop · Alt-R&B',
        origin: 'Toronto, CA',
        affinity: 98,
        streams: '1,340 plays',
        hoursSpun: 88.5,
        signatureTrack: 'Starboy',
        bpm: 116,
        baseFreq: 220,
        accentClass: 'from-rose-500/30 via-purple-500/20 to-transparent',
      },
      {
        rank: 3,
        id: 'art-ar-rahman-6m',
        name: 'A.R. Rahman',
        monogram: 'AR',
        primaryGenre: 'Neo-Orchestral Fusion · Score',
        origin: 'Chennai, IN',
        affinity: 97,
        streams: '1,180 plays',
        hoursSpun: 82.0,
        signatureTrack: 'Dil Se Re',
        bpm: 104,
        baseFreq: 196,
        accentClass: 'from-emerald-500/30 via-teal-500/20 to-transparent',
      },
      {
        rank: 4,
        id: 'art-tame-impala-6m',
        name: 'Tame Impala',
        monogram: 'TI',
        primaryGenre: 'Psychedelic Synth-Rock',
        origin: 'Perth, AU',
        affinity: 95,
        streams: '980 plays',
        hoursSpun: 64.1,
        signatureTrack: 'The Less I Know The Better',
        bpm: 117,
        baseFreq: 293.66,
        accentClass: 'from-fuchsia-500/30 via-amber-500/20 to-transparent',
      },
      {
        rank: 5,
        id: 'art-hans-zimmer-6m',
        name: 'Hans Zimmer',
        monogram: 'HZ',
        primaryGenre: 'Cinematic Minimalist Score',
        origin: 'Frankfurt, DE',
        affinity: 94,
        streams: '910 plays',
        hoursSpun: 71.3,
        signatureTrack: 'Time',
        bpm: 92,
        baseFreq: 174.61,
        accentClass: 'from-indigo-500/30 via-violet-500/20 to-transparent',
      },
      {
        rank: 6,
        id: 'art-fred-again-6m',
        name: 'Fred again..',
        monogram: 'FA',
        primaryGenre: 'Stutter House · Emotional Garage',
        origin: 'London, UK',
        affinity: 93,
        streams: '845 plays',
        hoursSpun: 52.8,
        signatureTrack: 'adore u',
        bpm: 128,
        baseFreq: 261.63,
        accentClass: 'from-cyan-500/30 via-blue-500/20 to-transparent',
      },
      {
        rank: 7,
        id: 'art-linkin-park-6m',
        name: 'Linkin Park',
        monogram: 'LP',
        primaryGenre: 'Alternative Rock · Electronic Rock',
        origin: 'Agoura Hills, US',
        affinity: 91,
        streams: '790 plays',
        hoursSpun: 46.5,
        signatureTrack: 'Numb',
        bpm: 110,
        baseFreq: 185,
        accentClass: 'from-zinc-500/30 via-amber-500/20 to-transparent',
      },
      {
        rank: 8,
        id: 'art-seedhe-maut-6m',
        name: 'Seedhe Maut',
        monogram: 'SM',
        primaryGenre: 'Desi Hip-Hop · Lyrical Rap',
        origin: 'New Delhi, IN',
        affinity: 90,
        streams: '740 plays',
        hoursSpun: 41.2,
        signatureTrack: 'Namastute',
        bpm: 138,
        baseFreq: 164.81,
        accentClass: 'from-red-500/30 via-orange-500/20 to-transparent',
      },
      {
        rank: 9,
        id: 'art-kendrick-6m',
        name: 'Kendrick Lamar',
        monogram: 'KL',
        primaryGenre: 'Conscious Hip-Hop · Jazz Rap',
        origin: 'Compton, US',
        affinity: 89,
        streams: '695 plays',
        hoursSpun: 39.4,
        signatureTrack: 'DNA.',
        bpm: 139,
        baseFreq: 196,
        accentClass: 'from-amber-500/30 via-red-500/20 to-transparent',
      },
      {
        rank: 10,
        id: 'art-pritam-6m',
        name: 'Pritam',
        monogram: 'PR',
        primaryGenre: 'Contemporary Acoustic & Film Pop',
        origin: 'Kolkata, IN',
        affinity: 88,
        streams: '640 plays',
        hoursSpun: 42.1,
        signatureTrack: 'Ilahi',
        bpm: 118,
        baseFreq: 261.63,
        accentClass: 'from-emerald-500/30 via-amber-500/20 to-transparent',
      },
    ],
    topTracks: [
      {
        rank: 1,
        id: 'trk-giorgio-6m',
        title: 'Giorgio by Moroder',
        artist: 'Daft Punk',
        album: 'Random Access Memories',
        duration: '9:04',
        bpm: 113,
        musicalKey: 'A Minor',
        energy: 86,
        focus: 96,
        plays: 418,
        baseFreq: 220,
      },
      {
        rank: 2,
        id: 'trk-after-hours-6m',
        title: 'After Hours',
        artist: 'The Weeknd',
        album: 'After Hours',
        duration: '6:01',
        bpm: 112,
        musicalKey: 'C Minor',
        energy: 84,
        focus: 93,
        plays: 392,
        baseFreq: 261.63,
      },
      {
        rank: 3,
        id: 'trk-time-6m',
        title: 'Time',
        artist: 'Hans Zimmer',
        album: 'Inception (OST)',
        duration: '4:35',
        bpm: 92,
        musicalKey: 'E Minor',
        energy: 72,
        focus: 99,
        plays: 356,
        baseFreq: 164.81,
      },
      {
        rank: 4,
        id: 'trk-kun-faya-6m',
        title: 'Kun Faya Kun',
        artist: 'A.R. Rahman',
        album: 'Rockstar',
        duration: '7:53',
        bpm: 96,
        musicalKey: 'F Major',
        energy: 69,
        focus: 94,
        plays: 341,
        baseFreq: 174.61,
      },
      {
        rank: 5,
        id: 'trk-let-it-happen-6m',
        title: 'Let It Happen',
        artist: 'Tame Impala',
        album: 'Currents',
        duration: '7:47',
        bpm: 125,
        musicalKey: 'C# Minor',
        energy: 89,
        focus: 87,
        plays: 319,
        baseFreq: 277.18,
      },
      {
        rank: 6,
        id: 'trk-adore-u-6m',
        title: 'adore u',
        artist: 'Fred again.. & Obongjayar',
        album: 'ten days',
        duration: '3:40',
        bpm: 128,
        musicalKey: 'G Major',
        energy: 91,
        focus: 86,
        plays: 294,
        baseFreq: 196,
      },
      {
        rank: 7,
        id: 'trk-instant-crush-6m',
        title: 'Instant Crush ft. Julian Casablancas',
        artist: 'Daft Punk',
        album: 'Random Access Memories',
        duration: '5:37',
        bpm: 110,
        musicalKey: 'F# Minor',
        energy: 80,
        focus: 90,
        plays: 278,
        baseFreq: 185,
      },
      {
        rank: 8,
        id: 'trk-numb-6m',
        title: 'Numb',
        artist: 'Linkin Park',
        album: 'Meteora',
        duration: '3:07',
        bpm: 110,
        musicalKey: 'F# Minor',
        energy: 94,
        focus: 81,
        plays: 265,
        baseFreq: 185,
      },
      {
        rank: 9,
        id: 'trk-nanchaku-6m',
        title: 'Nanchaku',
        artist: 'Seedhe Maut ft. MC Stan',
        album: 'N',
        duration: '3:12',
        bpm: 140,
        musicalKey: 'D Minor',
        energy: 96,
        focus: 79,
        plays: 249,
        baseFreq: 293.66,
      },
      {
        rank: 10,
        id: 'trk-money-trees-6m',
        title: 'Money Trees',
        artist: 'Kendrick Lamar',
        album: 'good kid, m.A.A.d city',
        duration: '6:26',
        bpm: 72,
        musicalKey: 'E Minor',
        energy: 79,
        focus: 84,
        plays: 234,
        baseFreq: 164.81,
      },
    ],
    genres: [
      {
        id: 'gen-6m-1',
        name: 'French Touch & Analog Synth',
        share: 25,
        delta: '+4.1% half-year',
        bpmRange: '95 – 124 BPM',
        subgenres: ['Vocoder Funk', 'Modular Synth', 'Nu-Disco'],
        barClass: 'bg-accent',
      },
      {
        id: 'gen-6m-2',
        name: 'Indian Fusion & Neo-Orchestral',
        share: 21,
        delta: '+3.8% half-year',
        bpmRange: '84 – 118 BPM',
        subgenres: ['Sufi Acoustic', 'Classical Synth', 'Soundtrack'],
        barClass: 'bg-emerald-500',
      },
      {
        id: 'gen-6m-3',
        name: 'Dark Synth-Pop & Alt-R&B',
        share: 19,
        delta: '+2.4% half-year',
        bpmRange: '98 – 122 BPM',
        subgenres: ['Moody R&B', '80s Revival', 'Synth Wave'],
        barClass: 'bg-rose-500',
      },
      {
        id: 'gen-6m-4',
        name: 'Cinematic Film Score',
        share: 16,
        delta: '+5.0% half-year',
        bpmRange: '68 – 112 BPM',
        subgenres: ['IMAX Organ', 'Sci-Fi Ambient', 'Orchestral'],
        barClass: 'bg-cyan-500',
      },
      {
        id: 'gen-6m-5',
        name: 'Desi & Conscious Hip-Hop',
        share: 11,
        delta: '+2.2% half-year',
        bpmRange: '88 – 142 BPM',
        subgenres: ['Jazz Rap', 'Lyrical Drill', 'Storytelling'],
        barClass: 'bg-amber-500',
      },
      {
        id: 'gen-6m-6',
        name: 'Alternative & Psychedelic Rock',
        share: 8,
        delta: 'Core foundation',
        bpmRange: '108 – 130 BPM',
        subgenres: ['Synth Rock', 'Electronic Rock', 'Indie'],
        barClass: 'bg-fuchsia-500',
      },
    ],
  },

  all_time: {
    id: 'all_time',
    label: 'All-Time Universe',
    shortLabel: 'All-Time',
    badge: 'CANONICAL HALL OF FAME',
    subtitle: 'The permanent foundational pillars across 140,000+ lifetime minutes of music.',
    minutesStreamed: '148,920',
    tracksCompleted: '39,640',
    uniqueArtists: 1240,
    discoveryRate: 'Top 0.5% Global',
    peakWindow: '22:00 – 02:00 IST',
    archetypeCode: 'ETVU',
    archetypeName: 'The Timeless Systems Virtuoso',
    archetypeTagline:
      'Collects era-defining masterworks where analog musicianship meets futuristic sound design.',
    audioDna: {
      energy: 82,
      focus: 90,
      valence: 75,
      rhythmicDrive: 81,
      acousticWarmth: 54,
      nocturnalIndex: 91,
      avgBpm: 117,
    },
    topArtists: [
      {
        rank: 1,
        id: 'art-all-1',
        name: 'Daft Punk',
        monogram: 'DP',
        primaryGenre: 'French Touch · Analog Electro',
        origin: 'Paris, FR',
        affinity: 100,
        streams: '6,480 plays',
        hoursSpun: 412.5,
        signatureTrack: 'Touch',
        bpm: 113,
        baseFreq: 246.94,
        accentClass: 'from-amber-500/30 via-cyan-500/20 to-transparent',
      },
      {
        rank: 2,
        id: 'art-all-2',
        name: 'A.R. Rahman',
        monogram: 'AR',
        primaryGenre: 'Neo-Orchestral Fusion · Score',
        origin: 'Chennai, IN',
        affinity: 99,
        streams: '5,920 plays',
        hoursSpun: 398.0,
        signatureTrack: 'Nadaan Parinde',
        bpm: 102,
        baseFreq: 196,
        accentClass: 'from-emerald-500/30 via-teal-500/20 to-transparent',
      },
      {
        rank: 3,
        id: 'art-all-3',
        name: 'The Weeknd',
        monogram: 'XO',
        primaryGenre: 'Dark Synth-Pop · Alt-R&B',
        origin: 'Toronto, CA',
        affinity: 99,
        streams: '5,410 plays',
        hoursSpun: 342.4,
        signatureTrack: 'Blinding Lights',
        bpm: 171,
        baseFreq: 220,
        accentClass: 'from-rose-500/30 via-purple-500/20 to-transparent',
      },
      {
        rank: 4,
        id: 'art-all-4',
        name: 'Hans Zimmer',
        monogram: 'HZ',
        primaryGenre: 'Cinematic Minimalist Score',
        origin: 'Frankfurt, DE',
        affinity: 98,
        streams: '4,830 plays',
        hoursSpun: 364.8,
        signatureTrack: 'Mountains',
        bpm: 96,
        baseFreq: 174.61,
        accentClass: 'from-indigo-500/30 via-violet-500/20 to-transparent',
      },
      {
        rank: 5,
        id: 'art-all-5',
        name: 'Linkin Park',
        monogram: 'LP',
        primaryGenre: 'Alternative Rock · Electronic Rock',
        origin: 'Agoura Hills, US',
        affinity: 97,
        streams: '4,290 plays',
        hoursSpun: 248.1,
        signatureTrack: 'In The End',
        bpm: 105,
        baseFreq: 185,
        accentClass: 'from-zinc-500/30 via-amber-500/20 to-transparent',
      },
      {
        rank: 6,
        id: 'art-all-6',
        name: 'Tame Impala',
        monogram: 'TI',
        primaryGenre: 'Psychedelic Synth-Rock',
        origin: 'Perth, AU',
        affinity: 96,
        streams: '3,810 plays',
        hoursSpun: 234.0,
        signatureTrack: 'Borderline',
        bpm: 119,
        baseFreq: 293.66,
        accentClass: 'from-fuchsia-500/30 via-amber-500/20 to-transparent',
      },
      {
        rank: 7,
        id: 'art-all-7',
        name: 'Kendrick Lamar',
        monogram: 'KL',
        primaryGenre: 'Conscious Hip-Hop · Jazz Rap',
        origin: 'Compton, US',
        affinity: 95,
        streams: '3,490 plays',
        hoursSpun: 210.6,
        signatureTrack: 'Sing About Me',
        bpm: 86,
        baseFreq: 196,
        accentClass: 'from-amber-500/30 via-red-500/20 to-transparent',
      },
      {
        rank: 8,
        id: 'art-all-8',
        name: 'Kavinsky',
        monogram: 'KV',
        primaryGenre: 'Outrun · French Synthwave',
        origin: 'Paris, FR',
        affinity: 93,
        streams: '2,940 plays',
        hoursSpun: 184.2,
        signatureTrack: 'Pacific Coast Highway',
        bpm: 115,
        baseFreq: 220,
        accentClass: 'from-blue-500/30 via-rose-500/20 to-transparent',
      },
      {
        rank: 9,
        id: 'art-all-9',
        name: 'Nujabes',
        monogram: 'NJ',
        primaryGenre: 'Jazz Hop · Instrumental Beats',
        origin: 'Tokyo, JP',
        affinity: 92,
        streams: '2,760 plays',
        hoursSpun: 172.9,
        signatureTrack: 'Feather',
        bpm: 90,
        baseFreq: 261.63,
        accentClass: 'from-emerald-500/30 via-amber-500/20 to-transparent',
      },
      {
        rank: 10,
        id: 'art-all-10',
        name: 'M83',
        monogram: 'M8',
        primaryGenre: 'Dream Pop · Electronic Shoegaze',
        origin: 'Antibes, FR',
        affinity: 91,
        streams: '2,510 plays',
        hoursSpun: 158.4,
        signatureTrack: 'Outro',
        bpm: 102,
        baseFreq: 246.94,
        accentClass: 'from-violet-500/30 via-cyan-500/20 to-transparent',
      },
    ],
    topTracks: [
      {
        rank: 1,
        id: 'trk-all-1',
        title: 'Giorgio by Moroder',
        artist: 'Daft Punk',
        album: 'Random Access Memories',
        duration: '9:04',
        bpm: 113,
        musicalKey: 'A Minor',
        energy: 86,
        focus: 96,
        plays: 1420,
        baseFreq: 220,
      },
      {
        rank: 2,
        id: 'trk-all-2',
        title: 'Kun Faya Kun',
        artist: 'A.R. Rahman',
        album: 'Rockstar',
        duration: '7:53',
        bpm: 96,
        musicalKey: 'F Major',
        energy: 69,
        focus: 95,
        plays: 1315,
        baseFreq: 174.61,
      },
      {
        rank: 3,
        id: 'trk-all-3',
        title: 'After Hours',
        artist: 'The Weeknd',
        album: 'After Hours',
        duration: '6:01',
        bpm: 112,
        musicalKey: 'C Minor',
        energy: 84,
        focus: 93,
        plays: 1248,
        baseFreq: 261.63,
      },
      {
        rank: 4,
        id: 'trk-all-4',
        title: 'Cornfield Chase',
        artist: 'Hans Zimmer',
        album: 'Interstellar (OST)',
        duration: '2:06',
        bpm: 108,
        musicalKey: 'A Minor',
        energy: 76,
        focus: 99,
        plays: 1190,
        baseFreq: 220,
      },
      {
        rank: 5,
        id: 'trk-all-5',
        title: 'Veridis Quo',
        artist: 'Daft Punk',
        album: 'Discovery',
        duration: '5:45',
        bpm: 114,
        musicalKey: 'G Minor',
        energy: 78,
        focus: 97,
        plays: 1120,
        baseFreq: 196,
      },
      {
        rank: 6,
        id: 'trk-all-6',
        title: 'Let It Happen',
        artist: 'Tame Impala',
        album: 'Currents',
        duration: '7:47',
        bpm: 125,
        musicalKey: 'C# Minor',
        energy: 89,
        focus: 87,
        plays: 1045,
        baseFreq: 277.18,
      },
      {
        rank: 7,
        id: 'trk-all-7',
        title: 'Nightcall',
        artist: 'Kavinsky',
        album: 'OutRun',
        duration: '4:18',
        bpm: 91,
        musicalKey: 'A Minor',
        energy: 74,
        focus: 92,
        plays: 980,
        baseFreq: 220,
      },
      {
        rank: 8,
        id: 'trk-all-8',
        title: 'Numb',
        artist: 'Linkin Park',
        album: 'Meteora',
        duration: '3:07',
        bpm: 110,
        musicalKey: 'F# Minor',
        energy: 94,
        focus: 81,
        plays: 942,
        baseFreq: 185,
      },
      {
        rank: 9,
        id: 'trk-all-9',
        title: 'Feather',
        artist: 'Nujabes',
        album: 'Modal Soul',
        duration: '2:55',
        bpm: 90,
        musicalKey: 'E♭ Major',
        energy: 68,
        focus: 96,
        plays: 890,
        baseFreq: 311.13,
      },
      {
        rank: 10,
        id: 'trk-all-10',
        title: 'Midnight City',
        artist: 'M83',
        album: "Hurry Up, We're Dreaming",
        duration: '4:03',
        bpm: 105,
        musicalKey: 'B Minor',
        energy: 90,
        focus: 85,
        plays: 860,
        baseFreq: 246.94,
      },
    ],
    genres: [
      {
        id: 'gen-all-1',
        name: 'French Touch & Analog Synthwave',
        share: 27,
        delta: 'All-Time #1 Pillar',
        bpmRange: '91 – 126 BPM',
        subgenres: ['Analog Electro', 'Outrun', 'Vocoder Disco'],
        barClass: 'bg-accent',
      },
      {
        id: 'gen-all-2',
        name: 'Indian Neo-Orchestral & Sufi Fusion',
        share: 22,
        delta: 'All-Time #2 Pillar',
        bpmRange: '82 – 116 BPM',
        subgenres: ['A.R. Rahman Canon', 'Acoustic Fusion', 'Qawwali Modern'],
        barClass: 'bg-emerald-500',
      },
      {
        id: 'gen-all-3',
        name: 'Cinematic Score & Minimalist Organ',
        share: 18,
        delta: 'Deep-Work Anchor',
        bpmRange: '64 – 112 BPM',
        subgenres: ['Interstellar / Inception', 'Ambient Score', 'Post-Classical'],
        barClass: 'bg-cyan-500',
      },
      {
        id: 'gen-all-4',
        name: 'Dark Synth-Pop & Alt-R&B',
        share: 15,
        delta: 'Midnight Rotation',
        bpmRange: '96 – 124 BPM',
        subgenres: ['After Hours Era', 'Alternative R&B', 'Nocturnal Soul'],
        barClass: 'bg-rose-500',
      },
      {
        id: 'gen-all-5',
        name: 'Conscious Hip-Hop & Jazz Beats',
        share: 10,
        delta: 'Lyrical & Lo-Fi',
        bpmRange: '72 – 140 BPM',
        subgenres: ['Jazz Hop', 'West Coast', 'Desi Hip-Hop'],
        barClass: 'bg-amber-500',
      },
      {
        id: 'gen-all-6',
        name: 'Psychedelic & Electronic Rock',
        share: 8,
        delta: 'Classic Energy',
        bpmRange: '105 – 128 BPM',
        subgenres: ['Currents Era', 'Meteora Era', 'Dream Pop'],
        barClass: 'bg-fuchsia-500',
      },
    ],
  },

  late_night: {
    id: 'late_night',
    label: '02:00 AM Deep Code',
    shortLabel: 'Late-Night Code',
    badge: 'FLOW-STATE COMPILER',
    subtitle: 'Zero-distraction instrumental synth, arpeggiated scores, and hypnotic 120-BPM pulse.',
    minutesStreamed: '19,840',
    tracksCompleted: '5,110',
    uniqueArtists: 96,
    discoveryRate: '94% Instrumental Focus',
    peakWindow: '00:00 – 04:00 IST',
    archetypeCode: 'ENLU',
    archetypeName: 'The Zero-Latency Flow Compiler',
    archetypeTagline:
      'Locks into uninterrupted 4-hour architecture sprints powered by arpeggiated synths and film scores.',
    audioDna: {
      energy: 74,
      focus: 99,
      valence: 64,
      rhythmicDrive: 88,
      acousticWarmth: 42,
      nocturnalIndex: 100,
      avgBpm: 118,
    },
    topArtists: [
      {
        rank: 1,
        id: 'art-ln-1',
        name: 'Hans Zimmer',
        monogram: 'HZ',
        primaryGenre: 'Cinematic Minimalist Score',
        origin: 'Frankfurt, DE',
        affinity: 100,
        streams: '940 plays',
        hoursSpun: 78.4,
        signatureTrack: 'No Time for Caution',
        bpm: 112,
        baseFreq: 220,
        accentClass: 'from-indigo-500/30 via-violet-500/20 to-transparent',
      },
      {
        rank: 2,
        id: 'art-ln-2',
        name: 'Daft Punk',
        monogram: 'DP',
        primaryGenre: 'Tron: Legacy & Analog Synth',
        origin: 'Paris, FR',
        affinity: 99,
        streams: '880 plays',
        hoursSpun: 64.2,
        signatureTrack: 'The Grid / Derezzed',
        bpm: 120,
        baseFreq: 246.94,
        accentClass: 'from-amber-500/30 via-cyan-500/20 to-transparent',
      },
      {
        rank: 3,
        id: 'art-ln-3',
        name: 'Nujabes',
        monogram: 'NJ',
        primaryGenre: 'Jazz Hop · Instrumental Beats',
        origin: 'Tokyo, JP',
        affinity: 98,
        streams: '760 plays',
        hoursSpun: 51.0,
        signatureTrack: 'Aruarian Dance',
        bpm: 88,
        baseFreq: 261.63,
        accentClass: 'from-emerald-500/30 via-amber-500/20 to-transparent',
      },
      {
        rank: 4,
        id: 'art-ln-4',
        name: 'ODESZA',
        monogram: 'OD',
        primaryGenre: 'Indietronica · Cinematic Bass',
        origin: 'Seattle, US',
        affinity: 96,
        streams: '690 plays',
        hoursSpun: 46.8,
        signatureTrack: 'Bloom',
        bpm: 118,
        baseFreq: 293.66,
        accentClass: 'from-sky-500/30 via-emerald-500/20 to-transparent',
      },
      {
        rank: 5,
        id: 'art-ln-5',
        name: 'Kavinsky',
        monogram: 'KV',
        primaryGenre: 'Outrun · French Synthwave',
        origin: 'Paris, FR',
        affinity: 95,
        streams: '640 plays',
        hoursSpun: 42.1,
        signatureTrack: 'Nightcall (Instrumental)',
        bpm: 91,
        baseFreq: 220,
        accentClass: 'from-blue-500/30 via-rose-500/20 to-transparent',
      },
      {
        rank: 6,
        id: 'art-ln-6',
        name: 'Fred again..',
        monogram: 'FA',
        primaryGenre: 'Ambient Garage · Tiny Desk',
        origin: 'London, UK',
        affinity: 94,
        streams: '580 plays',
        hoursSpun: 38.5,
        signatureTrack: 'Kyle (i found you)',
        bpm: 126,
        baseFreq: 261.63,
        accentClass: 'from-cyan-500/30 via-blue-500/20 to-transparent',
      },
      {
        rank: 7,
        id: 'art-ln-7',
        name: 'Trent Reznor & Atticus Ross',
        monogram: 'TR',
        primaryGenre: 'Electronic Score · Ambient',
        origin: 'Los Angeles, US',
        affinity: 93,
        streams: '540 plays',
        hoursSpun: 37.9,
        signatureTrack: 'Hand Covers Bruise',
        bpm: 84,
        baseFreq: 174.61,
        accentClass: 'from-zinc-500/30 via-cyan-500/20 to-transparent',
      },
      {
        rank: 8,
        id: 'art-ln-8',
        name: 'M83',
        monogram: 'M8',
        primaryGenre: 'Electronic Shoegaze · Synth',
        origin: 'Antibes, FR',
        affinity: 91,
        streams: '490 plays',
        hoursSpun: 33.4,
        signatureTrack: 'Lower Your Eyelids to Die with the Sun',
        bpm: 78,
        baseFreq: 246.94,
        accentClass: 'from-violet-500/30 via-cyan-500/20 to-transparent',
      },
      {
        rank: 9,
        id: 'art-ln-9',
        name: 'A.R. Rahman',
        monogram: 'AR',
        primaryGenre: 'Instrumental Themes · Flute & Synth',
        origin: 'Chennai, IN',
        affinity: 90,
        streams: '450 plays',
        hoursSpun: 31.2,
        signatureTrack: 'Bombay Theme',
        bpm: 86,
        baseFreq: 196,
        accentClass: 'from-emerald-500/30 via-teal-500/20 to-transparent',
      },
      {
        rank: 10,
        id: 'art-ln-10',
        name: 'Tame Impala',
        monogram: 'TI',
        primaryGenre: 'Psychedelic Synth-Rock',
        origin: 'Perth, AU',
        affinity: 89,
        streams: '410 plays',
        hoursSpun: 28.0,
        signatureTrack: 'Nangs',
        bpm: 110,
        baseFreq: 277.18,
        accentClass: 'from-fuchsia-500/30 via-amber-500/20 to-transparent',
      },
    ],
    topTracks: [
      {
        rank: 1,
        id: 'trk-ln-1',
        title: 'Hand Covers Bruise',
        artist: 'Trent Reznor & Atticus Ross',
        album: 'The Social Network (OST)',
        duration: '4:18',
        bpm: 84,
        musicalKey: 'D Minor',
        energy: 62,
        focus: 100,
        plays: 512,
        baseFreq: 293.66,
      },
      {
        rank: 2,
        id: 'trk-ln-2',
        title: 'Veridis Quo',
        artist: 'Daft Punk',
        album: 'Discovery',
        duration: '5:45',
        bpm: 114,
        musicalKey: 'G Minor',
        energy: 78,
        focus: 99,
        plays: 486,
        baseFreq: 196,
      },
      {
        rank: 3,
        id: 'trk-ln-3',
        title: 'Cornfield Chase',
        artist: 'Hans Zimmer',
        album: 'Interstellar (OST)',
        duration: '2:06',
        bpm: 108,
        musicalKey: 'A Minor',
        energy: 76,
        focus: 100,
        plays: 454,
        baseFreq: 220,
      },
      {
        rank: 4,
        id: 'trk-ln-4',
        title: 'Aruarian Dance',
        artist: 'Nujabes',
        album: 'Samurai Champloo Music Record',
        duration: '4:10',
        bpm: 88,
        musicalKey: 'F Major',
        energy: 64,
        focus: 98,
        plays: 419,
        baseFreq: 174.61,
      },
      {
        rank: 5,
        id: 'trk-ln-5',
        title: 'End of Line',
        artist: 'Daft Punk',
        album: 'TRON: Legacy (OST)',
        duration: '2:36',
        bpm: 120,
        musicalKey: 'C Minor',
        energy: 88,
        focus: 97,
        plays: 390,
        baseFreq: 261.63,
      },
      {
        rank: 6,
        id: 'trk-ln-6',
        title: 'Bombay Theme',
        artist: 'A.R. Rahman',
        album: 'Bombay',
        duration: '5:12',
        bpm: 86,
        musicalKey: 'E Minor',
        energy: 65,
        focus: 98,
        plays: 355,
        baseFreq: 164.81,
      },
      {
        rank: 7,
        id: 'trk-ln-7',
        title: 'A Moment Apart',
        artist: 'ODESZA',
        album: 'A Moment Apart',
        duration: '3:54',
        bpm: 116,
        musicalKey: 'D Major',
        energy: 86,
        focus: 95,
        plays: 332,
        baseFreq: 293.66,
      },
      {
        rank: 8,
        id: 'trk-ln-8',
        title: 'Time',
        artist: 'Hans Zimmer',
        album: 'Inception (OST)',
        duration: '4:35',
        bpm: 92,
        musicalKey: 'E Minor',
        energy: 72,
        focus: 99,
        plays: 318,
        baseFreq: 164.81,
      },
      {
        rank: 9,
        id: 'trk-ln-9',
        title: 'Solar Sailer',
        artist: 'Daft Punk',
        album: 'TRON: Legacy (OST)',
        duration: '2:42',
        bpm: 100,
        musicalKey: 'A Minor',
        energy: 70,
        focus: 99,
        plays: 294,
        baseFreq: 220,
      },
      {
        rank: 10,
        id: 'trk-ln-10',
        title: 'Nightcall',
        artist: 'Kavinsky',
        album: 'OutRun',
        duration: '4:18',
        bpm: 91,
        musicalKey: 'A Minor',
        energy: 74,
        focus: 94,
        plays: 281,
        baseFreq: 220,
      },
    ],
    genres: [
      {
        id: 'gen-ln-1',
        name: 'Ambient & Minimalist Film Score',
        share: 34,
        delta: '99% Focus Efficiency',
        bpmRange: '68 – 112 BPM',
        subgenres: ['The Social Network OST', 'Interstellar OST', 'TRON: Legacy'],
        barClass: 'bg-cyan-500',
      },
      {
        id: 'gen-ln-2',
        name: 'Arpeggiated Synthwave & Electro',
        share: 26,
        delta: 'Compiler Rhythm',
        bpmRange: '96 – 124 BPM',
        subgenres: ['Analog Arpeggios', 'French Touch', 'Modular Pulse'],
        barClass: 'bg-accent',
      },
      {
        id: 'gen-ln-3',
        name: 'Jazz Hop & Instrumental Beats',
        share: 18,
        delta: 'Zero-Vocal Flow',
        bpmRange: '80 – 96 BPM',
        subgenres: ['Nujabes Canon', 'Tokyo Lo-Fi', 'Warm Vinyl Beats'],
        barClass: 'bg-emerald-500',
      },
      {
        id: 'gen-ln-4',
        name: 'Melodic Indietronica & Garage',
        share: 14,
        delta: 'Late-Night Sprint',
        bpmRange: '114 – 128 BPM',
        subgenres: ['ODESZA Live', 'Ambient Garage', 'Deep Progressive'],
        barClass: 'bg-amber-500',
      },
      {
        id: 'gen-ln-5',
        name: 'Neo-Classical & Acoustic Themes',
        share: 8,
        delta: '03:00 AM Cooldown',
        bpmRange: '64 – 92 BPM',
        subgenres: ['Solo Piano', 'Bansuri & Strings', 'Post-Rock'],
        barClass: 'bg-fuchsia-500',
      },
    ],
  },
};

const PERSONALITY_DIMENSIONS: PersonalityDimension[] = [
  {
    code: 'E',
    title: 'Exploration vs. Familiarity',
    leftPole: 'Familiar Comfort (F)',
    rightPole: 'Sonic Explorer (E)',
    score: 89,
    badge: '89% EXPLORER',
    summary:
      'Actively hunts for unreleased live IDs, cross-cultural instrumentals, and deep B-side cuts rather than passive chart algorithms.',
  },
  {
    code: 'N',
    title: 'Newness vs. Timelessness',
    leftPole: 'Golden-Era Canon (T)',
    rightPole: 'Vanguard Releases (N)',
    score: 78,
    badge: '78% VANGUARD',
    summary:
      'Pairs fresh 2025/2026 electronic and Desi hip-hop productions with timeless analog synth classics.',
  },
  {
    code: 'V',
    title: 'Variety vs. Loyalty',
    leftPole: 'Single-Genre Purist (L)',
    rightPole: 'Genre Polymath (V)',
    score: 86,
    badge: '86% POLYMATH',
    summary:
      'Pivots effortlessly between French Touch synths, IMAX orchestral scores, Sufi fusion, and UK stutter house within a single coding session.',
  },
  {
    code: 'U',
    title: 'Uniqueness vs. Mainstream',
    leftPole: 'Global Top-40 (C)',
    rightPole: 'Alt-Frequency (U)',
    score: 92,
    badge: '92% ALT-FREQUENCY',
    summary:
      'Curates high-focus extended mixes, 9-minute odysseys, and atmospheric soundtracks engineered for deep systems architecture.',
  },
];

const MOST_PLAYED_ALBUMS: AlbumShowcaseItem[] = [
  {
    id: 'alb-ram',
    title: 'Random Access Memories',
    artist: 'Daft Punk',
    year: 2013,
    label: 'Columbia Records',
    minutesSpun: 4820,
    completionRate: 98,
    standoutTrack: 'Giorgio by Moroder',
    sonicTag: 'ANALOG DISCO · MODULAR SYNTH',
    bpm: 113,
    baseFreq: 220,
    gradientClass: 'from-amber-500/30 via-cyan-500/20 to-surface-elevated',
  },
  {
    id: 'alb-after-hours',
    title: 'After Hours',
    artist: 'The Weeknd',
    year: 2020,
    label: 'XO / Republic',
    minutesSpun: 4390,
    completionRate: 96,
    standoutTrack: 'After Hours',
    sonicTag: 'NOCTURNAL SYNTH-POP · ALT-R&B',
    bpm: 112,
    baseFreq: 261.63,
    gradientClass: 'from-rose-500/30 via-purple-500/20 to-surface-elevated',
  },
  {
    id: 'alb-interstellar',
    title: 'Interstellar (Original Motion Picture Soundtrack)',
    artist: 'Hans Zimmer',
    year: 2014,
    label: 'WaterTower Music',
    minutesSpun: 3940,
    completionRate: 99,
    standoutTrack: 'Cornfield Chase',
    sonicTag: 'PIPE ORGAN · MINIMALIST SCORE',
    bpm: 108,
    baseFreq: 174.61,
    gradientClass: 'from-indigo-500/30 via-cyan-500/20 to-surface-elevated',
  },
  {
    id: 'alb-currents',
    title: 'Currents',
    artist: 'Tame Impala',
    year: 2015,
    label: 'Modular / Interscope',
    minutesSpun: 3580,
    completionRate: 95,
    standoutTrack: 'Let It Happen',
    sonicTag: 'PSYCHEDELIC SYNTH · PHASER BASS',
    bpm: 125,
    baseFreq: 277.18,
    gradientClass: 'from-fuchsia-500/30 via-amber-500/20 to-surface-elevated',
  },
  {
    id: 'alb-rockstar',
    title: 'Rockstar (Original Motion Picture Soundtrack)',
    artist: 'A.R. Rahman',
    year: 2011,
    label: 'T-Series / KM Musiq',
    minutesSpun: 3410,
    completionRate: 97,
    standoutTrack: 'Kun Faya Kun',
    sonicTag: 'SUFI FUSION · ORCHESTRAL ROCK',
    bpm: 96,
    baseFreq: 196,
    gradientClass: 'from-emerald-500/30 via-amber-500/20 to-surface-elevated',
  },
  {
    id: 'alb-actual-life-3',
    title: 'Actual Life 3 (January 1 - September 9 2022)',
    artist: 'Fred again..',
    year: 2022,
    label: 'Atlantic Records UK',
    minutesSpun: 2980,
    completionRate: 94,
    standoutTrack: 'Delilah (pull me out of this)',
    sonicTag: 'EMOTIONAL GARAGE · STUTTER HOUSE',
    bpm: 134,
    baseFreq: 329.63,
    gradientClass: 'from-cyan-500/30 via-blue-500/20 to-surface-elevated',
  },
];

const RECENTLY_PLAYED_SONGS: RecentPlayItem[] = [
  {
    id: 'rec-1',
    title: 'After Hours',
    artist: 'The Weeknd',
    album: 'After Hours',
    playedAgo: 'Just now · Active Deck',
    context: 'Coding · Next.js & Flutter CMS',
    mood: 'Nocturnal Focus',
    bpm: 112,
    duration: '6:01',
    baseFreq: 261.63,
  },
  {
    id: 'rec-2',
    title: 'Veridis Quo',
    artist: 'Daft Punk',
    album: 'Discovery',
    playedAgo: '11 mins ago',
    context: 'Architecture · Cloud Firestore Sync',
    mood: 'Hypnotic Loop',
    bpm: 114,
    duration: '5:45',
    baseFreq: 196,
  },
  {
    id: 'rec-3',
    title: 'Delilah (pull me out of this)',
    artist: 'Fred again..',
    album: 'Actual Life 3',
    playedAgo: '24 mins ago',
    context: 'UI Polish · Swiss Grid Layout',
    mood: 'High-Velocity Build',
    bpm: 134,
    duration: '4:11',
    baseFreq: 329.63,
  },
  {
    id: 'rec-4',
    title: 'Cornfield Chase',
    artist: 'Hans Zimmer',
    album: 'Interstellar (OST)',
    playedAgo: '42 mins ago',
    context: 'Deep Debugging · TypeScript',
    mood: 'Zero-Latency Flow',
    bpm: 108,
    duration: '2:06',
    baseFreq: 220,
  },
  {
    id: 'rec-5',
    title: 'Kun Faya Kun',
    artist: 'A.R. Rahman',
    album: 'Rockstar',
    playedAgo: '1 hr ago',
    context: 'Late-Night Reset · Tea Break',
    mood: 'Transcendent',
    bpm: 96,
    duration: '7:53',
    baseFreq: 174.61,
  },
  {
    id: 'rec-6',
    title: 'Let It Happen',
    artist: 'Tame Impala',
    album: 'Currents',
    playedAgo: '1 hr 25 mins ago',
    context: 'Motion Choreography · Shaders',
    mood: 'Psychedelic Drive',
    bpm: 125,
    duration: '7:47',
    baseFreq: 277.18,
  },
  {
    id: 'rec-7',
    title: 'Khatta Flow',
    artist: 'Seedhe Maut ft. KR$NA',
    album: 'Lunch Break',
    playedAgo: '2 hrs ago',
    context: 'APK Build & Hardware Test',
    mood: 'Adrenaline Rush',
    bpm: 142,
    duration: '2:49',
    baseFreq: 185,
  },
  {
    id: 'rec-8',
    title: 'Nightcall',
    artist: 'Kavinsky',
    album: 'OutRun',
    playedAgo: '2 hrs 35 mins ago',
    context: 'Dark-Mode Contrast Audit',
    mood: 'Cyberpunk Cruise',
    bpm: 91,
    duration: '4:18',
    baseFreq: 220,
  },
  {
    id: 'rec-9',
    title: 'Hand Covers Bruise',
    artist: 'Trent Reznor & Atticus Ross',
    album: 'The Social Network (OST)',
    playedAgo: '3 hrs ago',
    context: 'System Design · E2EE Transport',
    mood: 'Minimalist Precision',
    bpm: 84,
    duration: '4:18',
    baseFreq: 293.66,
  },
  {
    id: 'rec-10',
    title: 'Aruarian Dance',
    artist: 'Nujabes',
    album: 'Samurai Champloo Music Record',
    playedAgo: '3 hrs 45 mins ago',
    context: 'Evening Warmup · IDE Setup',
    mood: 'Warm Analog',
    bpm: 88,
    duration: '4:10',
    baseFreq: 174.61,
  },
];

const TEMPORAL_ERAS = [
  {
    year: '2023',
    phase: 'Foundational Rock & Film Score Era',
    dominantGenres: 'Alternative Rock · OST · Acoustic Fusion',
    topArtist: 'Linkin Park & Hans Zimmer',
    avgBpm: 108,
    hours: '620 hrs',
    nocturnalShare: 68,
  },
  {
    year: '2024',
    phase: 'Analog Synthwave & French Touch Shift',
    dominantGenres: 'French Touch · Psychedelic Synth · Jazz Hop',
    topArtist: 'Daft Punk & Tame Impala',
    avgBpm: 115,
    hours: '740 hrs',
    nocturnalShare: 76,
  },
  {
    year: '2025',
    phase: 'Nocturnal Alt-R&B & Neo-Orchestral Fusion',
    dominantGenres: 'Dark Synth-Pop · Sufi Fusion · Desi Hip-Hop',
    topArtist: 'The Weeknd & A.R. Rahman',
    avgBpm: 119,
    hours: '810 hrs',
    nocturnalShare: 85,
  },
  {
    year: '2026',
    phase: 'High-Velocity Garage & Deep-Code Telemetry',
    dominantGenres: 'Synthwave · Stutter House · Minimalist Score',
    topArtist: 'The Weeknd, Daft Punk & Fred again..',
    avgBpm: 124,
    hours: '890+ hrs (Projected)',
    nocturnalShare: 94,
  },
];

const CIRCADIAN_24H_ACTIVITY = [
  { hour: '00', pct: 92, zone: 'Peak Code' },
  { hour: '01', pct: 98, zone: 'Peak Code' },
  { hour: '02', pct: 95, zone: 'Peak Code' },
  { hour: '03', pct: 74, zone: 'Cooldown' },
  { hour: '04', pct: 38, zone: 'Cooldown' },
  { hour: '05', pct: 12, zone: 'Rest' },
  { hour: '06', pct: 8, zone: 'Rest' },
  { hour: '07', pct: 14, zone: 'Rest' },
  { hour: '08', pct: 24, zone: 'Morning' },
  { hour: '09', pct: 36, zone: 'Morning' },
  { hour: '10', pct: 48, zone: 'Sprint' },
  { hour: '11', pct: 54, zone: 'Sprint' },
  { hour: '12', pct: 44, zone: 'Midday' },
  { hour: '13', pct: 39, zone: 'Midday' },
  { hour: '14', pct: 58, zone: 'Afternoon' },
  { hour: '15', pct: 64, zone: 'Afternoon' },
  { hour: '16', pct: 61, zone: 'Afternoon' },
  { hour: '17', pct: 49, zone: 'Transit' },
  { hour: '18', pct: 55, zone: 'Evening' },
  { hour: '19', pct: 63, zone: 'Evening' },
  { hour: '20', pct: 71, zone: 'Night' },
  { hour: '21', pct: 82, zone: 'Night' },
  { hour: '22', pct: 94, zone: 'Peak Code' },
  { hour: '23', pct: 97, zone: 'Peak Code' },
];

export type CardThemeId = 'obsidian' | 'paper' | 'ultraviolet' | 'emerald';

interface CardThemePalette {
  id: CardThemeId;
  name: string;
  cardBgClass: string;
  cardTextClass: string;
  cardMutedClass: string;
  cardAccentClass: string;
  cardBorderClass: string;
  canvasBgStart: string;
  canvasBgEnd: string;
  canvasSurface: string;
  canvasBorder: string;
  canvasText: string;
  canvasMuted: string;
  canvasAccent: string;
  canvasAccentSoft: string;
}

const CARD_THEMES: Record<CardThemeId, CardThemePalette> = {
  obsidian: {
    id: 'obsidian',
    name: 'Obsidian Cyber',
    cardBgClass: 'bg-zinc-950 text-zinc-100',
    cardTextClass: 'text-zinc-100',
    cardMutedClass: 'text-zinc-400',
    cardAccentClass: 'text-violet-400',
    cardBorderClass: 'border-violet-500/40',
    canvasBgStart: 'rgb(14, 14, 18)',
    canvasBgEnd: 'rgb(24, 22, 34)',
    canvasSurface: 'rgba(255, 255, 255, 0.05)',
    canvasBorder: 'rgba(167, 139, 250, 0.38)',
    canvasText: 'rgb(245, 245, 247)',
    canvasMuted: 'rgb(161, 161, 170)',
    canvasAccent: 'rgb(167, 139, 250)',
    canvasAccentSoft: 'rgba(167, 139, 250, 0.18)',
  },
  paper: {
    id: 'paper',
    name: 'Swiss Editorial Paper',
    cardBgClass: 'bg-stone-100 text-stone-900',
    cardTextClass: 'text-stone-900',
    cardMutedClass: 'text-stone-500',
    cardAccentClass: 'text-violet-700',
    cardBorderClass: 'border-stone-400',
    canvasBgStart: 'rgb(244, 241, 234)',
    canvasBgEnd: 'rgb(232, 227, 217)',
    canvasSurface: 'rgba(20, 20, 22, 0.05)',
    canvasBorder: 'rgba(109, 40, 217, 0.35)',
    canvasText: 'rgb(24, 24, 27)',
    canvasMuted: 'rgb(100, 100, 108)',
    canvasAccent: 'rgb(109, 40, 217)',
    canvasAccentSoft: 'rgba(109, 40, 217, 0.14)',
  },
  ultraviolet: {
    id: 'ultraviolet',
    name: 'Ultraviolet Pulse',
    cardBgClass: 'bg-indigo-950 text-indigo-50',
    cardTextClass: 'text-indigo-50',
    cardMutedClass: 'text-indigo-300',
    cardAccentClass: 'text-fuchsia-400',
    cardBorderClass: 'border-fuchsia-500/40',
    canvasBgStart: 'rgb(19, 14, 41)',
    canvasBgEnd: 'rgb(42, 18, 69)',
    canvasSurface: 'rgba(255, 255, 255, 0.06)',
    canvasBorder: 'rgba(232, 121, 249, 0.42)',
    canvasText: 'rgb(250, 245, 255)',
    canvasMuted: 'rgb(196, 181, 253)',
    canvasAccent: 'rgb(232, 121, 249)',
    canvasAccentSoft: 'rgba(232, 121, 249, 0.2)',
  },
  emerald: {
    id: 'emerald',
    name: 'Emerald Matrix',
    cardBgClass: 'bg-emerald-950 text-emerald-50',
    cardTextClass: 'text-emerald-50',
    cardMutedClass: 'text-emerald-300/80',
    cardAccentClass: 'text-emerald-400',
    cardBorderClass: 'border-emerald-500/40',
    canvasBgStart: 'rgb(8, 24, 20)',
    canvasBgEnd: 'rgb(13, 38, 32)',
    canvasSurface: 'rgba(255, 255, 255, 0.05)',
    canvasBorder: 'rgba(52, 211, 153, 0.4)',
    canvasText: 'rgb(236, 253, 245)',
    canvasMuted: 'rgb(110, 231, 183)',
    canvasAccent: 'rgb(52, 211, 153)',
    canvasAccentSoft: 'rgba(52, 211, 153, 0.18)',
  },
};

/* -------------------------------------------------------------------------- */
/*                       SVG 6-Axis Audio DNA Radar Chart                     */
/* -------------------------------------------------------------------------- */

function AudioDnaRadar({
  dna,
}: {
  dna: PeriodSnapshot['audioDna'];
}) {
  const axes = [
    { label: 'ENERGY', value: dna.energy },
    { label: 'FOCUS', value: dna.focus },
    { label: 'NOCTURNAL', value: dna.nocturnalIndex },
    { label: 'RHYTHM', value: dna.rhythmicDrive },
    { label: 'VALENCE', value: dna.valence },
    { label: 'WARMTH', value: dna.acousticWarmth },
  ];

  const cx = 140;
  const cy = 140;
  const maxR = 92;

  const getPoint = (idx: number, pct: number) => {
    const angle = (Math.PI * 2 * idx) / axes.length - Math.PI / 2;
    const r = (pct / 100) * maxR;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const rings = [25, 50, 75, 100];
  const dataPoints = axes.map((a, i) => getPoint(i, a.value));
  const polygonPoints = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 280 280"
        className="w-full max-w-[270px] h-auto select-none"
        role="img"
        aria-label="Six-axis Audio DNA radar chart"
      >
        {/* Concentric Hexagonal Grid Rings */}
        {rings.map((ring) => {
          const pts = axes
            .map((_, idx) => {
              const p = getPoint(idx, ring);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            })
            .join(' ');
          return (
            <polygon
              key={ring}
              points={pts}
              fill="none"
              stroke="currentColor"
              className="text-hairline"
              strokeWidth={ring === 100 ? '1.2' : '0.75'}
              strokeDasharray={ring === 50 ? '3 3' : undefined}
            />
          );
        })}

        {/* Axis Spokes */}
        {axes.map((_, idx) => {
          const outer = getPoint(idx, 100);
          return (
            <line
              key={idx}
              x1={cx}
              y1={cy}
              x2={outer.x}
              y2={outer.y}
              stroke="currentColor"
              className="text-hairline"
              strokeWidth="0.75"
            />
          );
        })}

        {/* Active Audio DNA Polygon */}
        <polygon
          points={polygonPoints}
          fill="rgba(139, 92, 246, 0.24)"
          stroke="var(--studio-color-accent)"
          strokeWidth="2.2"
        />

        {/* Vertex Nodes & Labels */}
        {axes.map((axis, idx) => {
          const pt = dataPoints[idx]!;
          const labelPt = getPoint(idx, 124);
          return (
            <g key={axis.label}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r="4"
                fill="var(--studio-color-accent)"
              />
              <text
                x={labelPt.x}
                y={labelPt.y}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="currentColor"
                className="text-ink-muted font-mono text-[8.5px] font-bold tracking-wider"
              >
                {axis.label} {axis.value}%
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                        Main Music Universe Component                       */
/* -------------------------------------------------------------------------- */

function toSpotifyEmbedUrl(spotifyUrl?: string | undefined): string | null {
  if (!spotifyUrl) return null;
  const match = spotifyUrl.match(
    /^https:\/\/open\.spotify\.com\/(track|album|artist|playlist)\/([a-zA-Z0-9]+)/,
  );
  if (!match) return null;
  const [, type, id] = match;
  return `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=0`;
}

export function MusicUniverseView({
  shell,
  spotifyData,
}: {
  shell: ResolvedSiteShell;
  spotifyData?: SpotifyMusicData | null;
}) {
  const [liveSpotifyData, setLiveSpotifyData] = useState<SpotifyMusicData | null>(
    spotifyData ?? null,
  );
  const [isRefreshingStats, setIsRefreshingStats] = useState(false);

  useEffect(() => {
    if (spotifyData) {
      setLiveSpotifyData(spotifyData);
    }
  }, [spotifyData]);

  const handleRefreshSpotifyStats = useCallback(async () => {
    setIsRefreshingStats(true);
    try {
      const res = await fetch('/api/spotify/stats', { cache: 'no-store' });
      if (!res.ok) return;
      const payload = (await res.json()) as {
        connected?: boolean;
        data?: SpotifyMusicData | null;
      };
      if (payload.connected && payload.data) {
        setLiveSpotifyData(payload.data);
      }
    } catch {
      // keep existing data on transient network errors
    } finally {
      setIsRefreshingStats(false);
    }
  }, []);

  const defaultCreatorName =
    liveSpotifyData?.profileName?.trim() || shell.profile.displayName.trim() || 'ARPAN SINGH';
  const isSpotifyConnected = Boolean(liveSpotifyData?.connected);

  // Merge live Spotify datasets over curated defaults when connected
  const resolvedPeriods = useMemo<Record<TimePeriodId, PeriodSnapshot>>(() => {
    if (!liveSpotifyData?.connected) {
      return PERIOD_SNAPSHOTS;
    }
    const keys: TimePeriodId[] = ['4_weeks', '6_months', 'all_time', 'late_night'];
    const merged = { ...PERIOD_SNAPSHOTS };
    for (const key of keys) {
      const base = PERIOD_SNAPSHOTS[key];
      const override = liveSpotifyData.periods[key];
      if (!override) continue;
      merged[key] = {
        ...base,
        uniqueArtists: override.uniqueArtists || base.uniqueArtists,
        topArtists: override.topArtists.length > 0 ? override.topArtists : base.topArtists,
        topTracks: override.topTracks.length > 0 ? override.topTracks : base.topTracks,
        genres: override.genres.length > 0 ? override.genres : base.genres,
        minutesStreamed: override.minutesStreamed ?? base.minutesStreamed,
        tracksCompleted: override.tracksCompleted ?? base.tracksCompleted,
        discoveryRate: override.discoveryRate ?? base.discoveryRate,
        peakWindow: override.peakWindow ?? base.peakWindow,
        subtitle: override.subtitle ?? base.subtitle,
        archetypeTagline: override.archetypeTagline ?? base.archetypeTagline,
      };
    }
    return merged;
  }, [liveSpotifyData]);

  const resolvedAlbums = useMemo<AlbumShowcaseItem[]>(
    () =>
      liveSpotifyData?.connected && liveSpotifyData.mostPlayedAlbums.length > 0
        ? liveSpotifyData.mostPlayedAlbums
        : MOST_PLAYED_ALBUMS,
    [liveSpotifyData],
  );

  const resolvedRecentPlays = useMemo<RecentPlayItem[]>(
    () =>
      liveSpotifyData?.connected && liveSpotifyData.recentlyPlayed.length > 0
        ? liveSpotifyData.recentlyPlayed
        : RECENTLY_PLAYED_SONGS,
    [liveSpotifyData],
  );

  const resolvedCircadian = useMemo(
    () =>
      liveSpotifyData?.connected &&
      liveSpotifyData.circadian24h &&
      liveSpotifyData.circadian24h.length === 24
        ? liveSpotifyData.circadian24h
        : CIRCADIAN_24H_ACTIVITY,
    [liveSpotifyData],
  );

  const resolvedTemporalEras = useMemo(() => {
    if (!liveSpotifyData?.connected) return TEMPORAL_ERAS;
    const formatTopArtists = (period: PeriodSnapshot) =>
      period.topArtists
        .slice(0, 3)
        .map((a) => a.name)
        .join(', ');
    const formatTopGenres = (period: PeriodSnapshot) =>
      period.genres
        .slice(0, 3)
        .map((g) => g.name)
        .join(' · ');

    const nightSlots = resolvedCircadian.filter(
      (s) => Number.parseInt(s.hour, 10) >= 22 || Number.parseInt(s.hour, 10) <= 4,
    );
    const totalPct = resolvedCircadian.reduce((acc, s) => acc + s.pct, 0) || 1;
    const nightPct = Math.round(
      (nightSlots.reduce((acc, s) => acc + s.pct, 0) / totalPct) * 100,
    );

    return [
      {
        year: 'ALL-TIME',
        phase: 'Long-Term Core Identity',
        dominantGenres: formatTopGenres(resolvedPeriods.all_time),
        topArtist: formatTopArtists(resolvedPeriods.all_time),
        avgBpm: resolvedPeriods.all_time.audioDna.avgBpm,
        hours: `${resolvedPeriods.all_time.minutesStreamed} mins`,
        nocturnalShare: Math.max(25, Math.min(95, nightPct)),
      },
      {
        year: '6 MONTHS',
        phase: 'Half-Year Sonic Rotation',
        dominantGenres: formatTopGenres(resolvedPeriods['6_months']),
        topArtist: formatTopArtists(resolvedPeriods['6_months']),
        avgBpm: resolvedPeriods['6_months'].audioDna.avgBpm,
        hours: `${resolvedPeriods['6_months'].minutesStreamed} mins`,
        nocturnalShare: Math.max(25, Math.min(95, nightPct)),
      },
      {
        year: '4 WEEKS',
        phase: 'Current Heavy Rotation',
        dominantGenres: formatTopGenres(resolvedPeriods['4_weeks']),
        topArtist: formatTopArtists(resolvedPeriods['4_weeks']),
        avgBpm: resolvedPeriods['4_weeks'].audioDna.avgBpm,
        hours: `${resolvedPeriods['4_weeks'].minutesStreamed} mins`,
        nocturnalShare: Math.max(25, Math.min(95, nightPct)),
      },
      {
        year: 'LATE NIGHT',
        phase: 'After-Hours Studio Queue',
        dominantGenres: formatTopGenres(resolvedPeriods.late_night),
        topArtist: formatTopArtists(resolvedPeriods.late_night),
        avgBpm: resolvedPeriods.late_night.audioDna.avgBpm,
        hours: `${resolvedPeriods.late_night.minutesStreamed} mins`,
        nocturnalShare: Math.max(50, Math.min(98, nightPct + 12)),
      },
    ];
  }, [liveSpotifyData?.connected, resolvedPeriods, resolvedCircadian]);

  // 1. Active Time Period State
  const [activePeriod, setActivePeriod] = useState<TimePeriodId>('4_weeks');
  const snapshot = resolvedPeriods[activePeriod];

  // 2. Interactive Audio Preview Deck State (Official Spotify Embed + Web Audio Synth fallback)
  const [activeTrack, setActiveTrack] = useState<{
    id: string;
    title: string;
    artist: string;
    album: string;
    bpm: number;
    musicalKey: string;
    baseFreq: number;
    imageUrl?: string | undefined;
    spotifyUrl?: string | undefined;
  }>(() => {
    if (liveSpotifyData?.nowPlaying) {
      return {
        id: 'spotify-now-playing',
        title: liveSpotifyData.nowPlaying.title,
        artist: liveSpotifyData.nowPlaying.artist,
        album: liveSpotifyData.nowPlaying.album,
        bpm: 118,
        musicalKey: 'A Minor',
        baseFreq: 220,
        imageUrl: liveSpotifyData.nowPlaying.imageUrl,
        spotifyUrl: liveSpotifyData.nowPlaying.spotifyUrl,
      };
    }
    const first = resolvedPeriods['4_weeks'].topTracks[0]!;
    return {
      id: first.id,
      title: first.title,
      artist: first.artist,
      album: first.album,
      bpm: first.bpm,
      musicalKey: first.musicalKey,
      baseFreq: first.baseFreq,
      imageUrl: first.imageUrl,
      spotifyUrl: first.spotifyUrl,
    };
  });
  const {
    spotifySdk,
    unifiedPlayer,
    playTrack: playGlobalTrack,
    engine,
    setEngine,
  } = useGlobalMusicPlayer();
  const deckImageUrl = unifiedPlayer.currentTrack?.imageUrl ?? activeTrack.imageUrl;
  const deckPalette = useAlbumPalette(deckImageUrl);
  const isStreamPlaying = unifiedPlayer.isPlaying;
  const currentStreamTrack = unifiedPlayer.currentTrack ?? activeTrack;
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [deckProgress, setDeckProgress] = useState(34);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const synthTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // 3. Sonic Mood Recalibrator State
  const [customMoodPreset, setCustomMoodPreset] = useState<
    'default' | 'deep_focus' | 'hyperdrive' | 'midnight_cruise'
  >('default');

  const effectiveDna = useMemo(() => {
    const base = snapshot.audioDna;
    if (customMoodPreset === 'deep_focus') {
      return { ...base, energy: 72, focus: 99, rhythmicDrive: 85, nocturnalIndex: 98, avgBpm: 114 };
    }
    if (customMoodPreset === 'hyperdrive') {
      return { ...base, energy: 97, focus: 89, rhythmicDrive: 96, valence: 84, avgBpm: 136 };
    }
    if (customMoodPreset === 'midnight_cruise') {
      return { ...base, energy: 78, focus: 92, acousticWarmth: 64, nocturnalIndex: 96, avgBpm: 98 };
    }
    return base;
  }, [snapshot.audioDna, customMoodPreset]);

  // 4. Shareable Music Personality Card Studio State
  const [cardHolderName, setCardHolderName] = useState(defaultCreatorName.toUpperCase());
  const [cardThemeId, setCardThemeId] = useState<CardThemeId>('obsidian');
  const [cardTagline, setCardTagline] = useState(
    'FULL-STACK & CREATIVE TECH · 22:00–03:00 IST DEEP FLOW',
  );
  const [pinnedAnthem, setPinnedAnthem] = useState<string>(() => {
    const top = resolvedPeriods['4_weeks'].topTracks[0];
    return top ? `${top.title} — ${top.artist}` : 'After Hours — The Weeknd';
  });
  const [showDnaOnCard, setShowDnaOnCard] = useState(true);
  const [cardCopied, setCardCopied] = useState(false);
  const [isExportingPng, setIsExportingPng] = useState(false);

  const cardTheme = CARD_THEMES[cardThemeId];

  // Stop Web Audio Synth helper
  const stopSynthLoop = useCallback(() => {
    if (synthTimerRef.current) {
      clearInterval(synthTimerRef.current);
      synthTimerRef.current = null;
    }
  }, []);

  // Trigger a single ambient synth chord pulse via Web Audio API
  const triggerAmbientChord = useCallback(
    (baseFreq: number, bpm: number) => {
      if (isMuted || typeof window === 'undefined') return;
      try {
        const AudioContextClass =
          window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioContextClass) return;

        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioContextClass();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }

        const now = ctx.currentTime;
        const beatDuration = Math.max(0.35, 60 / Math.max(70, bpm));
        // Minor 9th ambient chord ratios
        const ratios = [1, 1.2, 1.498, 1.782];

        ratios.forEach((ratio, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const filter = ctx.createBiquadFilter();

          osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(baseFreq * ratio, now);

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(1100, now);

          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.exponentialRampToValueAtTime(0.032 / (idx + 1), now + 0.06);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + beatDuration * 1.45);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);

          osc.start(now);
          osc.stop(now + beatDuration * 1.5);
        });
      } catch {
        // Ignore audio context autoplay restrictions
      }
    },
    [isMuted],
  );

  // Manage live synth loop when `isPlaying` is active
  useEffect(() => {
    stopSynthLoop();
    if (!isPlaying) return;

    const stepMs = Math.max(420, Math.round((60 / Math.max(75, activeTrack.bpm)) * 1000));
    let stepIndex = 0;
    const progressionMultipliers = [1, 0.89, 1.122, 0.944];

    triggerAmbientChord(activeTrack.baseFreq, activeTrack.bpm);

    synthTimerRef.current = setInterval(() => {
      stepIndex = (stepIndex + 1) % progressionMultipliers.length;
      const mult = progressionMultipliers[stepIndex] ?? 1;
      triggerAmbientChord(activeTrack.baseFreq * mult, activeTrack.bpm);
      setDeckProgress((prev) => (prev >= 99 ? 8 : prev + 2));
    }, stepMs);

    return () => {
      stopSynthLoop();
    };
  }, [isPlaying, activeTrack, stopSynthLoop, triggerAmbientChord]);

  const handlePlayItem = (item: {
    id: string;
    title: string;
    artist: string;
    album: string;
    bpm: number;
    musicalKey?: string;
    baseFreq: number;
    imageUrl?: string | undefined;
    spotifyUrl?: string | undefined;
  }) => {
    const isSameCurrentTrack =
      unifiedPlayer.currentTrack &&
      (unifiedPlayer.currentTrack.id === item.id ||
        (unifiedPlayer.currentTrack.title === item.title &&
          unifiedPlayer.currentTrack.artist === item.artist));

    if (isSameCurrentTrack) {
      void unifiedPlayer.togglePlay();
      return;
    }

    setIsPlaying(false);
    setActiveTrack({
      id: item.id,
      title: item.title,
      artist: item.artist,
      album: item.album,
      bpm: item.bpm,
      musicalKey: item.musicalKey ?? 'A Minor',
      baseFreq: item.baseFreq,
      imageUrl: item.imageUrl,
      spotifyUrl: item.spotifyUrl,
    });

    const queue = snapshot.topTracks.map((t) => ({
      id: t.id,
      title: t.title,
      artist: t.artist,
      album: t.album,
      imageUrl: t.imageUrl,
      spotifyUrl: t.spotifyUrl,
    }));

    void playGlobalTrack(
      {
        id: item.id,
        title: item.title,
        artist: item.artist,
        album: item.album,
        imageUrl: item.imageUrl,
        spotifyUrl: item.spotifyUrl,
      },
      queue,
      true,
    );
  };

  // High-Resolution HTML5 Canvas Export for Shareable Music Personality Card
  const renderCardToCanvas = useCallback((): HTMLCanvasElement | null => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    const width = 1080;
    const height = 1350;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // 1. Background Gradient
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, cardTheme.canvasBgStart);
    bgGrad.addColorStop(1, cardTheme.canvasBgEnd);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Outer Swiss Editorial Frame
    ctx.strokeStyle = cardTheme.canvasBorder;
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 36, width - 72, height - 72);

    // 3. Top Header Metadata
    ctx.fillStyle = cardTheme.canvasAccent;
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`SONIC IDENTITY PASSPORT // ${snapshot.label.toUpperCase()}`, 76, 96);

    ctx.fillStyle = cardTheme.canvasMuted;
    ctx.font = '18px monospace';
    ctx.fillText('ARPAN.PAGE / MUSIC-UNIVERSE · ED. 2026', 76, 128);

    // 4. Listener Name & Archetype Badge
    ctx.fillStyle = cardTheme.canvasText;
    ctx.font = '900 58px sans-serif';
    ctx.fillText((cardHolderName.trim() || defaultCreatorName).slice(0, 22), 76, 208);

    ctx.fillStyle = cardTheme.canvasMuted;
    ctx.font = '600 21px monospace';
    ctx.fillText(cardTagline.slice(0, 54), 76, 248);

    // 5. Archetype Highlight Box
    ctx.fillStyle = cardTheme.canvasAccentSoft;
    ctx.fillRect(76, 284, width - 152, 165);
    ctx.strokeStyle = cardTheme.canvasBorder;
    ctx.lineWidth = 2;
    ctx.strokeRect(76, 284, width - 152, 165);

    ctx.fillStyle = cardTheme.canvasAccent;
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`LISTENING PERSONALITY // ARCHETYPE [${snapshot.archetypeCode}]`, 104, 326);

    ctx.fillStyle = cardTheme.canvasText;
    ctx.font = 'bold 38px sans-serif';
    ctx.fillText(snapshot.archetypeName, 104, 376);

    ctx.fillStyle = cardTheme.canvasMuted;
    ctx.font = '20px sans-serif';
    ctx.fillText(snapshot.archetypeTagline.slice(0, 74), 104, 418);

    // 6. Top 5 Artists & Top 5 Tracks Columns
    const colTop = 498;
    ctx.fillStyle = cardTheme.canvasAccent;
    ctx.font = 'bold 21px monospace';
    ctx.fillText('01 / TOP ARTISTS', 76, colTop);
    ctx.fillText('02 / TOP TRACKS', 556, colTop);

    snapshot.topArtists.slice(0, 5).forEach((artist, idx) => {
      const y = colTop + 48 + idx * 54;
      ctx.fillStyle = cardTheme.canvasAccent;
      ctx.font = 'bold 22px monospace';
      ctx.fillText(`0${idx + 1}`, 76, y);

      ctx.fillStyle = cardTheme.canvasText;
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText(artist.name.slice(0, 20), 120, y);

      ctx.fillStyle = cardTheme.canvasMuted;
      ctx.font = '16px monospace';
      ctx.fillText(artist.primaryGenre.slice(0, 26), 120, y + 20);
    });

    snapshot.topTracks.slice(0, 5).forEach((track, idx) => {
      const y = colTop + 48 + idx * 54;
      ctx.fillStyle = cardTheme.canvasAccent;
      ctx.font = 'bold 22px monospace';
      ctx.fillText(`0${idx + 1}`, 556, y);

      ctx.fillStyle = cardTheme.canvasText;
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText(track.title.slice(0, 20), 600, y);

      ctx.fillStyle = cardTheme.canvasMuted;
      ctx.font = '16px monospace';
      ctx.fillText(`${track.artist} · ${track.bpm} BPM`.slice(0, 28), 600, y + 20);
    });

    // 7. Favourite Genres & Audio DNA Bars
    const genreY = 855;
    ctx.fillStyle = cardTheme.canvasAccent;
    ctx.font = 'bold 21px monospace';
    ctx.fillText('03 / SONIC SPECTRUM & FAVOURITE GENRES', 76, genreY);

    snapshot.genres.slice(0, 4).forEach((g, idx) => {
      const y = genreY + 42 + idx * 46;
      ctx.fillStyle = cardTheme.canvasText;
      ctx.font = '600 21px sans-serif';
      ctx.fillText(`${g.name} (${g.share}%)`, 76, y);

      const barX = 520;
      const barMaxW = 480;
      ctx.fillStyle = cardTheme.canvasSurface;
      ctx.fillRect(barX, y - 18, barMaxW, 20);

      ctx.fillStyle = cardTheme.canvasAccent;
      ctx.fillRect(barX, y - 18, Math.round((g.share / 35) * barMaxW), 20);
    });

    // 8. Pinned Anthem & Telemetry Footer Box
    ctx.fillStyle = cardTheme.canvasSurface;
    ctx.fillRect(76, 1085, width - 152, 118);
    ctx.strokeStyle = cardTheme.canvasBorder;
    ctx.strokeRect(76, 1085, width - 152, 118);

    ctx.fillStyle = cardTheme.canvasAccent;
    ctx.font = 'bold 18px monospace';
    ctx.fillText('SIGNATURE ANTHEM', 104, 1122);
    ctx.fillText('MINUTES SPUN', 560, 1122);
    ctx.fillText('PEAK FLOW', 790, 1122);

    ctx.fillStyle = cardTheme.canvasText;
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(pinnedAnthem.slice(0, 26), 104, 1164);
    ctx.fillText(`${snapshot.minutesStreamed}m`, 560, 1164);
    ctx.fillText(snapshot.peakWindow.replace(' IST', ''), 790, 1164);

    // 9. Bottom Barcode & Verification Stamp
    ctx.fillStyle = cardTheme.canvasMuted;
    ctx.font = '18px monospace';
    ctx.fillText(
      `VERIFIED SONIC TELEMETRY · ${effectiveDna.avgBpm} AVG BPM · ${effectiveDna.focus}% FOCUS`,
      76,
      1268,
    );

    // Simulated barcode stripes
    for (let i = 0; i < 36; i += 1) {
      const bx = 780 + i * 6;
      const bw = i % 3 === 0 ? 4 : 2;
      ctx.fillStyle = cardTheme.canvasAccent;
      ctx.fillRect(bx, 1244, bw, 32);
    }

    return canvas;
  }, [
    cardTheme,
    snapshot,
    cardHolderName,
    defaultCreatorName,
    cardTagline,
    pinnedAnthem,
    effectiveDna.avgBpm,
    effectiveDna.focus,
  ]);

  const handleDownloadCardPng = () => {
    setIsExportingPng(true);
    try {
      const canvas = renderCardToCanvas();
      if (!canvas) return;
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `music-personality-${activePeriod}-${(cardHolderName || 'studio')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')}.png`;
      link.href = dataUrl;
      link.click();
    } finally {
      setTimeout(() => setIsExportingPng(false), 450);
    }
  };

  const handleCopyCardSummary = () => {
    const summaryText = [
      `🎧 MY MUSIC UNIVERSE — ${cardHolderName || defaultCreatorName}`,
      `Archetype: [${snapshot.archetypeCode}] ${snapshot.archetypeName}`,
      `Period: ${snapshot.label} (${snapshot.minutesStreamed} mins streamed · Peak: ${snapshot.peakWindow})`,
      `Top 5 Artists: ${snapshot.topArtists
        .slice(0, 5)
        .map((a) => `#${a.rank} ${a.name}`)
        .join(' · ')}`,
      `Top 5 Tracks: ${snapshot.topTracks
        .slice(0, 5)
        .map((t) => `#${t.rank} ${t.title} (${t.artist})`)
        .join(' · ')}`,
      `Top Genres: ${snapshot.genres
        .slice(0, 3)
        .map((g) => `${g.name} (${g.share}%)`)
        .join(', ')}`,
      `Signature Anthem: ${pinnedAnthem}`,
      `Explore live: https://arpan.page/music`,
    ].join('\n');

    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(summaryText);
      setCardCopied(true);
      setTimeout(() => setCardCopied(false), 2600);
    }
  };

  const handleNativeShareCard = async () => {
    if (typeof navigator === 'undefined') return;
    const shareData = {
      title: `${cardHolderName} — My Music Universe (${snapshot.archetypeName})`,
      text: `Archetype [${snapshot.archetypeCode}] ${snapshot.archetypeName} · Top Artists: ${snapshot.topArtists
        .slice(0, 3)
        .map((a) => a.name)
        .join(', ')} · Signature Anthem: ${pinnedAnthem}`,
      url: typeof window !== 'undefined' ? window.location.href : 'https://arpan.page/music',
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        handleCopyCardSummary();
      }
    } catch {
      // user cancelled share dialog
    }
  };

  return (
    <div className="relative overflow-hidden">
      {/* ================================================================== */}
      {/* 00 / HERO & LIVE STUDIO SYNTHESIZER DECK                           */}
      {/* ================================================================== */}
      <section className="relative pt-10 sm:pt-14 md:pt-20 pb-12 border-b border-hairline/70">
        <Container className="space-y-10">
          {/* Top Telemetry Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/10 px-3.5 py-1.5 studio-type-mono text-[10px] uppercase text-accent">
              <span className="h-2 w-2 rounded-full bg-accent animate-ping" />
              <span className="font-bold">[ SONIC TELEMETRY // MY MUSIC UNIVERSE ]</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 studio-type-mono text-[10px] uppercase text-ink-muted">
              <span className="rounded-full border border-hairline bg-surface px-3 py-1">
                {snapshot.minutesStreamed} MINS ({snapshot.shortLabel})
              </span>
              <span className="rounded-full border border-hairline bg-surface px-3 py-1">
                PEAK FLOW: {snapshot.peakWindow}
              </span>
              <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 text-emerald-400 px-3 py-1 font-semibold">
                {isSpotifyConnected
                  ? liveSpotifyData?.nowPlaying?.isPlaying
                    ? `● SPOTIFY NOW PLAYING`
                    : '● SPOTIFY LIVE SYNC'
                  : '● WEB-AUDIO SYNTH READY'}
              </span>
              {isSpotifyConnected ? (
                <button
                  type="button"
                  onClick={() => void handleRefreshSpotifyStats()}
                  disabled={isRefreshingStats}
                  title="Refresh live Spotify stats"
                  className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface px-3 py-1 text-ink hover:border-accent hover:text-accent disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <RefreshCw className={cn('h-3 w-3', isRefreshingStats && 'animate-spin')} />
                  <span>{isRefreshingStats ? 'Syncing...' : 'Refresh Stats'}</span>
                </button>
              ) : null}
            </div>
          </div>

          <EditorialGrid className="items-end gap-y-8">
            <GridCell mobile={4} tablet={8} desktop={7} className="space-y-5">
              <Eyebrow withRule>00 / Sonic Identity &amp; Listening Analytics</Eyebrow>
              <h1
                data-cms-field="settings.music.headline"
                data-cms-type="text"
                data-cms-title="Music Universe Headline"
                data-cms-section="Music Universe"
                className="font-display text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight text-ink leading-[0.95] uppercase"
              >
                MY MUSIC{' '}
                <span className="font-serif italic font-normal text-accent lowercase">
                  universe.
                </span>
              </h1>
              <p
                data-cms-field="settings.music.statement"
                data-cms-type="textarea"
                data-cms-title="Music Universe Statement"
                data-cms-section="Music Universe"
                className="studio-type-body text-ink-muted max-w-2xl text-pretty"
              >
                Code and rhythm share the same mathematical architecture. Explore my real-time
                listening telemetry across time horizons — from late-night synthwave and film
                scores that power deep systems engineering to my top 10 artists, top 10 tracks,
                vinyl album rotation, and shareable sonic personality card.
              </p>

              {/* Time-Horizon Period Switcher ("Your music taste over different periods") */}
              <div className="pt-2 space-y-2">
                <div className="flex items-center gap-2 studio-type-mono text-[10px] uppercase text-ink-muted">
                  <Clock className="h-3.5 w-3.5 text-accent" />
                  <span>Select Listening Horizon (Updates Entire Dashboard Live):</span>
                </div>
                <div
                  role="tablist"
                  aria-label="Listening time period selector"
                  className="flex flex-nowrap overflow-x-auto no-scrollbar max-w-full sm:inline-flex sm:flex-wrap items-center gap-1.5 rounded-2xl border border-hairline bg-surface p-1.5 [&>*]:shrink-0"
                >
                  {(Object.values(resolvedPeriods) as PeriodSnapshot[]).map((p) => {
                    const selected = p.id === activePeriod;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => {
                          setActivePeriod(p.id);
                          const top = p.topTracks[0];
                          if (top) {
                            setPinnedAnthem(`${top.title} — ${top.artist}`);
                          }
                        }}
                        className={cn(
                          'inline-flex items-center gap-2 rounded-xl px-3.5 py-2 studio-type-mono text-[11px] uppercase transition-all cursor-pointer',
                          selected
                            ? 'bg-ink text-canvas font-bold shadow-xs'
                            : 'text-ink-muted hover:text-ink hover:bg-surface-elevated',
                        )}
                      >
                        <span>{p.label}</span>
                        <span
                          className={cn(
                            'text-[9px] px-1.5 py-0.5 rounded-full',
                            selected
                              ? 'bg-accent text-white'
                              : 'bg-surface-elevated text-ink-muted',
                          )}
                        >
                          {p.minutesStreamed}m
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </GridCell>

            {/* Minimal Adaptive-Color Hero Music Player Deck */}
            <GridCell mobile={4} tablet={8} desktop={5}>
              <div
                className="relative overflow-hidden rounded-3xl bg-surface/82 p-5 sm:p-6 backdrop-blur-2xl transition-all duration-700"
                style={{
                  border: `1px solid ${deckPalette.border}`,
                  boxShadow: `0 24px 60px -20px rgba(0, 0, 0, 0.5), 0 0 48px -18px ${deckPalette.glow}`,
                }}
              >
                {/* Living Blurred Album-Art Backdrop */}
                {deckImageUrl ? (
                  <img
                    src={deckImageUrl}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-10 h-[145%] w-[145%] object-cover opacity-22 blur-3xl saturate-150 transition-opacity duration-700 anim-aurora-drift"
                  />
                ) : null}
                {/* Soft Dual-Tone Radial Color Wash Extracted from Album Art */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 transition-all duration-700"
                  style={{
                    backgroundImage: `radial-gradient(circle at 12% 10%, ${deckPalette.tintSoft}, transparent 58%), radial-gradient(circle at 92% 95%, ${deckPalette.tintSecondary}, transparent 58%)`,
                  }}
                />

                <div className="relative z-1 flex items-center justify-between gap-2 pb-4 border-b border-hairline/50">
                  <div className="flex items-center gap-2 min-w-0">
                    <Radio
                      className={cn(
                        'h-3.5 w-3.5 shrink-0',
                        unifiedPlayer.isPlaying && 'animate-pulse',
                      )}
                      style={{ color: deckPalette.primary }}
                    />
                    <span className="studio-type-mono text-[10px] uppercase tracking-wider font-semibold text-ink/90 truncate">
                      {engine === 'spotify'
                        ? unifiedPlayer.isPlaying
                          ? 'Spotify · Streaming'
                          : 'Spotify · Connected'
                        : unifiedPlayer.isPlaying
                          ? 'YouTube Audio · Streaming'
                          : 'YouTube Audio · Ready'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {spotifySdk.status === 'ready' ? (
                      <div
                        className="inline-flex items-center rounded-full border border-hairline/70 bg-canvas/50 p-0.5 studio-type-mono text-[9px] uppercase"
                        role="group"
                        aria-label="Audio playback engine"
                      >
                        <button
                          type="button"
                          onClick={() => setEngine('spotify')}
                          className={cn(
                            'rounded-full px-2.5 py-0.5 transition-colors cursor-pointer',
                            engine === 'spotify' ? 'bg-ink text-canvas font-bold' : 'text-ink-muted hover:text-ink',
                          )}
                        >
                          Spotify
                        </button>
                        <button
                          type="button"
                          onClick={() => setEngine('youtube')}
                          className={cn(
                            'rounded-full px-2.5 py-0.5 transition-colors cursor-pointer',
                            engine === 'youtube' ? 'bg-ink text-canvas font-bold' : 'text-ink-muted hover:text-ink',
                          )}
                        >
                          YouTube
                        </button>
                      </div>
                    ) : (
                      <a
                        href={getSpotifyPlayerLoginHref()}
                        title={
                          spotifySdk.status === 'premium_required'
                            ? 'Spotify Premium required — playing via YouTube full audio'
                            : 'Sign in with Spotify Premium for native Spotify playback'
                        }
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 studio-type-mono text-[9px] uppercase font-semibold transition-opacity hover:opacity-85"
                        style={{
                          backgroundColor: deckPalette.tintSoft,
                          border: `1px solid ${deckPalette.border}`,
                          color: deckPalette.primary,
                        }}
                      >
                        <span>
                          {spotifySdk.status === 'connecting' || spotifySdk.status === 'checking'
                            ? 'Spotify...'
                            : 'Spotify Login'}
                        </span>
                      </a>
                    )}
                    {unifiedPlayer.currentTrack?.spotifyUrl || activeTrack.spotifyUrl ? (
                      <a
                        href={unifiedPlayer.currentTrack?.spotifyUrl || activeTrack.spotifyUrl}
                        target="_blank"
                        rel="noreferrer"
                        title="Open track on Spotify"
                        aria-label="Open track on Spotify"
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-hairline/70 bg-canvas/50 text-ink-muted hover:text-ink transition-colors"
                      >
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : null}
                    <a
                      href="/profile"
                      title="Open your Spotify / YouTube Profile"
                      aria-label="Open your Spotify or YouTube profile"
                      className="inline-flex items-center rounded-full border border-hairline/70 bg-canvas/50 px-2.5 py-1 studio-type-mono text-[9px] uppercase text-ink-muted hover:text-ink transition-colors"
                    >
                      Profile
                    </a>
                  </div>
                </div>

                <SpotifyFullPlayerDeck
                  controller={unifiedPlayer}
                  fallbackTrack={activeTrack}
                  palette={deckPalette}
                  onStartFallbackTrack={() => {
                    const queue = snapshot.topTracks.map((t) => ({
                      id: t.id,
                      title: t.title,
                      artist: t.artist,
                      album: t.album,
                      imageUrl: t.imageUrl,
                      spotifyUrl: t.spotifyUrl,
                    }));
                    void playGlobalTrack(
                      {
                        id: activeTrack.id,
                        title: activeTrack.title,
                        artist: activeTrack.artist,
                        album: activeTrack.album,
                        imageUrl: activeTrack.imageUrl,
                        spotifyUrl: activeTrack.spotifyUrl,
                      },
                      queue,
                      false,
                    );
                  }}
                />

                {spotifySdk.errorMessage &&
                (spotifySdk.status === 'error' || spotifySdk.status === 'premium_required') ? (
                  <p className="relative z-1 mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-300 leading-relaxed">
                    {spotifySdk.errorMessage}
                  </p>
                ) : null}
              </div>
            </GridCell>
          </EditorialGrid>

          {/* Hybrid Track Search Bar (Spotify Search when logged in · YouTube Search for guests) */}
          <MusicSearchBar
            palette={deckPalette}
            onSelectTrack={(picked) => {
              setActiveTrack((prev) => ({
                ...prev,
                id: picked.id,
                title: picked.title,
                artist: picked.artist,
                album: picked.album,
                imageUrl: picked.imageUrl,
                spotifyUrl: picked.spotifyUrl,
              }));
            }}
          />

          {/* 4-Card Period KPI Summary Bar */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="rounded-2xl border border-hairline bg-surface p-4 space-y-1">
              <div className="flex items-center justify-between studio-type-mono text-[10px] text-ink-muted uppercase">
                <span>MINUTES STREAMED</span>
                <Headphones className="h-3.5 w-3.5 text-accent" />
              </div>
              <div className="font-display text-2xl sm:text-3xl font-extrabold text-ink">
                {snapshot.minutesStreamed}
              </div>
              <div className="studio-type-mono text-[10px] text-emerald-400">
                {snapshot.badge}
              </div>
            </div>

            <div className="rounded-2xl border border-hairline bg-surface p-4 space-y-1">
              <div className="flex items-center justify-between studio-type-mono text-[10px] text-ink-muted uppercase">
                <span>TRACKS COMPLETED</span>
                <Activity className="h-3.5 w-3.5 text-accent" />
              </div>
              <div className="font-display text-2xl sm:text-3xl font-extrabold text-ink">
                {snapshot.tracksCompleted}
              </div>
              <div className="studio-type-mono text-[10px] text-ink-muted">
                {snapshot.uniqueArtists} Unique Artists
              </div>
            </div>

            <div className="rounded-2xl border border-hairline bg-surface p-4 space-y-1">
              <div className="flex items-center justify-between studio-type-mono text-[10px] text-ink-muted uppercase">
                <span>LISTENING PERSONALITY</span>
                <Sparkles className="h-3.5 w-3.5 text-accent" />
              </div>
              <div className="font-display text-2xl sm:text-3xl font-extrabold text-accent">
                {snapshot.archetypeCode}
              </div>
              <div className="studio-type-mono text-[10px] text-ink-muted truncate">
                {snapshot.archetypeName}
              </div>
            </div>

            <div className="rounded-2xl border border-hairline bg-surface p-4 space-y-1">
              <div className="flex items-center justify-between studio-type-mono text-[10px] text-ink-muted uppercase">
                <span>PEAK FLOW WINDOW</span>
                <Flame className="h-3.5 w-3.5 text-amber-400" />
              </div>
              <div className="font-display text-xl sm:text-2xl font-extrabold text-ink">
                {snapshot.peakWindow}
              </div>
              <div className="studio-type-mono text-[10px] text-ink-muted">
                {snapshot.discoveryRate} · {effectiveDna.avgBpm} Avg BPM
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* ================================================================== */}
      {/* 01 / YOUR LISTENING PERSONALITY & AUDIO DNA                        */}
      {/* ================================================================== */}
      <section className="py-10 sm:py-16 md:py-20 border-b border-hairline/70">
        <Container className="space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <Eyebrow withRule>01 / Your Listening Personality</Eyebrow>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-ink tracking-tight">
                Sonic Archetype &amp; Audio DNA Matrix
              </h2>
            </div>

            {/* Interactive Sonic Mode Recalibrator */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="studio-type-mono text-[10px] uppercase text-ink-muted mr-1">
                Simulate Coding Mode:
              </span>
              {(
                [
                  { id: 'default', label: 'Balanced Studio' },
                  { id: 'deep_focus', label: 'Deep Focus (99%)' },
                  { id: 'hyperdrive', label: 'Hyperdrive Sprint' },
                  { id: 'midnight_cruise', label: '02:00 AM Cruise' },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setCustomMoodPreset(mode.id)}
                  className={cn(
                    'rounded-full px-3 py-1 studio-type-mono text-[10px] uppercase border transition-all cursor-pointer',
                    customMoodPreset === mode.id
                      ? 'border-accent bg-accent text-white font-bold'
                      : 'border-hairline bg-surface text-ink-muted hover:text-ink',
                  )}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          <EditorialGrid className="gap-y-8 items-stretch">
            {/* Left: 4-Letter Archetype Spotlight & 4 Trait Spectrums */}
            <GridCell mobile={4} tablet={8} desktop={7} className="space-y-5">
              <div className="rounded-3xl border border-accent/40 bg-gradient-to-br from-accent/15 via-surface to-surface p-6 sm:p-8 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/15 px-3 py-1 studio-type-mono text-[10px] uppercase font-bold text-accent">
                    <Award className="h-3.5 w-3.5" />
                    PRIMARY ARCHETYPE // {snapshot.archetypeCode}
                  </span>
                  <span className="studio-type-mono text-[10px] uppercase text-ink-muted">
                    HORIZON: {snapshot.label}
                  </span>
                </div>

                <h3
                  data-cms-field="settings.music.archetypeName"
                  data-cms-type="text"
                  data-cms-title="Listening Personality Archetype"
                  data-cms-section="Music Universe"
                  className="font-display text-3xl sm:text-4xl font-black text-ink tracking-tight"
                >
                  {snapshot.archetypeName}
                </h3>

                <p className="studio-type-body text-ink-muted">
                  {snapshot.archetypeTagline}
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
                  {PERSONALITY_DIMENSIONS.map((dim) => (
                    <div
                      key={dim.code}
                      className="rounded-2xl border border-hairline/80 bg-canvas/70 p-3 space-y-1"
                    >
                      <div className="font-display text-2xl font-black text-accent">
                        {dim.code}
                      </div>
                      <div className="studio-type-mono text-[9px] uppercase font-bold text-ink">
                        {dim.badge}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 4 Bipolar Spectrum Gauges */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {PERSONALITY_DIMENSIONS.map((dim) => (
                  <div
                    key={dim.code}
                    className="rounded-2xl border border-hairline bg-surface p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-bold text-ink">
                        {dim.title}
                      </span>
                      <span className="studio-type-mono text-[10px] font-bold text-accent">
                        {dim.score}%
                      </span>
                    </div>

                    <div className="h-2 w-full rounded-full bg-surface-elevated overflow-hidden">
                      <div
                        className="h-full rounded-full bg-accent transition-all duration-500"
                        style={{ width: `${dim.score}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between studio-type-mono text-[9px] text-ink-muted uppercase">
                      <span>{dim.leftPole}</span>
                      <span className="text-ink font-semibold">{dim.rightPole}</span>
                    </div>

                    <p className="text-xs text-ink-muted leading-relaxed">
                      {dim.summary}
                    </p>
                  </div>
                ))}
              </div>
            </GridCell>

            {/* Right: 6-Axis Audio DNA Radar + Telemetry Readouts */}
            <GridCell mobile={4} tablet={8} desktop={5}>
              <div className="h-full rounded-3xl border border-hairline bg-surface p-6 flex flex-col justify-between space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="studio-type-mono text-[10px] uppercase text-accent font-bold">
                      6-AXIS SONIC FINGERPRINT
                    </div>
                    <h3 className="font-display text-xl font-bold text-ink">
                      Audio DNA Telemetry
                    </h3>
                  </div>
                  <span className="rounded-full border border-hairline bg-surface-elevated px-3 py-1 studio-type-mono text-[10px] text-ink">
                    {effectiveDna.avgBpm} BPM AVG
                  </span>
                </div>

                <AudioDnaRadar dna={effectiveDna} />

                <div className="space-y-2.5 pt-2 border-t border-hairline/60">
                  {[
                    {
                      label: 'Deep-Work Focus & Instrumental Index',
                      val: effectiveDna.focus,
                      bar: 'bg-emerald-500',
                    },
                    {
                      label: 'Nocturnal Activity Quotient (22:00–04:00)',
                      val: effectiveDna.nocturnalIndex,
                      bar: 'bg-accent',
                    },
                    {
                      label: 'High-Velocity Energy & Synth Drive',
                      val: effectiveDna.energy,
                      bar: 'bg-rose-500',
                    },
                    {
                      label: 'Rhythmic Pulse & Groove Consistency',
                      val: effectiveDna.rhythmicDrive,
                      bar: 'bg-cyan-500',
                    },
                  ].map((metric) => (
                    <div key={metric.label} className="space-y-1">
                      <div className="flex justify-between studio-type-mono text-[10px]">
                        <span className="text-ink-muted">{metric.label}</span>
                        <span className="text-ink font-bold">{metric.val}%</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-surface-elevated overflow-hidden">
                        <div
                          className={cn('h-full rounded-full transition-all duration-500', metric.bar)}
                          style={{ width: `${metric.val}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </GridCell>
          </EditorialGrid>
        </Container>
      </section>

      {/* ================================================================== */}
      {/* 02 / YOUR TOP 10 ARTISTS                                           */}
      {/* ================================================================== */}
      <section className="py-10 sm:py-16 md:py-20 border-b border-hairline/70">
        <Container className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <Eyebrow withRule>02 / Your Top 10 Artists</Eyebrow>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-ink tracking-tight">
                Heavy Rotation Creators ({snapshot.label})
              </h2>
            </div>
            <p className="studio-type-mono text-[11px] uppercase text-ink-muted">
              Click any artist card to synthesize their signature frequency in the studio deck
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {snapshot.topArtists.map((artist) => {
              const isArtistActive =
                isStreamPlaying &&
                currentStreamTrack.artist.toLowerCase().includes(artist.name.toLowerCase());
              return (
                <div
                  key={artist.id}
                  onClick={() =>
                    handlePlayItem({
                      id: artist.id,
                      title: artist.signatureTrack,
                      artist: artist.name,
                      album: `${artist.name} Signature Session`,
                      bpm: artist.bpm,
                      musicalKey: 'A Minor',
                      baseFreq: artist.baseFreq,
                      imageUrl: artist.imageUrl,
                      spotifyUrl: artist.spotifyUrl,
                    })
                  }
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handlePlayItem({
                        id: artist.id,
                        title: artist.signatureTrack,
                        artist: artist.name,
                        album: `${artist.name} Signature Session`,
                        bpm: artist.bpm,
                        musicalKey: 'A Minor',
                        baseFreq: artist.baseFreq,
                        imageUrl: artist.imageUrl,
                        spotifyUrl: artist.spotifyUrl,
                      });
                    }
                  }}
                  className={cn(
                    'group relative rounded-3xl border p-5 transition-all duration-200 cursor-pointer flex flex-col justify-between gap-4 overflow-hidden',
                    isArtistActive
                      ? 'border-accent bg-accent/10 shadow-lg'
                      : 'border-hairline bg-surface hover:border-ink/40 hover:-translate-y-0.5',
                  )}
                >
                  {/* Ambient Gradient Aura */}
                  <div
                    className={cn(
                      'pointer-events-none absolute inset-0 bg-gradient-to-br opacity-60 transition-opacity group-hover:opacity-100',
                      artist.accentClass,
                    )}
                  />

                  <div className="relative z-1 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center rounded-full border border-hairline bg-canvas/80 px-2.5 py-0.5 studio-type-mono text-[11px] font-bold text-accent">
                        #{artist.rank < 10 ? `0${artist.rank}` : artist.rank}
                      </span>
                      <span className="studio-type-mono text-[10px] text-emerald-400 font-semibold">
                        {artist.affinity}% Match
                      </span>
                    </div>

                    {/* Artist Monogram Vinyl Disc */}
                    <div className="flex items-center gap-3.5">
                      <div
                        className={cn(
                          'flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-hairline bg-canvas font-display text-lg font-black text-ink shadow-inner overflow-hidden',
                          isArtistActive && 'animate-spin border-accent text-accent',
                        )}
                        style={{ animationDuration: '6s' }}
                      >
                        {artist.imageUrl ? (
                          <img
                            src={artist.imageUrl}
                            alt={artist.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          artist.monogram
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display text-lg font-extrabold text-ink truncate">
                          {artist.name}
                        </h3>
                        <p className="studio-type-mono text-[10px] text-ink-muted truncate">
                          {artist.origin}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs font-medium text-ink/90 line-clamp-1">
                      {artist.primaryGenre}
                    </p>
                  </div>

                  <div className="relative z-1 pt-3 border-t border-hairline/60 space-y-2">
                    <div className="flex items-center justify-between studio-type-mono text-[10px] text-ink-muted">
                      <span>{artist.streams}</span>
                      <span>{artist.hoursSpun} hrs</span>
                    </div>

                    <div className="flex items-center justify-between gap-2 rounded-xl bg-canvas/70 px-2.5 py-1.5">
                      <span className="studio-type-mono text-[10px] text-ink truncate">
                        ♪ {artist.signatureTrack}
                      </span>
                      {isArtistActive ? (
                        <Pause className="h-3.5 w-3.5 shrink-0 text-accent" />
                      ) : (
                        <Play className="h-3.5 w-3.5 shrink-0 text-ink-muted group-hover:text-accent" />
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Container>
      </section>

      {/* ================================================================== */}
      {/* 03 / YOUR TOP 10 TRACKS                                            */}
      {/* ================================================================== */}
      <section className="py-10 sm:py-16 md:py-20 border-b border-hairline/70">
        <Container className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <Eyebrow withRule>03 / Your Top 10 Tracks</Eyebrow>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-ink tracking-tight">
                Most-Streamed Anthems ({snapshot.label})
              </h2>
            </div>
            <div className="studio-type-mono text-[11px] uppercase text-ink-muted">
              Click Play to audition · Click &ldquo;Pin to Card&rdquo; to feature on your shareable ID
            </div>
          </div>

          <div className="rounded-3xl border border-hairline bg-surface overflow-hidden divide-y divide-hairline/70">
            {snapshot.topTracks.map((track) => {
              const active =
                isStreamPlaying &&
                (currentStreamTrack.id === track.id ||
                  (currentStreamTrack.title === track.title &&
                    currentStreamTrack.artist === track.artist));
              const isPinned = pinnedAnthem === `${track.title} — ${track.artist}`;
              return (
                <div
                  key={track.id}
                  className={cn(
                    'flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 sm:px-6 transition-colors',
                    active ? 'bg-accent/10' : 'hover:bg-surface-elevated/60',
                  )}
                >
                  {/* Left: Rank + Play Button + Title & Artist */}
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <span className="w-7 studio-type-mono text-xs font-bold text-accent shrink-0">
                      #{track.rank < 10 ? `0${track.rank}` : track.rank}
                    </span>

                    <button
                      type="button"
                      onClick={() => handlePlayItem(track)}
                      aria-label={active ? `Pause ${track.title}` : `Play ${track.title}`}
                      className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-all cursor-pointer',
                        active
                          ? 'border-accent bg-accent text-white'
                          : 'border-hairline bg-canvas text-ink hover:border-accent hover:text-accent',
                      )}
                    >
                      {active ? (
                        <Pause className="h-4 w-4" />
                      ) : (
                        <Play className="h-4 w-4 translate-x-0.5" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-base sm:text-lg font-bold text-ink truncate">
                          {track.title}
                        </h3>
                        {active ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-accent/20 px-2 py-0.5 studio-type-mono text-[9px] text-accent font-bold">
                            PLAYING
                          </span>
                        ) : null}
                      </div>
                      <p className="studio-type-small text-ink-muted truncate">
                        {track.artist} <span className="opacity-50">·</span>{' '}
                        <span className="text-xs">{track.album}</span>
                      </p>
                    </div>
                  </div>

                  {/* Middle: Audio Telemetry Pills (BPM, Key, Energy, Focus) */}
                  <div className="flex flex-wrap items-center gap-3 md:gap-5">
                    <div className="rounded-xl border border-hairline bg-canvas/60 px-3 py-1.5 studio-type-mono text-[10px] text-ink-muted">
                      <span className="text-ink font-semibold">{track.bpm} BPM</span> ·{' '}
                      {track.musicalKey}
                    </div>

                    <div className="hidden sm:flex items-center gap-3 w-36">
                      <div className="flex-1 space-y-1">
                        <div className="flex justify-between studio-type-mono text-[9px] text-ink-muted">
                          <span>FOCUS</span>
                          <span className="text-ink font-bold">{track.focus}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-canvas overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-500"
                            style={{ width: `${track.focus}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="studio-type-mono text-xs text-ink font-bold w-24 text-right">
                      {isSpotifyConnected ? `Pop ${track.plays}/100` : `${track.plays} plays`}
                    </div>

                    <div className="studio-type-mono text-xs text-ink-muted w-12 text-right">
                      {track.duration}
                    </div>

                    <button
                      type="button"
                      onClick={() => setPinnedAnthem(`${track.title} — ${track.artist}`)}
                      className={cn(
                        'rounded-full px-3 py-1.5 studio-type-mono text-[10px] uppercase border transition-all cursor-pointer',
                        isPinned
                          ? 'border-accent bg-accent text-white font-bold'
                          : 'border-hairline bg-canvas text-ink-muted hover:text-ink hover:border-ink/40',
                      )}
                    >
                      {isPinned ? '✓ Pinned Anthem' : 'Pin to Card'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </Container>
      </section>

      {/* ================================================================== */}
      {/* 04 / YOUR MOST-PLAYED ALBUMS (VINYL GATEFOLD SHOWCASE)             */}
      {/* ================================================================== */}
      <section className="py-10 sm:py-16 md:py-20 border-b border-hairline/70">
        <Container className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <Eyebrow withRule>04 / Your Most-Played Albums</Eyebrow>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-ink tracking-tight">
                Full-Album Vinyl Rotation
              </h2>
            </div>
            <p className="studio-type-mono text-[11px] uppercase text-ink-muted">
              Zero-skip studio records · Click any record sleeve to spin its standout track
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {resolvedAlbums.map((album, idx) => {
              const isAlbumPlaying =
                isStreamPlaying &&
                (currentStreamTrack.id === album.id || currentStreamTrack.album === album.title);
              return (
                <div
                  key={album.id}
                  onClick={() =>
                    handlePlayItem({
                      id: album.id,
                      title: album.standoutTrack,
                      artist: album.artist,
                      album: album.title,
                      bpm: album.bpm,
                      musicalKey: 'C Minor',
                      baseFreq: album.baseFreq,
                      imageUrl: album.imageUrl,
                      spotifyUrl: album.spotifyUrl,
                    })
                  }
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handlePlayItem({
                        id: album.id,
                        title: album.standoutTrack,
                        artist: album.artist,
                        album: album.title,
                        bpm: album.bpm,
                        musicalKey: 'C Minor',
                        baseFreq: album.baseFreq,
                        imageUrl: album.imageUrl,
                        spotifyUrl: album.spotifyUrl,
                      });
                    }
                  }}
                  className={cn(
                    'group relative rounded-3xl border p-6 transition-all duration-300 cursor-pointer overflow-hidden flex flex-col justify-between gap-6',
                    isAlbumPlaying
                      ? 'border-accent bg-accent/10 shadow-xl'
                      : 'border-hairline bg-surface hover:border-ink/40 hover:-translate-y-1',
                  )}
                >
                  <div
                    className={cn(
                      'pointer-events-none absolute inset-0 bg-gradient-to-br opacity-50',
                      album.gradientClass,
                    )}
                  />

                  <div className="relative z-1 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="studio-type-mono text-[10px] uppercase font-bold text-accent">
                        RECORD 0{idx + 1} · {album.year}
                      </span>
                      <span className="rounded-full border border-hairline bg-canvas/80 px-2.5 py-0.5 studio-type-mono text-[10px] text-emerald-400 font-semibold">
                        {album.completionRate}% No-Skip Rate
                      </span>
                    </div>

                    {/* Gatefold Sleeve + Emerging Vinyl Disc */}
                    <div className="flex items-center gap-4 py-2">
                      <div className="relative flex items-center">
                        <div className="relative z-10 flex h-20 w-20 items-center justify-center rounded-2xl border border-white/15 bg-zinc-900 text-white shadow-md overflow-hidden">
                          {album.imageUrl ? (
                            <img
                              src={album.imageUrl}
                              alt={`${album.title} album cover`}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Disc3 className="h-9 w-9 text-accent" />
                          )}
                        </div>
                        <div
                          className={cn(
                            'ml-[-22px] flex h-18 w-18 items-center justify-center rounded-full border border-accent/40 bg-zinc-950 transition-transform duration-300 group-hover:translate-x-3',
                            isAlbumPlaying && 'translate-x-4 animate-spin',
                          )}
                          style={{ animationDuration: '4s' }}
                        >
                          <div className="h-5 w-5 rounded-full bg-accent" />
                        </div>
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="font-display text-lg font-extrabold text-ink line-clamp-2">
                          {album.title}
                        </h3>
                        <p className="studio-type-small text-ink-muted truncate">
                          {album.artist}
                        </p>
                        <p className="studio-type-mono text-[9px] text-ink-muted uppercase mt-0.5">
                          {album.label}
                        </p>
                      </div>
                    </div>

                    <div className="inline-block rounded-lg border border-hairline bg-canvas/60 px-2.5 py-1 studio-type-mono text-[9px] uppercase text-ink-muted">
                      {album.sonicTag}
                    </div>
                  </div>

                  <div className="relative z-1 pt-4 border-t border-hairline/60 flex items-center justify-between gap-2">
                    <div>
                      <div className="studio-type-mono text-[9px] uppercase text-ink-muted">
                        STANDOUT CUT
                      </div>
                      <div className="text-xs font-bold text-ink truncate">
                        ♪ {album.standoutTrack}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="studio-type-mono text-[9px] uppercase text-ink-muted">
                        TIME SPUN
                      </div>
                      <div className="studio-type-mono text-xs font-bold text-accent">
                        {album.minutesSpun.toLocaleString()} mins
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Container>
      </section>

      {/* ================================================================== */}
      {/* 05 / YOUR FAVOURITE GENRES & RECENTLY PLAYED SONGS                 */}
      {/* ================================================================== */}
      <section className="py-10 sm:py-16 md:py-20 border-b border-hairline/70">
        <Container>
          <EditorialGrid className="gap-y-12 items-start">
            {/* Left: Your Favourite Genres */}
            <GridCell mobile={4} tablet={8} desktop={6} className="space-y-6">
              <div className="space-y-2">
                <Eyebrow withRule>05 / Your Favourite Genres</Eyebrow>
                <h2 className="font-display text-3xl font-extrabold text-ink tracking-tight">
                  Genre Architecture ({snapshot.label})
                </h2>
                <p className="studio-type-small text-ink-muted">
                  Proportional distribution across {snapshot.minutesStreamed} streamed minutes.
                </p>
              </div>

              <div className="space-y-4">
                {snapshot.genres.map((genre, idx) => (
                  <div
                    key={genre.id}
                    className="rounded-2xl border border-hairline bg-surface p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="studio-type-mono text-xs font-bold text-accent">
                          0{idx + 1}
                        </span>
                        <h3 className="font-display text-base sm:text-lg font-bold text-ink">
                          {genre.name}
                        </h3>
                      </div>
                      <span className="font-display text-xl font-black text-ink">
                        {genre.share}%
                      </span>
                    </div>

                    <div className="h-2.5 w-full rounded-full bg-surface-elevated overflow-hidden">
                      <div
                        className={cn('h-full rounded-full transition-all duration-500', genre.barClass)}
                        style={{ width: `${Math.min(100, genre.share * 2.8)}%` }}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {genre.subgenres.map((sub) => (
                          <span
                            key={sub}
                            className="rounded-full border border-hairline bg-canvas px-2.5 py-0.5 studio-type-mono text-[9px] uppercase text-ink-muted"
                          >
                            {sub}
                          </span>
                        ))}
                      </div>
                      <span className="studio-type-mono text-[10px] text-emerald-400">
                        {genre.bpmRange} · {genre.delta}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </GridCell>

            {/* Right: Your Recently Played Songs */}
            <GridCell mobile={4} tablet={8} desktop={6} className="space-y-6">
              <div className="space-y-2">
                <Eyebrow withRule>06 / Your Recently Played Songs</Eyebrow>
                <h2 className="font-display text-3xl font-extrabold text-ink tracking-tight">
                  Live Listening Stream
                </h2>
                <p className="studio-type-small text-ink-muted">
                  Recent studio sessions tagged with real-time development context.
                </p>
              </div>

              <div className="rounded-3xl border border-hairline bg-surface divide-y divide-hairline/70 overflow-hidden">
                {resolvedRecentPlays.map((item) => {
                  const active =
                    isStreamPlaying &&
                    (currentStreamTrack.id === item.id ||
                      (currentStreamTrack.title === item.title &&
                        currentStreamTrack.artist === item.artist));
                  return (
                    <div
                      key={item.id}
                      onClick={() => handlePlayItem(item)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handlePlayItem(item);
                        }
                      }}
                      className={cn(
                        'p-4 flex items-center justify-between gap-3 transition-colors cursor-pointer',
                        active ? 'bg-accent/10' : 'hover:bg-surface-elevated/60',
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div
                          className={cn(
                            'flex h-9 w-9 shrink-0 items-center justify-center rounded-full border',
                            active
                              ? 'border-accent bg-accent text-white'
                              : 'border-hairline bg-canvas text-ink-muted',
                          )}
                        >
                          {active ? (
                            <Pause className="h-3.5 w-3.5" />
                          ) : (
                            <Play className="h-3.5 w-3.5 translate-x-0.5" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="font-display text-sm sm:text-base font-bold text-ink truncate">
                              {item.title}
                            </h3>
                            <span className="studio-type-mono text-[9px] text-accent uppercase shrink-0">
                              {item.bpm} BPM
                            </span>
                          </div>
                          <p className="text-xs text-ink-muted truncate">
                            {item.artist} · {item.album}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 mt-1">
                            <span className="rounded-md bg-canvas px-2 py-0.5 studio-type-mono text-[9px] text-ink-muted">
                              {item.context}
                            </span>
                            <span className="studio-type-mono text-[9px] text-emerald-400">
                              ● {item.mood}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0 space-y-0.5">
                        <div className="studio-type-mono text-[10px] font-semibold text-ink">
                          {item.playedAgo}
                        </div>
                        <div className="studio-type-mono text-[10px] text-ink-muted">
                          {item.duration}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </GridCell>
          </EditorialGrid>
        </Container>
      </section>

      {/* ================================================================== */}
      {/* 07 / YOUR MUSIC TASTE OVER DIFFERENT PERIODS & CIRCADIAN CURVE     */}
      {/* ================================================================== */}
      <section className="py-10 sm:py-16 md:py-20 border-b border-hairline/70">
        <Container className="space-y-10">
          <div className="space-y-2">
            <Eyebrow withRule>07 / Your Music Taste Over Different Periods</Eyebrow>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-ink tracking-tight">
              {isSpotifyConnected
                ? 'Live Horizon Evolution & 24-Hour Circadian Curve'
                : 'Temporal Taste Evolution (2023 → 2026) & 24-Hour Circadian Curve'}
            </h2>
          </div>

          {/* 4-Horizon Evolution Timeline Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {resolvedTemporalEras.map((era) => (
              <div
                key={era.year}
                className="rounded-3xl border border-hairline bg-surface p-5 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-2xl sm:text-3xl font-black text-accent">
                      {era.year}
                    </span>
                    <span className="rounded-full border border-hairline bg-canvas px-2.5 py-0.5 studio-type-mono text-[10px] text-ink shrink-0">
                      {era.avgBpm} BPM AVG
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-ink">
                    {era.phase}
                  </h3>
                  <p className="text-xs text-ink-muted line-clamp-2">
                    {era.dominantGenres}
                  </p>
                </div>

                <div className="pt-3 border-t border-hairline/60 space-y-2">
                  <div className="flex justify-between gap-2 studio-type-mono text-[10px]">
                    <span className="text-ink-muted shrink-0">ERA ANCHOR</span>
                    <span className="text-ink font-bold truncate text-right">{era.topArtist}</span>
                  </div>
                  <div className="flex justify-between studio-type-mono text-[10px]">
                    <span className="text-ink-muted">NOCTURNAL RATIO</span>
                    <span className="text-emerald-400 font-bold">
                      {era.nocturnalShare}% Night Streams
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* 24-Hour Circadian Listening Histogram */}
          <div className="rounded-3xl border border-hairline bg-surface p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="studio-type-mono text-[10px] uppercase text-accent font-bold">
                  CIRCADIAN TELEMETRY // 24-HOUR IST DISTRIBUTION
                </div>
                <h3 className="font-display text-xl font-bold text-ink">
                  When the Music Plays: Peak Flow at {snapshot.peakWindow}
                </h3>
              </div>
              <span className="studio-type-mono text-[10px] uppercase text-emerald-400 font-semibold">
                {isSpotifyConnected
                  ? '● DERIVED FROM RECENT SPOTIFY PLAY TIMESTAMPS'
                  : '● 64% OF STREAMS OCCUR DURING LATE-NIGHT CODING SESSIONS'}
              </span>
            </div>

            <div className="grid grid-cols-12 sm:grid-cols-24 gap-1.5 items-end h-36 pt-4">
              {resolvedCircadian.map((slot) => {
                const isPeak = slot.pct >= 85;
                return (
                  <div
                    key={slot.hour}
                    className="flex flex-col items-center gap-1.5 h-full justify-end group"
                    title={`${slot.hour}:00 IST — ${slot.pct}% activity (${slot.zone})`}
                  >
                    <div className="w-full flex-1 flex items-end">
                      <div
                        className={cn(
                          'w-full rounded-t-md transition-all duration-300',
                          isPeak
                            ? 'bg-accent group-hover:opacity-90'
                            : 'bg-hairline group-hover:bg-ink-muted',
                        )}
                        style={{ height: `${slot.pct}%` }}
                      />
                    </div>
                    <span className="studio-type-mono text-[9px] text-ink-muted">
                      {slot.hour}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </Container>
      </section>

      {/* ================================================================== */}
      {/* 08 / EXTRA FEATURE: GENERATE A SHAREABLE MUSIC PERSONALITY CARD    */}
      {/* ================================================================== */}
      <section id="personality-card-studio" className="py-16 md:py-24">
        <Container className="space-y-10">
          <div className="space-y-2 max-w-3xl">
            <Eyebrow withRule>08 / Extra Feature · Sonic Identity Studio</Eyebrow>
            <h2 className="font-display text-3xl sm:text-5xl font-black text-ink tracking-tight">
              Generate a Shareable Music Personality Card
            </h2>
            <p className="studio-type-body text-ink-muted">
              Customize the listener name, time horizon, visual palette, and signature anthem below.
              Export a crisp <code className="text-accent">1080×1350</code> high-resolution PNG
              passport card or share your sonic DNA in one click.
            </p>
          </div>

          <EditorialGrid className="gap-y-10 items-start">
            {/* Left: Interactive Card Customizer Controls */}
            <GridCell mobile={4} tablet={8} desktop={6} className="space-y-6">
              <div className="rounded-3xl border border-hairline bg-surface p-6 sm:p-8 space-y-6">
                <div className="flex items-center justify-between border-b border-hairline/60 pb-4">
                  <div className="flex items-center gap-2">
                    <Sliders className="h-4 w-4 text-accent" />
                    <h3 className="font-display text-lg font-bold text-ink">
                      Card Studio Configuration
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCardHolderName(defaultCreatorName.toUpperCase());
                      setCardThemeId('obsidian');
                      setCardTagline('FULL-STACK & CREATIVE TECH · 22:00–03:00 IST DEEP FLOW');
                      const top = snapshot.topTracks[0];
                      if (top) setPinnedAnthem(`${top.title} — ${top.artist}`);
                    }}
                    className="inline-flex items-center gap-1.5 studio-type-mono text-[10px] uppercase text-ink-muted hover:text-accent cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Reset Defaults</span>
                  </button>
                </div>

                {/* 1. Card Holder Name Input */}
                <div className="space-y-2">
                  <label
                    htmlFor="card-holder-name"
                    className="block studio-type-mono text-[10px] uppercase text-ink-muted font-bold"
                  >
                    01 / Card Holder Name (Customize for Yourself or Keep Studio Default)
                  </label>
                  <input
                    id="card-holder-name"
                    type="text"
                    value={cardHolderName}
                    onChange={(e) => setCardHolderName(e.target.value.toUpperCase())}
                    placeholder="ARPAN SINGH"
                    maxLength={28}
                    className="w-full rounded-xl border border-hairline bg-canvas px-4 py-3 font-mono text-sm font-bold text-ink focus:border-accent focus:outline-none"
                  />
                </div>

                {/* 2. Card Tagline / Status Input */}
                <div className="space-y-2">
                  <label
                    htmlFor="card-tagline"
                    className="block studio-type-mono text-[10px] uppercase text-ink-muted font-bold"
                  >
                    02 / Sonic Subtitle &amp; Flow Window
                  </label>
                  <input
                    id="card-tagline"
                    type="text"
                    value={cardTagline}
                    onChange={(e) => setCardTagline(e.target.value)}
                    maxLength={60}
                    className="w-full rounded-xl border border-hairline bg-canvas px-4 py-2.5 font-mono text-xs text-ink focus:border-accent focus:outline-none"
                  />
                </div>

                {/* 3. Time Horizon Selector */}
                <div className="space-y-2">
                  <span className="block studio-type-mono text-[10px] uppercase text-ink-muted font-bold">
                    03 / Time Horizon Snapshot
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {(Object.values(resolvedPeriods) as PeriodSnapshot[]).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setActivePeriod(p.id)}
                        className={cn(
                          'rounded-xl border px-3 py-2.5 text-left studio-type-mono text-[11px] uppercase transition-all cursor-pointer',
                          activePeriod === p.id
                            ? 'border-accent bg-accent/15 text-ink font-bold'
                            : 'border-hairline bg-canvas text-ink-muted hover:text-ink',
                        )}
                      >
                        <div>{p.label}</div>
                        <div className="text-[9px] text-accent">{p.archetypeCode} · {p.minutesStreamed}m</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4. Card Theme Palette */}
                <div className="space-y-2">
                  <span className="block studio-type-mono text-[10px] uppercase text-ink-muted font-bold">
                    04 / Visual Colorway
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {(Object.values(CARD_THEMES) as CardThemePalette[]).map((theme) => (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => setCardThemeId(theme.id)}
                        className={cn(
                          'rounded-xl border px-3.5 py-2.5 text-left studio-type-mono text-[11px] transition-all cursor-pointer',
                          cardThemeId === theme.id
                            ? 'border-accent bg-accent text-white font-bold'
                            : 'border-hairline bg-canvas text-ink-muted hover:text-ink',
                        )}
                      >
                        {theme.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 5. Signature Anthem Selector */}
                <div className="space-y-2">
                  <label
                    htmlFor="card-anthem"
                    className="block studio-type-mono text-[10px] uppercase text-ink-muted font-bold"
                  >
                    05 / Featured Signature Anthem
                  </label>
                  <select
                    id="card-anthem"
                    value={pinnedAnthem}
                    onChange={(e) => setPinnedAnthem(e.target.value)}
                    className="w-full rounded-xl border border-hairline bg-canvas px-4 py-2.5 font-mono text-xs text-ink focus:border-accent focus:outline-none"
                  >
                    {snapshot.topTracks.map((t) => {
                      const label = `${t.title} — ${t.artist}`;
                      return (
                        <option key={t.id} value={label}>
                          #{t.rank} {label} ({t.bpm} BPM)
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* 6. Toggle Audio DNA telemetry strip on card */}
                <div className="flex items-center justify-between pt-1">
                  <span className="studio-type-mono text-[11px] text-ink">
                    Include Audio DNA Metrics Bar on Card
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowDnaOnCard((v) => !v)}
                    className={cn(
                      'rounded-full px-3.5 py-1 studio-type-mono text-[10px] uppercase border cursor-pointer',
                      showDnaOnCard
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400 font-bold'
                        : 'border-hairline bg-canvas text-ink-muted',
                    )}
                  >
                    {showDnaOnCard ? 'ENABLED' : 'HIDDEN'}
                  </button>
                </div>

                {/* Export & Share Action Buttons */}
                <div className="pt-4 border-t border-hairline/60 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleDownloadCardPng}
                    disabled={isExportingPng}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-accent px-5 py-3 font-mono text-xs font-bold uppercase text-white shadow-lg hover:opacity-90 transition-all cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    <span>
                      {isExportingPng ? 'Rendering Retina PNG…' : 'Download PNG Card (1080×1350)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyCardSummary}
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-hairline bg-canvas px-4 py-3 font-mono text-xs font-semibold text-ink hover:border-accent hover:text-accent transition-all cursor-pointer"
                  >
                    {cardCopied ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-400" />
                        <span className="text-emerald-400">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        <span>Copy Summary</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleNativeShareCard()}
                    aria-label="Share Music Personality Card"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-hairline bg-canvas px-4 py-3 font-mono text-xs font-semibold text-ink hover:border-accent hover:text-accent transition-all cursor-pointer"
                  >
                    <Share2 className="h-4 w-4" />
                    <span>Share</span>
                  </button>
                </div>
              </div>
            </GridCell>

            {/* Right: Live Collectible Music Personality Card Preview */}
            <GridCell mobile={4} tablet={8} desktop={6}>
              <div
                className={cn(
                  'relative rounded-3xl border-2 p-6 sm:p-8 shadow-2xl space-y-6 transition-all duration-300 overflow-hidden',
                  cardTheme.cardBgClass,
                  cardTheme.cardBorderClass,
                )}
              >
                {/* Top Passport Header */}
                <div className="flex items-center justify-between gap-2 border-b border-current/15 pb-4">
                  <div>
                    <div className={cn('font-mono text-[10px] font-bold uppercase tracking-widest', cardTheme.cardAccentClass)}>
                      SONIC IDENTITY PASSPORT // {snapshot.label.toUpperCase()}
                    </div>
                    <div className={cn('font-mono text-[10px]', cardTheme.cardMutedClass)}>
                      ARPAN.PAGE/MUSIC · SERIAL NO. 2026-{snapshot.archetypeCode}
                    </div>
                  </div>
                  <Disc3 className={cn('h-7 w-7 animate-spin', cardTheme.cardAccentClass)} style={{ animationDuration: '9s' }} />
                </div>

                {/* Listener Identity */}
                <div className="space-y-1">
                  <div className="font-display text-3xl sm:text-4xl font-black tracking-tight uppercase">
                    {cardHolderName || defaultCreatorName}
                  </div>
                  <div className={cn('font-mono text-[11px] uppercase', cardTheme.cardMutedClass)}>
                    {cardTagline}
                  </div>
                </div>

                {/* Listening Personality Archetype Box */}
                <div className={cn('rounded-2xl border p-4 space-y-1.5', cardTheme.cardBorderClass)}>
                  <div className="flex items-center justify-between">
                    <span className={cn('font-mono text-[10px] font-bold uppercase', cardTheme.cardAccentClass)}>
                      LISTENING PERSONALITY
                    </span>
                    <span className={cn('font-mono text-xs font-black px-2 py-0.5 rounded border', cardTheme.cardBorderClass, cardTheme.cardAccentClass)}>
                      {snapshot.archetypeCode}
                    </span>
                  </div>
                  <div className="font-display text-xl sm:text-2xl font-extrabold">
                    {snapshot.archetypeName}
                  </div>
                  <p className={cn('text-xs leading-relaxed', cardTheme.cardMutedClass)}>
                    {snapshot.archetypeTagline}
                  </p>
                </div>

                {/* Top 5 Artists & Top 5 Tracks Two-Column Matrix */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
                  <div className="space-y-2">
                    <div className={cn('font-mono text-[10px] font-bold uppercase', cardTheme.cardAccentClass)}>
                      01 / TOP 5 ARTISTS
                    </div>
                    <ul className="space-y-1.5">
                      {snapshot.topArtists.slice(0, 5).map((a) => (
                        <li key={a.id} className="flex items-baseline justify-between gap-2 text-xs">
                          <span className="font-bold truncate">
                            <span className={cn('font-mono mr-1.5', cardTheme.cardAccentClass)}>
                              0{a.rank}
                            </span>
                            {a.name}
                          </span>
                          <span className={cn('font-mono text-[10px] shrink-0', cardTheme.cardMutedClass)}>
                            {a.hoursSpun}h
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <div className={cn('font-mono text-[10px] font-bold uppercase', cardTheme.cardAccentClass)}>
                      02 / TOP 5 TRACKS
                    </div>
                    <ul className="space-y-1.5">
                      {snapshot.topTracks.slice(0, 5).map((t) => (
                        <li key={t.id} className="flex items-baseline justify-between gap-2 text-xs">
                          <span className="font-bold truncate">
                            <span className={cn('font-mono mr-1.5', cardTheme.cardAccentClass)}>
                              0{t.rank}
                            </span>
                            {t.title}
                          </span>
                          <span className={cn('font-mono text-[10px] shrink-0', cardTheme.cardMutedClass)}>
                            {t.bpm} BPM
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Favourite Genres Mini Spectrum */}
                <div className="space-y-2">
                  <div className={cn('font-mono text-[10px] font-bold uppercase', cardTheme.cardAccentClass)}>
                    03 / TOP GENRES
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {snapshot.genres.slice(0, 4).map((g) => (
                      <span
                        key={g.id}
                        className={cn(
                          'rounded-full border px-3 py-1 font-mono text-[10px] font-semibold',
                          cardTheme.cardBorderClass,
                        )}
                      >
                        {g.name} · {g.share}%
                      </span>
                    ))}
                  </div>
                </div>

                {/* Optional Audio DNA Strip */}
                {showDnaOnCard ? (
                  <div className="grid grid-cols-4 gap-2 pt-1">
                    {[
                      { k: 'FOCUS', v: `${effectiveDna.focus}%` },
                      { k: 'ENERGY', v: `${effectiveDna.energy}%` },
                      { k: 'NIGHT', v: `${effectiveDna.nocturnalIndex}%` },
                      { k: 'TEMPO', v: `${effectiveDna.avgBpm} BPM` },
                    ].map((stat) => (
                      <div
                        key={stat.k}
                        className={cn('rounded-xl border p-2.5 text-center', cardTheme.cardBorderClass)}
                      >
                        <div className={cn('font-mono text-[9px]', cardTheme.cardMutedClass)}>
                          {stat.k}
                        </div>
                        <div className="font-mono text-xs font-bold mt-0.5">
                          {stat.v}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}

                {/* Pinned Anthem & Barcode Footer */}
                <div className="pt-4 border-t border-current/15 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className={cn('font-mono text-[9px] uppercase', cardTheme.cardAccentClass)}>
                      SIGNATURE ANTHEM · {snapshot.minutesStreamed} MINS STREAMED
                    </div>
                    <div className="font-display text-sm font-bold truncate">
                      ♪ {pinnedAnthem}
                    </div>
                  </div>

                  {/* Visual Barcode Motif */}
                  <div className="flex items-center gap-0.5 shrink-0" aria-hidden="true">
                    {Array.from({ length: 18 }).map((_, i) => (
                      <span
                        key={i}
                        className={cn(
                          'inline-block h-7 bg-current opacity-75',
                          i % 3 === 0 ? 'w-1' : 'w-0.5',
                        )}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </GridCell>
          </EditorialGrid>

          <HairlineDivider
            marks
            index="08"
            eyebrow="SONIC UNIVERSE COMPLETE"
            coordinates="ARPAN.PAGE // MUSIC"
          />
        </Container>
      </section>
    </div>
  );
}
