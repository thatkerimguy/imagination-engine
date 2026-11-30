// Cipher rune row (OVERHAUL-07B): rune-like marks drawn from straight SVG lines, never from Unicode
// rune blocks, so a missing Android font can never produce tofu boxes. Deterministic per text.
import { cls, svgEl } from '../shared/dom-safe.ts';

const COUNT = 9;
const W = 14;
/** Segment endpoints on a 10 x 16 cell: stem plus branches. */
const BRANCHES: ReadonlyArray<readonly [number, number, number, number]> = [
  [5, 2, 9, 6],
  [5, 2, 1, 6],
  [5, 8, 9, 12],
  [5, 8, 1, 12],
  [5, 5, 9, 9],
  [5, 11, 1, 7],
  [1, 14, 9, 14],
  [1, 2, 9, 2],
];

function hash(s: string): number {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

export function runeRow(seed: string): SVGSVGElement {
  let h = hash(seed || 'cipher');
  const marks: SVGElement[] = [];
  for (let i = 0; i < COUNT; i++) {
    h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
    const x = i * W + 2;
    marks.push(svgEl('line', { x1: x + 5, y1: 1, x2: x + 5, y2: 15 }));
    for (let b = 0; b < 3; b++) {
      const seg = BRANCHES[(h >>> (b * 4)) % BRANCHES.length]!;
      marks.push(svgEl('line', { x1: x + seg[0], y1: seg[1], x2: x + seg[2], y2: seg[3] }));
    }
  }
  return svgEl(
    'svg',
    {
      class: cls('text-alchemy', 'runes'),
      viewBox: `0 0 ${COUNT * W + 4} 16`,
      width: COUNT * W + 4,
      height: 16,
      fill: 'none',
      'stroke-linecap': 'round',
      'aria-hidden': 'true',
      focusable: 'false',
    },
    ...marks,
  );
}
