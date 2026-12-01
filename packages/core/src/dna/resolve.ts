// Resolves Book Visual DNA into paired, contrast-clamped CSS tokens for a dark or light theme.
// Ink and muted text always pass WCAG ≥ 4.5:1 and APCA |Lc| ≥ 60; accents, warn and ok pass
// ≥ 3:1 and ≥ 45 — each against the page background AND both card surfaces.
import { ensureContrast, oklchToHex, type ContrastTarget, type Oklch } from './contrast.ts';
import type {
  BookVisualDna,
  DnaColorToken,
  DnaTheme,
  FeltSurface,
  FontVoice,
  MotionPersonality,
  ResolvedVisualDna,
} from './types.ts';

export const BODY_TARGET: ContrastTarget = { wcag: 4.5, apca: 60 };
export const UI_TARGET: ContrastTarget = { wcag: 3, apca: 45 };
const HIGH_BODY: ContrastTarget = { wcag: 7, apca: 75 };
const HIGH_UI: ContrastTarget = { wcag: 4.5, apca: 60 };

/** System / web-safe stacks only: zero font downloads, so the offline reader looks the same. */
export const FONT_STACKS: Record<FontVoice, string> = {
  'serif-editorial': "Charter, 'Iowan Old Style', 'Source Serif Pro', Georgia, 'Noto Serif', serif",
  'serif-antique':
    "'Palatino Linotype', Palatino, 'Book Antiqua', 'Goudy Old Style', Georgia, serif",
  'serif-literary':
    "'Cormorant Garamond', Lora, 'Crimson Pro', 'Hoefler Text', Constantia, Georgia, serif",
  'serif-slab': "Bitter, 'Roboto Slab', Rockwell, 'Sitka Text', Cambria, Georgia, serif",
  'serif-classical':
    "Cinzel, 'Trajan Pro', 'EB Garamond', 'Perpetua', 'Book Antiqua', Georgia, serif",
  'sans-clean': "Inter, 'Segoe UI', Roboto, 'Helvetica Neue', system-ui, sans-serif",
  'sans-condensed': "'Bahnschrift SemiCondensed', 'Roboto Condensed', 'Arial Narrow', sans-serif",
  'mono-terminal': "'JetBrains Mono', 'SF Mono', Consolas, 'Roboto Mono', monospace",
  'mono-typewriter': "'American Typewriter', 'Courier Prime', 'Courier New', Courier, monospace",
};

const EASE: Record<MotionPersonality, [string, number]> = {
  crisp: ['cubic-bezier(.2,.8,.2,1)', 1],
  mechanical: ['cubic-bezier(.7,0,.3,1)', 0.8],
  organic: ['cubic-bezier(.34,1.3,.64,1)', 1.25],
  cinematic: ['cubic-bezier(.16,1,.3,1)', 1.7],
  still: ['linear', 0],
};

const clampNum = (n: number, lo: number, hi: number): number =>
  Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo;
const wrapHue = (h: number): number => (((Number.isFinite(h) ? h : 0) % 360) + 360) % 360;

function lerpHue(from: number, to: number, t: number): number {
  const d = ((to - from + 540) % 360) - 180;
  return wrapHue(from + d * t);
}

const FELT_PRESETS: Record<FeltSurface, { hue: number; darkC: number; lightC: number }> = {
  baize: { hue: 152, darkC: 0.055, lightC: 0.04 },
  slate: { hue: 240, darkC: 0.028, lightC: 0.02 },
  walnut: { hue: 56, darkC: 0.04, lightC: 0.032 },
};

const PAPER_STOCK_HUE: Record<string, number> = {
  ivory: 80,
  cream: 78,
  manila: 84,
  parchment: 74,
  newsprint: 82,
  vellum: 76,
  'cool-bond': 240,
  slate: 242,
};

export function resolveVisualDna(dna: BookVisualDna, theme: DnaTheme): ResolvedVisualDna {
  const dark = theme === 'dark';
  const p = dna.palette;
  const hue = wrapHue(dna.accent?.hue ?? p.hue);
  const chroma = clampNum(dna.accent?.chroma ?? p.chroma, 0, 0.37);
  const secondaryHue = wrapHue(dna.accent?.secondaryHue ?? p.secondaryHue);
  const warmth = clampNum(p.warmth, -1, 1);
  const high = p.contrastMode === 'high';
  const body = high ? HIGH_BODY : BODY_TARGET;
  const ui = high ? HIGH_UI : UI_TARGET;
  const baseHue = wrapHue(p.hue);
  const stockHue = dna.ground ? PAPER_STOCK_HUE[dna.ground.paperStock] : undefined;
  const neutral =
    stockHue !== undefined
      ? stockHue
      : warmth >= 0
        ? lerpHue(baseHue, 70, warmth * 0.6)
        : lerpHue(baseHue, 240, -warmth * 0.6);
  const tint = Math.min(0.04, clampNum(p.chroma, 0, 0.37) * 0.18 + Math.abs(warmth) * 0.012);
  const at = (l: number, c: number, h: number): Oklch => ({ l, c, h });

  const darkFloor = dna.ground
    ? clampNum(dna.ground.darkLightnessFloor, 0.1, 0.3)
    : high
      ? 0.145
      : 0.17;
  const bgL = dark ? (dna.ground ? Math.min(0.28, darkFloor + 0.04) : high ? 0.185 : 0.21) : high ? 0.985 : 0.965;
  const bg = oklchToHex(at(bgL, tint, neutral));
  const surface = oklchToHex(at(dark ? bgL + 0.035 : 0.995, tint * 0.8, neutral));
  const surfaceAlt = oklchToHex(at(dark ? bgL + 0.08 : 0.935, tint * 1.2, neutral));
  // Archetype B paper sheets sit a touch warmer than the card; the bespoke-3d felt plaque a touch
  // deeper. Both join the contrast grounds so ink / accents stay legible on them too.
  const warmHue = lerpHue(neutral, 70, 0.3);
  const paperBg = oklchToHex(at(dark ? bgL + 0.055 : 0.985, tint * 1.1 + 0.004, warmHue));
  // OVERHAUL-05: dark felt sits +0.03 L ABOVE the card (was -0.025) so the plaque reads on dark grounds.
  const feltL = dark ? bgL + 0.065 : 0.92;
  const feltPreset = dna.felt ? FELT_PRESETS[dna.felt] : null;
  const feltBg = feltPreset
    ? oklchToHex(at(feltL, dark ? feltPreset.darkC : feltPreset.lightC, feltPreset.hue))
    : oklchToHex(at(feltL, Math.min(chroma * 0.5, 0.055), lerpHue(hue, neutral, 0.35)));
  const grounds = [bg, surface, surfaceAlt, paperBg, feltBg];
  const fit = (c: Oklch, t: ContrastTarget): string =>
    ensureContrast(c, grounds, t.wcag, t.apca, theme);

  const colors: Record<DnaColorToken, string> = {
    '--dna-bg': bg,
    '--dna-surface': surface,
    '--dna-surface-alt': surfaceAlt,
    '--dna-ink': fit(at(dark ? 0.93 : 0.24, Math.min(tint, 0.015), neutral), body),
    '--dna-muted': fit(at(dark ? 0.8 : 0.42, Math.min(tint * 1.5, 0.03), neutral), body),
    '--dna-accent': fit(at(dark ? 0.78 : 0.5, chroma, hue), ui),
    '--dna-accent-2': fit(at(dark ? 0.74 : 0.48, chroma * 0.85, secondaryHue), ui),
    '--dna-border': oklchToHex(at(dark ? 0.38 : 0.82, Math.min(chroma * 0.4, 0.05), hue)),
    // Semantic hues lean 10% toward the book's warmth-shifted neutral so badges feel native.
    '--dna-warn': fit(at(dark ? 0.8 : 0.5, 0.15, lerpHue(65, neutral, 0.1)), ui),
    '--dna-ok': fit(at(dark ? 0.8 : 0.48, 0.14, lerpHue(150, neutral, 0.1)), ui),
  };
  const border = colors['--dna-border'];
  const accent = colors['--dna-accent'];
  const accent2 = colors['--dna-accent-2'];
  const mix = (c: string, pct: number): string => `color-mix(in srgb,${c} ${pct}%,transparent)`;
  const physical: Record<string, string> = {
    '--dna-secondary': accent2,
    '--dna-border-strong': oklchToHex(at(dark ? 0.54 : 0.64, Math.min(chroma * 0.45, 0.06), hue)),
    '--dna-accent-soft': mix(accent, dark ? 16 : 12),
    '--dna-secondary-soft': mix(accent2, dark ? 16 : 12),
    '--dna-rule': mix(colors['--dna-ink'], dark ? 20 : 16),
    '--dna-recessed': dark ? 'rgba(0, 0, 0, 0.34)' : 'rgba(15, 20, 24, 0.055)',
    '--dna-specular': dark
      ? 'linear-gradient(90deg, transparent 5%, rgba(255, 255, 255, 0.22) 50%, transparent 95%)'
      : 'linear-gradient(90deg, transparent 5%, rgba(255, 255, 255, 0.85) 50%, transparent 95%)',
    '--dna-paper-bg': paperBg,
    '--dna-paper-edge': oklchToHex(at(dark ? 0.46 : 0.74, Math.min(chroma * 0.4, 0.05), warmHue)),
    '--dna-paper-line': mix(accent2, dark ? 20 : 22),
    '--dna-paper-margin': mix(accent, dark ? 34 : 38),
    '--dna-felt-bg': feltBg,
    '--dna-felt-border': mix(accent, 32),
    '--dna-brass-accent': fit(at(dark ? 0.76 : 0.52, 0.11, 78), ui),
  };
  // Redaction bars: deep ink on light; on dark a depressed obsidian strictly below the surface
  // (never a near-white highlighter) with a 1 px border and a faint censor hatch.
  const redactBg = oklchToHex(dark ? at(0.11, 0.01, hue) : at(0.2, Math.min(tint, 0.01), neutral));
  // Soft Page Harmony: a page ground tinted by the book (the reader's Aa choice wins).
  // OVERHAUL-07B: dark pages sit on a calibrated L 0.145–0.17 floor instead of crushing to
  // #000, with a small per-DNA chroma so each book's hue reads; cards stay ≥ +0.04 L above.
  const pageHue = lerpHue(neutral, hue, 0.5);
  const pageBg = oklchToHex(
    dark
      ? at(darkFloor, Math.min(chroma * 0.24, 0.03), pageHue)
      : at(0.968, Math.min(chroma * 0.17, 0.016), neutral),
  );

  const [ease, durScale] = EASE[dna.motion.personality];
  const tempo = clampNum(dna.motion.tempo, 0.5, 2);
  const tokens: Record<string, string> = {
    ...colors,
    '--dna-font-display': FONT_STACKS[dna.typography.display],
    '--dna-font-prose': FONT_STACKS[dna.typography.prose],
    '--dna-font-diegetic': FONT_STACKS[dna.typography.diegetic],
    '--dna-tracking': { tight: '-0.01em', normal: '0em', wide: '0.06em' }[dna.typography.tracking],
    '--dna-radius':
      dna.ornament.radiusPx !== undefined
        ? `${clampNum(dna.ornament.radiusPx, 0, 24)}px`
        : { sharp: '2px', soft: '10px', pill: '999px' }[dna.ornament.radius],
    '--dna-stroke': `${clampNum(dna.ornament.strokeWidth, 0.5, 4)}px`,
    '--dna-tempo': String(tempo),
    '--dna-ease': ease,
    '--dna-dur': `${Math.round((320 * durScale) / tempo)}ms`,
    '--dna-grain': String(clampNum(dna.surface.grainIntensity, 0, 1)),
    '--dna-atmos': String(clampNum(dna.atmosphere.intensity, 0, 1)),
    '--dna-redact-bg': redactBg,
    '--dna-redact-border': dark ? border : 'transparent',
    '--dna-redact-hatch': dark
      ? `repeating-linear-gradient(-45deg,color-mix(in srgb,${border} 38%,transparent) 0 1px,transparent 1px 6px)`
      : 'none',
    '--dna-page-bg': pageBg,
    '--dna-page-font': FONT_STACKS[dna.typography.prose],
    ...physical,
  };
  return {
    theme,
    colors,
    tokens,
    surface: dna.surface,
    ornament: dna.ornament,
    motion: { ...dna.motion, tempo },
    atmosphere: dna.atmosphere,
    sonic: { ...dna.sonic, gain: clampNum(dna.sonic.gain, 0, 1) },
  };
}
