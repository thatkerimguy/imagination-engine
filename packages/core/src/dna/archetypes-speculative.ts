// Speculative & Genre (4, OVERHAUL-07C-2): calibrated paper grounds decoupled from accents.
import type { BookVisualDna } from './types.ts';

export const GENRE_IDS = [
  'antique-parchment',
  'xianxia-jade',
  'cosmic-eldritch',
  'dark-academia',
] as const;

export type GenreDnaId = (typeof GENRE_IDS)[number];

export const GENRE_NAMES: Record<GenreDnaId, string> = {
  'antique-parchment': 'Parchment',
  'xianxia-jade': 'Jade Scroll',
  'cosmic-eldritch': 'Abyssal',
  'dark-academia': 'Archive',
};

export const GENRE_DNA: Record<GenreDnaId, BookVisualDna> = {
  'antique-parchment': {
    palette: { hue: 64, chroma: 0.04, warmth: 0.6, secondaryHue: 14, contrastMode: 'balanced' },
    ground: { paperStock: 'parchment', darkLightnessFloor: 0.17 },
    accent: { hue: 64, chroma: 0.11, secondaryHue: 14 },
    felt: 'walnut',
    typography: {
      display: 'serif-antique',
      prose: 'serif-editorial',
      diegetic: 'mono-typewriter',
      tracking: 'normal',
    },
    surface: { material: 'parchment', grainIntensity: 0.6 },
    ornament: { grammar: 'parchment-filigree', radius: 'sharp', strokeWidth: 1.25, radiusPx: 5 },
    motion: { personality: 'organic', tempo: 0.8 },
    atmosphere: { style: 'warm-glow', intensity: 0.45 },
    sonic: { timbre: 'acoustic-warm', gain: 0.5 },
  },
  'xianxia-jade': {
    palette: { hue: 162, chroma: 0.025, warmth: 0.2, secondaryHue: 24, contrastMode: 'balanced' },
    ground: { paperStock: 'ivory', darkLightnessFloor: 0.165 },
    accent: { hue: 162, chroma: 0.12, secondaryHue: 24 },
    felt: 'baize',
    typography: {
      display: 'serif-literary',
      prose: 'serif-literary',
      diegetic: 'serif-classical',
      tracking: 'wide',
    },
    surface: { material: 'xuan-paper', grainIntensity: 0.45 },
    ornament: { grammar: 'seal-fret', radius: 'sharp', strokeWidth: 1.25, radiusPx: 2 },
    motion: { personality: 'organic', tempo: 0.85 },
    atmosphere: { style: 'warm-glow', intensity: 0.3 },
    sonic: { timbre: 'acoustic-warm', gain: 0.45 },
  },
  'cosmic-eldritch': {
    palette: { hue: 208, chroma: 0.025, warmth: -0.1, secondaryHue: 280, contrastMode: 'balanced' },
    ground: { paperStock: 'slate', darkLightnessFloor: 0.145 },
    accent: { hue: 208, chroma: 0.11, secondaryHue: 280 },
    felt: 'slate',
    typography: {
      display: 'serif-literary',
      prose: 'serif-editorial',
      diegetic: 'mono-terminal',
      tracking: 'normal',
    },
    surface: { material: 'mottled-stone', grainIntensity: 0.5 },
    ornament: { grammar: 'occult-double', radius: 'sharp', strokeWidth: 1.25, radiusPx: 4 },
    motion: { personality: 'cinematic', tempo: 0.7 },
    atmosphere: { style: 'subtle-vignette', intensity: 0.55 },
    sonic: { timbre: 'ethereal', gain: 0.45 },
  },
  'dark-academia': {
    palette: { hue: 48, chroma: 0.035, warmth: 0.5, secondaryHue: 18, contrastMode: 'balanced' },
    ground: { paperStock: 'parchment', darkLightnessFloor: 0.16 },
    accent: { hue: 48, chroma: 0.1, secondaryHue: 18 },
    felt: 'walnut',
    typography: {
      display: 'serif-antique',
      prose: 'serif-antique',
      diegetic: 'mono-terminal',
      tracking: 'normal',
    },
    surface: { material: 'parchment', grainIntensity: 0.5 },
    ornament: { grammar: 'bookplate-diamond', radius: 'sharp', strokeWidth: 1, radiusPx: 3 },
    motion: { personality: 'cinematic', tempo: 0.8 },
    atmosphere: { style: 'warm-glow', intensity: 0.4 },
    sonic: { timbre: 'acoustic-warm', gain: 0.45 },
  },
};
