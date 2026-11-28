// Speculative & Genre (8, OVERHAUL-04B batch 2): calibrated palette DNA per the 04B matrix.
import type { BookVisualDna } from './types.ts';

export const GENRE_IDS = [
  'cosmic-eldritch',
  'xianxia-jade',
  'cozy-botanical',
  'hard-scifi-orbital',
  'wasteland-salvage',
  'dark-academia',
  'contemporary-romance',
  'mythic-illuminated',
] as const;

export type GenreDnaId = (typeof GENRE_IDS)[number];

export const GENRE_NAMES: Record<GenreDnaId, string> = {
  'cosmic-eldritch': 'Cosmic Eldritch',
  'xianxia-jade': 'Xianxia Jade',
  'cozy-botanical': 'Cozy Botanical',
  'hard-scifi-orbital': 'Hard SF Orbital',
  'wasteland-salvage': 'Wasteland Salvage',
  'dark-academia': 'Dark Academia',
  'contemporary-romance': 'Contemporary Romance',
  'mythic-illuminated': 'Mythic Illuminated',
};

export const GENRE_DNA: Record<GenreDnaId, BookVisualDna> = {
  'cosmic-eldritch': {
    palette: { hue: 168, chroma: 0.11, warmth: -0.1, secondaryHue: 296, contrastMode: 'balanced' },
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
  'xianxia-jade': {
    palette: { hue: 162, chroma: 0.11, warmth: 0.2, secondaryHue: 24, contrastMode: 'balanced' },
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
  'cozy-botanical': {
    palette: { hue: 146, chroma: 0.09, warmth: 0.5, secondaryHue: 38, contrastMode: 'balanced' },
    typography: {
      display: 'serif-antique',
      prose: 'serif-editorial',
      diegetic: 'sans-clean',
      tracking: 'normal',
    },
    surface: { material: 'linen', grainIntensity: 0.4 },
    ornament: { grammar: 'botanical-sprig', radius: 'soft', strokeWidth: 1.2, radiusPx: 14 },
    motion: { personality: 'organic', tempo: 0.8 },
    atmosphere: { style: 'warm-glow', intensity: 0.35 },
    sonic: { timbre: 'acoustic-warm', gain: 0.4 },
  },
  'hard-scifi-orbital': {
    palette: { hue: 75, chroma: 0.14, warmth: -0.4, secondaryHue: 218, contrastMode: 'balanced' },
    typography: {
      display: 'sans-condensed',
      prose: 'sans-clean',
      diegetic: 'mono-terminal',
      tracking: 'wide',
    },
    surface: { material: 'alloy-grid', grainIntensity: 0.4 },
    ornament: { grammar: 'orbital-crosshair', radius: 'sharp', strokeWidth: 1.5, radiusPx: 2 },
    motion: { personality: 'mechanical', tempo: 1.1 },
    atmosphere: { style: 'subtle-vignette', intensity: 0.3 },
    sonic: { timbre: 'synth-cold', gain: 0.5 },
  },
  'wasteland-salvage': {
    palette: { hue: 48, chroma: 0.14, warmth: 0.4, secondaryHue: 132, contrastMode: 'balanced' },
    typography: {
      display: 'sans-condensed',
      prose: 'sans-clean',
      diegetic: 'mono-terminal',
      tracking: 'wide',
    },
    surface: { material: 'salvage-grit', grainIntensity: 0.6 },
    ornament: { grammar: 'rivet-stencil', radius: 'sharp', strokeWidth: 2, radiusPx: 3 },
    motion: { personality: 'mechanical', tempo: 0.95 },
    atmosphere: { style: 'ink-edge', intensity: 0.4 },
    sonic: { timbre: 'mechanical-click', gain: 0.55 },
  },
  'dark-academia': {
    palette: { hue: 80, chroma: 0.11, warmth: 0.5, secondaryHue: 8, contrastMode: 'balanced' },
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
  'contemporary-romance': {
    palette: { hue: 6, chroma: 0.12, warmth: 0.2, secondaryHue: 278, contrastMode: 'balanced' },
    typography: {
      display: 'serif-antique',
      prose: 'sans-clean',
      diegetic: 'sans-clean',
      tracking: 'normal',
    },
    surface: { material: 'satin-matte', grainIntensity: 0.3 },
    ornament: { grammar: 'soft-editorial', radius: 'soft', strokeWidth: 1.1, radiusPx: 18 },
    motion: { personality: 'organic', tempo: 1 },
    atmosphere: { style: 'warm-glow', intensity: 0.25 },
    sonic: { timbre: 'acoustic-warm', gain: 0.4 },
  },
  'mythic-illuminated': {
    palette: { hue: 84, chroma: 0.13, warmth: 0.3, secondaryHue: 22, contrastMode: 'balanced' },
    typography: {
      display: 'serif-classical',
      prose: 'serif-antique',
      diegetic: 'serif-classical',
      tracking: 'wide',
    },
    surface: { material: 'laid-vellum', grainIntensity: 0.5 },
    ornament: { grammar: 'illuminated-knot', radius: 'sharp', strokeWidth: 1.3, radiusPx: 4 },
    motion: { personality: 'cinematic', tempo: 0.75 },
    atmosphere: { style: 'warm-glow', intensity: 0.45 },
    sonic: { timbre: 'ethereal', gain: 0.45 },
  },
};
