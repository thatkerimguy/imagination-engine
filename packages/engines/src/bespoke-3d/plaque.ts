// Crisp SVG vector die faces for the felt tabletop plaque (lite tumble + settled badge), and the
// small animated flame for the brass lighter plaque. Pure createElementNS, zero innerHTML.
import { svgEl } from '../shared/dom-safe.ts';
import { PIPS } from './dice/faces.ts';
import { FINISHES, type DiceMaterial } from './dice/palette.ts';

/** Deep lacquer red for the ace pip, the way a real casino die marks its 1. */
const ACE = '#c42b2b';

/** A 44×44 (or `size`) vector die showing `value`; aria-hidden (the text badge speaks). */
export function dieSvg(value: number, material: DiceMaterial, size = 44): SVGSVGElement {
  const f = FINISHES[material];
  const svg = svgEl('svg', {
    viewBox: '0 0 44 44',
    width: String(size),
    height: String(size),
    'aria-hidden': 'true',
    focusable: 'false',
  });
  svg.append(
    svgEl('rect', { x: '1', y: '1', width: '42', height: '42', rx: '9', fill: f.body }),
    svgEl('rect', {
      x: '1.5',
      y: '1.5',
      width: '41',
      height: '41',
      rx: '8.5',
      fill: 'none',
      stroke: 'rgba(255,255,255,0.28)',
      'stroke-width': '1',
    }),
    svgEl('path', { d: 'M 6 40 H 38', stroke: 'rgba(0,0,0,0.22)', 'stroke-width': '2' }),
  );
  const ace = value === 1;
  for (const [x, y] of PIPS[value] ?? []) {
    svg.append(
      svgEl('circle', {
        cx: String(22 + x * 13),
        cy: String(22 + y * 13),
        r: ace ? '5.4' : '3.9',
        fill: ace && material !== 'casino-red' ? ACE : f.pip,
      }),
    );
  }
  return svg;
}

/** Neutral unrolled die graphic for Frame 0 (zero pips / zero pre-roll result spoiler). */
export function restingDieSvg(material: DiceMaterial, size = 40): SVGSVGElement {
  const f = FINISHES[material];
  const svg = svgEl('svg', {
    viewBox: '0 0 44 44',
    width: String(size),
    height: String(size),
    'data-unrolled': 'true',
    'aria-hidden': 'true',
    focusable: 'false',
  });
  svg.append(
    svgEl('rect', { x: '1', y: '1', width: '42', height: '42', rx: '9', fill: f.body }),
    svgEl('rect', {
      x: '1.5',
      y: '1.5',
      width: '41',
      height: '41',
      rx: '8.5',
      fill: 'none',
      stroke: 'rgba(255,255,255,0.28)',
      'stroke-width': '1',
    }),
    svgEl('path', { d: 'M 6 40 H 38', stroke: 'rgba(0,0,0,0.22)', 'stroke-width': '2' }),
    svgEl('path', {
      d: 'M 22 14 L 30 22 L 22 30 L 14 22 Z',
      fill: 'none',
      stroke: f.pip,
      'stroke-width': '2',
      'stroke-opacity': '0.45',
    }),
  );
  return svg;
}

/** Single centered brushed-brass / obsidian lighter silhouette with animated flame. */
export function lighterSvg(finish: 'brass' | 'obsidian' = 'brass'): SVGSVGElement {
  const body = finish === 'obsidian' ? '#2c2f38' : '#b8893a';
  const rim = finish === 'obsidian' ? '#565c6b' : '#e0b868';
  const svg = svgEl('svg', {
    viewBox: '0 0 44 62',
    width: '40',
    height: '56',
    class: 'kn-e-bespoke-3d__lighter',
    'aria-hidden': 'true',
    focusable: 'false',
  });
  const flame = svgEl('g', { class: 'kn-anim kn-e-bespoke-3d__flame kn-e-bespoke-3d__flame-g' });
  flame.append(
    svgEl('path', {
      d: 'M22 3 C 27 10 29 14 29 19 A 7 7 0 0 1 15 19 C 15 14 18 10 22 3 Z',
      fill: '#e8892c',
    }),
    svgEl('path', {
      d: 'M22 11 C 25 15 26 17 26 20 A 4 4 0 0 1 18 20 C 18 17 20 15 22 11 Z',
      fill: '#ffd98a',
    }),
  );
  svg.append(
    flame,
    // Hinged lid tilted open on the right.
    svgEl('path', {
      d: 'M32 30 L41 18 L43 21 L34 34 Z',
      fill: body,
      stroke: rim,
      'stroke-width': '1',
    }),
    // Perforated wind chimney.
    svgEl('rect', { x: '16', y: '23', width: '12', height: '10', rx: '2', fill: '#3a342a' }),
    svgEl('circle', { cx: '20', cy: '28', r: '1.1', fill: rim, opacity: '0.65' }),
    svgEl('circle', { cx: '24', cy: '28', r: '1.1', fill: rim, opacity: '0.65' }),
    // Beveled case body.
    svgEl('rect', {
      x: '10',
      y: '32',
      width: '24',
      height: '28',
      rx: '4',
      fill: body,
      stroke: rim,
      'stroke-width': '1.2',
    }),
    svgEl('path', { d: 'M14 35 V57', stroke: 'rgba(255,255,255,0.28)', 'stroke-width': '1.5' }),
  );
  return svg;
}

/** Small teardrop flame (outer + inner core) for the brass plaque; flickers via `.kn-anim`. */
export function flameSvg(): SVGSVGElement {
  const svg = svgEl('svg', {
    viewBox: '0 0 20 28',
    width: '16',
    height: '22',
    class: 'kn-e-bespoke-3d__flame',
    'aria-hidden': 'true',
    focusable: 'false',
  });
  const g = svgEl('g', { class: 'kn-anim' });
  g.append(
    svgEl('path', {
      d: 'M10 1 C 15 9 18 14 18 19 A 8 8 0 0 1 2 19 C 2 14 6 10 10 1 Z',
      fill: '#e8892c',
    }),
    svgEl('path', {
      d: 'M10 10 C 13 15 14 17 14 20 A 4 4 0 0 1 6 20 C 6 17 8 14 10 10 Z',
      fill: '#ffd98a',
    }),
  );
  svg.append(g);
  return svg;
}
