// audio-bed visual strip treatments (OVERHAUL-07B), derived from the scene so the cues stop looking
// identical: a `waveform` bar for weather / room tone, a `tape-deck` badge for vinyl and bar hum.
// Bars animate on high only (CSS, scoped to data-tier); lite and reduced stay static.
import { cls, el, svgEl } from '../shared/dom-safe.ts';

export type StripKind = 'waveform' | 'tape-deck';

const TAPE = new Set(['vinyl-crackle', 'barroom-hum']);
const ID = 'audio-bed';

/** Treatment for a scene id; unknown scenes get the waveform. */
export const stripKind = (scene: string): StripKind => (TAPE.has(scene) ? 'tape-deck' : 'waveform');

const HEIGHTS: Record<string, readonly number[]> = {
  'rain-tin': [3, 9, 5, 11, 4, 10, 6, 8],
  'ocean-surf': [4, 7, 10, 12, 10, 7, 4, 3],
  'forest-wind': [6, 5, 8, 5, 9, 4, 7, 5],
  'starship-bridge': [5, 5, 6, 5, 5, 6, 5, 5],
};

function waveform(scene: string): HTMLElement {
  const hs = HEIGHTS[scene] ?? HEIGHTS['rain-tin']!;
  const bars = hs.map((h, i) => {
    const b = el('i', { class: cls(ID, 'bar') });
    b.style.height = `${h}px`;
    b.style.setProperty('--i', String(i));
    return b;
  });
  return el('span', { class: cls(ID, 'strip'), 'data-strip': 'waveform' }, ...bars);
}

const reel = (cx: number): SVGElement =>
  svgEl(
    'g',
    { class: cls(ID, 'reel') },
    svgEl('circle', { cx, cy: 8, r: 6 }),
    svgEl('circle', { cx, cy: 8, r: 1.6 }),
    svgEl('line', { x1: cx, y1: 3, x2: cx, y2: 6.4 }),
    svgEl('line', { x1: cx - 4.3, y1: 10.5, x2: cx - 1.4, y2: 8.8 }),
    svgEl('line', { x1: cx + 4.3, y1: 10.5, x2: cx + 1.4, y2: 8.8 }),
  );

function tapeDeck(): HTMLElement {
  const svg = svgEl(
    'svg',
    {
      class: cls(ID, 'tape'),
      viewBox: '0 0 48 16',
      width: 48,
      height: 16,
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 1.2,
      'aria-hidden': 'true',
      focusable: 'false',
    },
    svgEl('rect', { x: 0.6, y: 0.6, width: 46.8, height: 14.8, rx: 2.4 }),
    reel(12),
    reel(36),
    svgEl('rect', { x: 19, y: 5.5, width: 10, height: 5, rx: 1 }),
  );
  return el('span', { class: cls(ID, 'strip'), 'data-strip': 'tape-deck' }, svg);
}

export function buildStrip(scene: string): HTMLElement {
  return stripKind(scene) === 'tape-deck' ? tapeDeck() : waveform(scene);
}
