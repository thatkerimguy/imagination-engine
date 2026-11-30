// Grounded & Literary (8, OVERHAUL-04B batch 3): calibrated palette DNA per the 04B matrix.
import type { BookVisualDna } from './types.ts';

export const GROUNDED_IDS = [
  'literary-folio',
  'sunlit-epistolary',
  'broadsheet-press',
  'clinical-chart',
  'heirloom-chronicle',
  'field-journal',
  'domestic-tension',
  'campus-archive',
] as const;

export type GroundedDnaId = (typeof GROUNDED_IDS)[number];

export const GROUNDED_NAMES: Record<GroundedDnaId, string> = {
  'literary-folio': 'Literary',
  'sunlit-epistolary': 'Stationery',
  'broadsheet-press': 'Broadsheet',
  'clinical-chart': 'Clinical',
  'heirloom-chronicle': 'Chronicle',
  'field-journal': 'Field Notes',
  'domestic-tension': 'Quiet Room',
  'campus-archive': 'Library Card',
};

export const GROUNDED_DNA: Record<GroundedDnaId, BookVisualDna> = {
  'literary-folio': {
    palette: { hue: 205, chroma: 0.05, warmth: 0.5, secondaryHue: 28, contrastMode: 'balanced' },
    typography: {
      display: 'serif-antique',
      prose: 'serif-editorial',
      diegetic: 'mono-terminal',
      tracking: 'normal',
    },
    surface: { material: 'paper-grain', grainIntensity: 0.3 },
    ornament: { grammar: 'folio-colophon', radius: 'sharp', strokeWidth: 1.25, radiusPx: 2 },
    motion: { personality: 'crisp', tempo: 0.9 },
    atmosphere: { style: 'none', intensity: 0 },
    sonic: { timbre: 'acoustic-warm', gain: 0.35 },
  },
  'sunlit-epistolary': {
    palette: { hue: 42, chroma: 0.1, warmth: 0.4, secondaryHue: 28, contrastMode: 'balanced' },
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
  'broadsheet-press': {
    palette: { hue: 60, chroma: 0.03, warmth: -0.2, secondaryHue: 244, contrastMode: 'balanced' },
    typography: {
      display: 'serif-antique',
      prose: 'serif-editorial',
      diegetic: 'mono-typewriter',
      tracking: 'tight',
    },
    surface: { material: 'newsprint', grainIntensity: 0.4 },
    ornament: { grammar: 'broadsheet-crop', radius: 'sharp', strokeWidth: 1.1, radiusPx: 1 },
    motion: { personality: 'mechanical', tempo: 1 },
    atmosphere: { style: 'ink-edge', intensity: 0.25 },
    sonic: { timbre: 'mechanical-click', gain: 0.45 },
  },
  'clinical-chart': {
    palette: { hue: 172, chroma: 0.07, warmth: -0.7, secondaryHue: 242, contrastMode: 'balanced' },
    typography: {
      display: 'sans-clean',
      prose: 'sans-clean',
      diegetic: 'mono-terminal',
      tracking: 'normal',
    },
    surface: { material: 'clinical-grid', grainIntensity: 0.35 },
    ornament: { grammar: 'clinical-ruler', radius: 'sharp', strokeWidth: 1, radiusPx: 4 },
    motion: { personality: 'crisp', tempo: 1.1 },
    atmosphere: { style: 'none', intensity: 0 },
    sonic: { timbre: 'synth-cold', gain: 0.35 },
  },
  'heirloom-chronicle': {
    palette: { hue: 10, chroma: 0.1, warmth: 0.6, secondaryHue: 78, contrastMode: 'balanced' },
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
  'field-journal': {
    palette: { hue: 114, chroma: 0.1, warmth: 0.3, secondaryHue: 238, contrastMode: 'balanced' },
    typography: {
      display: 'serif-slab',
      prose: 'serif-literary',
      diegetic: 'mono-terminal',
      tracking: 'normal',
    },
    surface: { material: 'topo-canvas', grainIntensity: 0.45 },
    ornament: { grammar: 'surveyor-compass', radius: 'sharp', strokeWidth: 1.1, radiusPx: 4 },
    motion: { personality: 'organic', tempo: 0.9 },
    atmosphere: { style: 'subtle-vignette', intensity: 0.25 },
    sonic: { timbre: 'acoustic-warm', gain: 0.4 },
  },
  'domestic-tension': {
    palette: { hue: 292, chroma: 0.045, warmth: 0.3, secondaryHue: 38, contrastMode: 'balanced' },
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
  'campus-archive': {
    palette: { hue: 246, chroma: 0.085, warmth: -0.2, secondaryHue: 25, contrastMode: 'balanced' },
    typography: {
      display: 'serif-antique',
      prose: 'serif-literary',
      diegetic: 'mono-typewriter',
      tracking: 'normal',
    },
    surface: { material: 'ruled-index', grainIntensity: 0.45 },
    ornament: { grammar: 'catalog-punch', radius: 'sharp', strokeWidth: 1, radiusPx: 2 },
    motion: { personality: 'crisp', tempo: 0.9 },
    atmosphere: { style: 'subtle-vignette', intensity: 0.2 },
    sonic: { timbre: 'mechanical-click', gain: 0.35 },
  },
};
