// Grounded & Literary (4, OVERHAUL-07C-2): clean paper stocks decoupled from accents.
import type { BookVisualDna } from './types.ts';

export const GROUNDED_IDS = [
  'sunlit-epistolary',
  'cozy-botanical',
  'heirloom-chronicle',
  'domestic-tension',
] as const;

export type GroundedDnaId = (typeof GROUNDED_IDS)[number];

export const GROUNDED_NAMES: Record<GroundedDnaId, string> = {
  'sunlit-epistolary': 'Stationery',
  'cozy-botanical': 'Herbarium',
  'heirloom-chronicle': 'Chronicle',
  'domestic-tension': 'Quiet Room',
};

export const GROUNDED_DNA: Record<GroundedDnaId, BookVisualDna> = {
  'sunlit-epistolary': {
    palette: { hue: 36, chroma: 0.03, warmth: 0.4, secondaryHue: 20, contrastMode: 'balanced' },
    ground: { paperStock: 'cream', darkLightnessFloor: 0.175 },
    accent: { hue: 36, chroma: 0.12, secondaryHue: 20 },
    felt: 'walnut',
    typography: {
      display: 'serif-literary',
      prose: 'serif-literary',
      diegetic: 'mono-terminal',
      tracking: 'normal',
    },
    surface: { material: 'linen', grainIntensity: 0.35 },
    ornament: { grammar: 'stationery-postmark', radius: 'soft', strokeWidth: 1, radiusPx: 10 },
    motion: { personality: 'organic', tempo: 0.85 },
    atmosphere: { style: 'warm-glow', intensity: 0.35 },
    sonic: { timbre: 'acoustic-warm', gain: 0.4 },
  },
  'cozy-botanical': {
    palette: { hue: 144, chroma: 0.025, warmth: 0.4, secondaryHue: 42, contrastMode: 'balanced' },
    ground: { paperStock: 'cream', darkLightnessFloor: 0.17 },
    accent: { hue: 144, chroma: 0.1, secondaryHue: 42 },
    felt: 'baize',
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
  'heirloom-chronicle': {
    palette: { hue: 12, chroma: 0.03, warmth: 0.5, secondaryHue: 78, contrastMode: 'balanced' },
    ground: { paperStock: 'vellum', darkLightnessFloor: 0.165 },
    accent: { hue: 12, chroma: 0.12, secondaryHue: 78 },
    felt: 'walnut',
    typography: {
      display: 'serif-classical',
      prose: 'serif-antique',
      diegetic: 'mono-typewriter',
      tracking: 'wide',
    },
    surface: { material: 'laid-vellum', grainIntensity: 0.5 },
    ornament: { grammar: 'heirloom-bookplate', radius: 'sharp', strokeWidth: 1, radiusPx: 2 },
    motion: { personality: 'cinematic', tempo: 0.75 },
    atmosphere: { style: 'warm-glow', intensity: 0.4 },
    sonic: { timbre: 'acoustic-warm', gain: 0.45 },
  },
  'domestic-tension': {
    palette: { hue: 288, chroma: 0.02, warmth: 0.2, secondaryHue: 44, contrastMode: 'balanced' },
    ground: { paperStock: 'newsprint', darkLightnessFloor: 0.16 },
    accent: { hue: 288, chroma: 0.065, secondaryHue: 44 },
    felt: 'slate',
    typography: {
      display: 'serif-antique',
      prose: 'serif-editorial',
      diegetic: 'mono-terminal',
      tracking: 'tight',
    },
    surface: { material: 'mottled-stone', grainIntensity: 0.3 },
    ornament: { grammar: 'broken-hairline', radius: 'sharp', strokeWidth: 1.4, radiusPx: 1 },
    motion: { personality: 'still', tempo: 0.8 },
    atmosphere: { style: 'ink-edge', intensity: 0.3 },
    sonic: { timbre: 'silent', gain: 0 },
  },
};
