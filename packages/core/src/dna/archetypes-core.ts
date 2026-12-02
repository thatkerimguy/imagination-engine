// Core Studio (4): clean editorial paper grounds decoupled from vivid accents (OVERHAUL-07C-2).
import type { BookVisualDna } from './types.ts';

export const CORE_IDS = [
  'editorial-minimal',
  'noir-rain',
  'holographic-system',
  'classified-dossier',
] as const;

export type CoreDnaId = (typeof CORE_IDS)[number];

export const CORE_NAMES: Record<CoreDnaId, string> = {
  'editorial-minimal': 'Clean Print',
  'noir-rain': 'Noir Slate',
  'holographic-system': 'System HUD',
  'classified-dossier': 'Case File',
};

export const CORE_DNA: Record<CoreDnaId, BookVisualDna> = {
  'editorial-minimal': {
    palette: { hue: 235, chroma: 0, warmth: 0, secondaryHue: 45, contrastMode: 'balanced' },
    ground: { paperStock: 'ivory', darkLightnessFloor: 0.165 },
    accent: { hue: 235, chroma: 0.02, secondaryHue: 45 },
    felt: 'slate',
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
  'noir-rain': {
    palette: { hue: 186, chroma: 0.03, warmth: -0.2, secondaryHue: 68, contrastMode: 'balanced' },
    ground: { paperStock: 'slate', darkLightnessFloor: 0.155 },
    accent: { hue: 186, chroma: 0.13, secondaryHue: 68 },
    felt: 'slate',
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
    palette: { hue: 252, chroma: 0.035, warmth: -0.3, secondaryHue: 295, contrastMode: 'balanced' },
    ground: { paperStock: 'cool-bond', darkLightnessFloor: 0.16 },
    accent: { hue: 252, chroma: 0.16, secondaryHue: 295 },
    felt: 'slate',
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
  'classified-dossier': {
    palette: { hue: 28, chroma: 0.03, warmth: 0.3, secondaryHue: 88, contrastMode: 'high' },
    ground: { paperStock: 'manila', darkLightnessFloor: 0.15 },
    accent: { hue: 28, chroma: 0.14, secondaryHue: 88 },
    felt: 'walnut',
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
};
