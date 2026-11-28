// Core Studio (6): the OVERHAUL-03 starters recalibrated to the OVERHAUL-04B matrix (palette,
// typography triad, ornament, surface and calibrated radius); motion / atmosphere / sonic kept.
import type { BookVisualDna } from './types.ts';

export const CORE_IDS = [
  'noir-rain',
  'holographic-system',
  'antique-parchment',
  'classified-dossier',
  'editorial-minimal',
  'celestial-ink',
] as const;

export type CoreDnaId = (typeof CORE_IDS)[number];

export const CORE_NAMES: Record<CoreDnaId, string> = {
  'noir-rain': 'Noir Rain',
  'holographic-system': 'Holographic System',
  'antique-parchment': 'Antique Parchment',
  'classified-dossier': 'Classified Dossier',
  'editorial-minimal': 'Editorial Minimal',
  'celestial-ink': 'Celestial Ink',
};

export const CORE_DNA: Record<CoreDnaId, BookVisualDna> = {
  'noir-rain': {
    palette: { hue: 182, chroma: 0.13, warmth: -0.2, secondaryHue: 68, contrastMode: 'balanced' },
    typography: {
      display: 'serif-editorial',
      prose: 'serif-editorial',
      diegetic: 'mono-terminal',
      tracking: 'wide',
    },
    surface: { material: 'crt-glass', grainIntensity: 0.35 },
    ornament: { grammar: 'cyber-brackets', radius: 'sharp', strokeWidth: 1.5, radiusPx: 3 },
    motion: { personality: 'cinematic', tempo: 0.9 },
    atmosphere: { style: 'scanline-mist', intensity: 0.4 },
    sonic: { timbre: 'synth-cold', gain: 0.5 },
  },
  'holographic-system': {
    palette: { hue: 252, chroma: 0.16, warmth: -0.4, secondaryHue: 295, contrastMode: 'balanced' },
    typography: {
      display: 'sans-clean',
      prose: 'sans-clean',
      diegetic: 'mono-terminal',
      tracking: 'wide',
    },
    surface: { material: 'brushed-metal', grainIntensity: 0.25 },
    ornament: { grammar: 'chamfer-tech', radius: 'sharp', strokeWidth: 1, radiusPx: 2 },
    motion: { personality: 'crisp', tempo: 1.3 },
    atmosphere: { style: 'subtle-vignette', intensity: 0.3 },
    sonic: { timbre: 'ethereal', gain: 0.45 },
  },
  'antique-parchment': {
    palette: { hue: 78, chroma: 0.12, warmth: 0.7, secondaryHue: 12, contrastMode: 'balanced' },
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
  'classified-dossier': {
    palette: { hue: 28, chroma: 0.14, warmth: 0.3, secondaryHue: 118, contrastMode: 'high' },
    typography: {
      display: 'sans-condensed',
      prose: 'mono-typewriter',
      diegetic: 'mono-typewriter',
      tracking: 'normal',
    },
    surface: { material: 'newsprint', grainIntensity: 0.45 },
    ornament: { grammar: 'dossier-stamp', radius: 'sharp', strokeWidth: 2, radiusPx: 1 },
    motion: { personality: 'mechanical', tempo: 1 },
    atmosphere: { style: 'ink-edge', intensity: 0.35 },
    sonic: { timbre: 'mechanical-click', gain: 0.55 },
  },
  'editorial-minimal': {
    palette: { hue: 235, chroma: 0.04, warmth: 0.1, secondaryHue: 45, contrastMode: 'balanced' },
    typography: {
      display: 'serif-editorial',
      prose: 'serif-editorial',
      diegetic: 'mono-terminal',
      tracking: 'tight',
    },
    surface: { material: 'paper-grain', grainIntensity: 0.15 },
    ornament: { grammar: 'minimal', radius: 'sharp', strokeWidth: 1, radiusPx: 3 },
    motion: { personality: 'crisp', tempo: 1 },
    atmosphere: { style: 'none', intensity: 0 },
    sonic: { timbre: 'silent', gain: 0 },
  },
  'celestial-ink': {
    palette: { hue: 272, chroma: 0.14, warmth: -0.2, secondaryHue: 82, contrastMode: 'balanced' },
    typography: {
      display: 'serif-antique',
      prose: 'serif-editorial',
      diegetic: 'mono-terminal',
      tracking: 'wide',
    },
    surface: { material: 'paper-grain', grainIntensity: 0.3 },
    ornament: { grammar: 'rune-notch', radius: 'sharp', strokeWidth: 1.25, radiusPx: 4 },
    motion: { personality: 'organic', tempo: 0.7 },
    atmosphere: { style: 'subtle-vignette', intensity: 0.5 },
    sonic: { timbre: 'ethereal', gain: 0.4 },
  },
};
