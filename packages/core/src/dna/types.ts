// Book Visual DNA (OVERHAUL-04B: 22 archetypes, 24 ornaments, 15 surface materials): a 7-axis per-book identity so identical blueprints look different per book.
// Pure data. `resolveVisualDna` turns it into contrast-safe CSS tokens for a theme.

export const FONT_VOICES = [
  'serif-editorial',
  'serif-antique',
  'serif-literary',
  'serif-slab',
  'serif-classical',
  'sans-clean',
  'sans-condensed',
  'mono-terminal',
  'mono-typewriter',
] as const;
export const TRACKINGS = ['tight', 'normal', 'wide'] as const;
export const SURFACE_MATERIALS = [
  'clean',
  'paper-grain',
  'parchment',
  'crt-glass',
  'brushed-metal',
  'linen',
  'newsprint',
  'mottled-stone',
  'xuan-paper',
  'alloy-grid',
  'salvage-grit',
  'satin-matte',
  'laid-vellum',
  'clinical-grid',
  'topo-canvas',
  'ruled-index',
] as const;
export const ORNAMENT_GRAMMARS = [
  'minimal',
  'cyber-brackets',
  'deco-corners',
  'parchment-filigree',
  'dossier-stamp',
  'rune-notch',
  'torn-edge',
  'chamfer-tech',
  // Speculative & Genre (OVERHAUL-04B batch 2)
  'occult-double',
  'seal-fret',
  'botanical-sprig',
  'orbital-crosshair',
  'rivet-stencil',
  'bookplate-diamond',
  'soft-editorial',
  'illuminated-knot',
  // Grounded & Literary (OVERHAUL-04B batch 3)
  'folio-colophon',
  'stationery-postmark',
  'broadsheet-crop',
  'clinical-ruler',
  'heirloom-bookplate',
  'surveyor-compass',
  'broken-hairline',
  'catalog-punch',
] as const;
/** Studio grouping for the 22 starter archetypes. */
export const DNA_CATEGORIES = ['core', 'genre', 'grounded'] as const;
export const RADII = ['sharp', 'soft', 'pill'] as const;
export const MOTION_PERSONALITIES = [
  'crisp',
  'mechanical',
  'organic',
  'cinematic',
  'still',
] as const;
export const ATMOSPHERES = [
  'none',
  'subtle-vignette',
  'scanline-mist',
  'warm-glow',
  'ink-edge',
] as const;
export const SONIC_TIMBRES = [
  'silent',
  'synth-cold',
  'acoustic-warm',
  'mechanical-click',
  'ethereal',
] as const;
export const FELT_SURFACES = ['baize', 'slate', 'walnut'] as const;

export type FontVoice = (typeof FONT_VOICES)[number];
/** Alias used by the OVERHAUL-04B design-system brief. */
export type TypographyVoice = FontVoice;
export type DnaCategory = (typeof DNA_CATEGORIES)[number];
export type Tracking = (typeof TRACKINGS)[number];
export type SurfaceMaterial = (typeof SURFACE_MATERIALS)[number];
export type OrnamentGrammar = (typeof ORNAMENT_GRAMMARS)[number];
export type Radius = (typeof RADII)[number];
export type MotionPersonality = (typeof MOTION_PERSONALITIES)[number];
export type AtmosphereStyle = (typeof ATMOSPHERES)[number];
export type SonicTimbre = (typeof SONIC_TIMBRES)[number];
export type FeltSurface = (typeof FELT_SURFACES)[number];
export type DnaTheme = 'dark' | 'light';

/** Decoupled paper ground: paper stock identity + calibrated dark lightness floor. */
export interface DnaGround {
  paperStock: string;
  darkLightnessFloor: number;
}

/** Decoupled ink/UI accent independent of the paper ground tint. */
export interface DnaAccent {
  hue: number;
  chroma: number;
  secondaryHue?: number;
}

export interface BookVisualDna {
  /** Hues in degrees (0-360), chroma in OKLCH units (0-0.37), warmth -1 (cool) .. 1 (warm). */
  palette: {
    hue: number;
    chroma: number;
    warmth: number;
    secondaryHue: number;
    contrastMode: 'balanced' | 'high';
  };
  /** Optional decoupled ground, accent and felt tokens (locked v1.0 DNA contract). */
  ground?: DnaGround;
  accent?: DnaAccent;
  felt?: FeltSurface;
  typography: { display: FontVoice; prose: FontVoice; diegetic: FontVoice; tracking: Tracking };
  /** grainIntensity 0..1. */
  surface: { material: SurfaceMaterial; grainIntensity: number };
  /**
   * strokeWidth in CSS px (0.5..4). `radiusPx` (0..24), when present, is the calibrated corner
   * radius and wins over the coarse `radius` step (the Writer drops it when a step is picked).
   */
  ornament: { grammar: OrnamentGrammar; radius: Radius; strokeWidth: number; radiusPx?: number };
  /** tempo multiplier 0.5 (slow) .. 2 (fast). */
  motion: { personality: MotionPersonality; tempo: number };
  /** intensity 0..1. */
  atmosphere: { style: AtmosphereStyle; intensity: number };
  /** gain 0..1. */
  sonic: { timbre: SonicTimbre; gain: number };
}

export const DNA_COLOR_TOKENS = [
  '--dna-bg',
  '--dna-surface',
  '--dna-surface-alt',
  '--dna-ink',
  '--dna-muted',
  '--dna-accent',
  '--dna-accent-2',
  '--dna-border',
  '--dna-warn',
  '--dna-ok',
] as const;

export type DnaColorToken = (typeof DNA_COLOR_TOKENS)[number];

/** Output of `resolveVisualDna`: hex colours plus the non-colour axes, ready for CSS. */
export interface ResolvedVisualDna {
  theme: DnaTheme;
  colors: Record<DnaColorToken, string>;
  /** Every CSS custom property to set on the reading root (colours, fonts, shape, motion). */
  tokens: Record<string, string>;
  surface: BookVisualDna['surface'];
  ornament: BookVisualDna['ornament'];
  motion: BookVisualDna['motion'];
  atmosphere: BookVisualDna['atmosphere'];
  sonic: BookVisualDna['sonic'];
}
