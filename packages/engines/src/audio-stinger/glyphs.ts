// audio-stinger acoustic glyph (OVERHAUL-07B): a small centred drawing between the hairline rules,
// one per foley, built from plain SVG lines and paths (no font glyphs, so nothing can render as tofu).
import { svgEl } from '../shared/dom-safe.ts';

type Mk = () => SVGElement[];
const line = (x1: number, y1: number, x2: number, y2: number): SVGElement =>
  svgEl('line', { x1, y1, x2, y2 });
const poly = (points: string): SVGElement => svgEl('polyline', { points });

const GLYPHS: Record<string, Mk> = {
  unsheathe: () => [line(6, 14, 34, 3), line(10, 6, 16, 12), line(5, 15, 9, 11)],
  thunder: () => [poly('24,1 14,9 21,9 15,15'), poly('30,5 26,9 30,9')],
  'level-chord': () => [poly('4,14 12,14 12,10 20,10 20,6 28,6 28,2 36,2')],
  'revolver-click': () => [
    svgEl('circle', { cx: 20, cy: 8, r: 6.5 }),
    svgEl('circle', { cx: 20, cy: 8, r: 1.4 }),
    ...[0, 60, 120, 180, 240, 300].map((a) =>
      svgEl('circle', {
        cx: (20 + Math.cos((a * Math.PI) / 180) * 3.8).toFixed(1),
        cy: (8 + Math.sin((a * Math.PI) / 180) * 3.8).toFixed(1),
        r: 0.7,
      }),
    ),
  ],
  'typewriter-bell': () => [
    svgEl('path', { d: 'M13 12 Q13 3 20 3 Q27 3 27 12 Z' }),
    line(10, 12, 30, 12),
    svgEl('circle', { cx: 20, cy: 14.4, r: 1 }),
  ],
  heartbeat: () => [poly('2,8 12,8 15,3 19,14 23,5 26,8 38,8')],
  'radio-static': () =>
    [3, 7, 4, 10, 2, 8, 5, 11, 3, 6].map((h, i) =>
      line(4 + i * 3.6, 8 - h / 2, 4 + i * 3.6, 8 + h / 2),
    ),
};
const FALLBACK: Mk = () => [poly('20,2 26,8 20,14 14,8 20,2')];

export function glyph(foley: string): SVGSVGElement {
  return svgEl(
    'svg',
    {
      class: 'kn-e-audio-stinger__glyph',
      'data-glyph': foley in GLYPHS ? foley : 'default',
      viewBox: '0 0 40 16',
      width: 40,
      height: 16,
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 1.4,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
      focusable: 'false',
    },
    ...(GLYPHS[foley] ?? FALLBACK)(),
  );
}
