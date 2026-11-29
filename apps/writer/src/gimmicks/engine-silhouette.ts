// Pure geometric silhouettes per gimmick engine for the Cue Picker rows: a few rectangles in unit
// coordinates (x, y, w, h in 0..1), a tone and a roundness flag. Data only, so a card is a handful
// of plain Views and lists stay at 60 fps (no WebView, no SVG, no animation).
export type Tone = 'accent' | 'ink' | 'faint';
export type Rect = readonly [x: number, y: number, w: number, h: number, tone: Tone, round?: 1];

const wave = (heights: readonly number[]): Rect[] =>
  heights.map((h, i) => [0.08 + i * 0.125, 0.5 - h / 2, 0.07, h, i === 3 ? 'accent' : 'ink', 1]);

const SILHOUETTES: Readonly<Record<string, readonly Rect[]>> = {
  'frame-hud': [
    [0.08, 0.1, 0.84, 0.2, 'accent'],
    [0.08, 0.4, 0.6, 0.08, 'ink', 1],
    [0.08, 0.56, 0.84, 0.08, 'faint', 1],
    [0.08, 0.72, 0.5, 0.08, 'faint', 1],
  ],
  'artifact-doc': [
    [0.18, 0.06, 0.64, 0.88, 'faint'],
    [0.62, 0.06, 0.2, 0.2, 'accent'],
    [0.28, 0.4, 0.44, 0.07, 'ink', 1],
    [0.28, 0.56, 0.44, 0.07, 'ink', 1],
    [0.28, 0.72, 0.3, 0.07, 'ink', 1],
  ],
  'tactile-reveal': [
    [0.08, 0.16, 0.36, 0.16, 'accent'],
    [0.08, 0.3, 0.84, 0.6, 'faint'],
    [0.08, 0.46, 0.84, 0.44, 'accent'],
  ],
  'chat-thread': [
    [0.08, 0.12, 0.55, 0.2, 'faint', 1],
    [0.37, 0.4, 0.55, 0.2, 'accent', 1],
    [0.08, 0.68, 0.45, 0.2, 'faint', 1],
  ],
  'telemetry-meter': [
    [0.12, 0.5, 0.14, 0.4, 'faint', 1],
    [0.32, 0.3, 0.14, 0.6, 'ink', 1],
    [0.52, 0.12, 0.14, 0.78, 'accent', 1],
    [0.72, 0.4, 0.14, 0.5, 'ink', 1],
  ],
  'audio-bed': wave([0.3, 0.5, 0.8, 0.6, 0.9, 0.5, 0.3]),
  'audio-stinger': wave([0.15, 0.15, 0.3, 0.95, 0.4, 0.2, 0.15]),
  'text-alchemy': [
    [0.1, 0.18, 0.8, 0.08, 'faint', 1],
    [0.1, 0.4, 0.5, 0.12, 'accent'],
    [0.64, 0.42, 0.26, 0.08, 'ink', 1],
    [0.1, 0.62, 0.8, 0.08, 'faint', 1],
    [0.1, 0.8, 0.4, 0.08, 'faint', 1],
  ],
  'kinetic-prose': [
    [0.1, 0.2, 0.5, 0.08, 'accent', 1],
    [0.25, 0.4, 0.6, 0.08, 'ink', 1],
    [0.4, 0.6, 0.5, 0.08, 'faint', 1],
    [0.1, 0.8, 0.3, 0.08, 'faint', 1],
  ],
  'margin-note': [
    [0.1, 0.15, 0.5, 0.07, 'faint', 1],
    [0.1, 0.32, 0.5, 0.07, 'faint', 1],
    [0.1, 0.49, 0.5, 0.07, 'faint', 1],
    [0.1, 0.66, 0.5, 0.07, 'faint', 1],
    [0.68, 0.25, 0.24, 0.4, 'accent'],
  ],
  'spatial-layout': [
    [0.08, 0.1, 0.4, 0.8, 'faint'],
    [0.54, 0.1, 0.38, 0.36, 'accent'],
    [0.54, 0.54, 0.38, 0.36, 'ink'],
  ],
  'screen-fx': [
    [0.06, 0.06, 0.88, 0.88, 'faint'],
    [0.24, 0.24, 0.52, 0.52, 'accent'],
  ],
  'particle-field': [
    [0.18, 0.2, 0.1, 0.1, 'accent', 1],
    [0.6, 0.14, 0.14, 0.14, 'ink', 1],
    [0.4, 0.46, 0.08, 0.08, 'faint', 1],
    [0.74, 0.58, 0.1, 0.1, 'accent', 1],
    [0.22, 0.7, 0.14, 0.14, 'ink', 1],
    [0.52, 0.78, 0.08, 0.08, 'faint', 1],
  ],
  'bespoke-3d': [
    [0.2, 0.32, 0.46, 0.5, 'ink'],
    [0.36, 0.14, 0.46, 0.5, 'accent'],
  ],
};

const FALLBACK: readonly Rect[] = [[0.2, 0.2, 0.6, 0.6, 'accent', 1]];

export const silhouetteFor = (engine: string): readonly Rect[] => SILHOUETTES[engine] ?? FALLBACK;
