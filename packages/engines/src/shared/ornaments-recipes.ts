// OVERHAUL-04B corner-motif ornament grammars (batch 2 speculative + broadsheet / bookplate);
// edge-anchored grounded print motifs live in ornaments-grounded.ts. Pure createElementNS,
// zero innerHTML. Corner motifs are drawn once top-left in a 24×24 box and mirrored by
// ornaments.ts; grounded print motifs anchor to edges via nested <svg x="0|50%|100%"> so nothing
// ever stretches at 360 dp or on a wide tablet. Colours are DNA tokens set as inline style (SVG
// presentation attributes cannot read CSS custom properties).
import type { OrnamentGrammar } from '@kn/core/dna';
import { svgEl, type Attrs, type Child } from './dom-safe.ts';

export const ACC = 'var(--kn-e-accent,var(--dna-accent))';
export const SEC = 'var(--dna-secondary,var(--dna-accent-2))';
export const STR = 'var(--dna-border-strong,var(--dna-border))';

const PAINT = new Set(['fill', 'stroke']);

/** svgEl that routes `var(...)` fill / stroke values into inline style. */
export function v<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Attrs,
  ...children: Child[]
): SVGElementTagNameMap[K] {
  const plain: Attrs = {};
  const style: string[] = [];
  for (const [k, val] of Object.entries(attrs)) {
    if (PAINT.has(k) && typeof val === 'string' && val.startsWith('var('))
      style.push(`${k}:${val}`);
    else plain[k] = val;
  }
  const node = svgEl(tag, plain, ...children);
  if (style.length) node.setAttribute('style', style.join(';'));
  return node;
}

const g = (...children: Child[]): SVGGElement => svgEl('g', {}, ...children);

/** Returns the top-left 24×24 corner motif (mirrored to 4 corners by ornaments.ts). */
export function buildCornerMotif(grammar: OrnamentGrammar): SVGGElement | null {
  switch (grammar) {
    case 'occult-double':
      return g(
        v('path', { d: 'M 1 16 L 1 1 L 16 1', fill: 'none', stroke: ACC, 'stroke-width': '1.25' }),
        v('path', {
          d: 'M 4 13 L 4 4 L 13 4',
          fill: 'none',
          stroke: SEC,
          'stroke-width': '0.9',
          opacity: '0.8',
        }),
        v('polygon', { points: '4,1 7,4 4,7 1,4', fill: ACC, stroke: 'none' }),
      );
    case 'seal-fret':
      return g(
        v('path', {
          d: 'M 1 16 L 1 1 L 16 1 M 1 10 L 6 10 L 6 6 L 10 6 L 10 1',
          fill: 'none',
          stroke: ACC,
          'stroke-width': '1.25',
        }),
        v('rect', { x: '1.5', y: '1.5', width: '3.2', height: '3.2', fill: SEC, stroke: 'none' }),
      );
    case 'botanical-sprig':
      return g(
        v('path', { d: 'M 2 16 C 2 6 6 2 16 2', fill: 'none', stroke: ACC, 'stroke-width': '1.2' }),
        v('path', {
          d: 'M 5 5 C 8 4 10 6 9 9 C 6 10 4 8 5 5 Z',
          fill: 'var(--dna-accent-soft)',
          stroke: ACC,
          'stroke-width': '1',
        }),
        v('path', {
          d: 'M 10 3 C 12 2 14 3.5 13 5.5 C 11 6 9.5 4.5 10 3 Z',
          fill: 'var(--dna-secondary-soft)',
          stroke: SEC,
          'stroke-width': '0.85',
        }),
      );
    case 'orbital-crosshair':
      return g(
        v('path', {
          d: 'M 1 16 L 1 10 L 10 1 L 16 1',
          fill: 'none',
          stroke: ACC,
          'stroke-width': '1.6',
        }),
        v('line', { x1: '18', y1: '1', x2: '23', y2: '1', stroke: SEC, 'stroke-width': '1.4' }),
        v('path', { d: 'M 9 9 L 13 9 M 11 7 L 11 11', stroke: SEC, 'stroke-width': '1' }),
      );
    case 'rivet-stencil':
      return g(
        v('path', { d: 'M 1 14 L 1 1 L 14 1', fill: 'none', stroke: ACC, 'stroke-width': '2' }),
        v('circle', { cx: '6', cy: '6', r: '1.8', fill: ACC, stroke: 'none' }),
      );
    case 'bookplate-diamond':
    case 'heirloom-bookplate':
      return g(
        v('polygon', {
          points: '8,4 12,8 8,12 4,8',
          fill: 'none',
          stroke: SEC,
          'stroke-width': '1',
        }),
        v('circle', { cx: '8', cy: '8', r: '1.4', fill: ACC, stroke: 'none' }),
      );
    case 'soft-editorial':
      return g(
        v('path', { d: 'M 2 14 C 2 6 6 2 14 2', fill: 'none', stroke: STR, 'stroke-width': '1.1' }),
        v('path', {
          d: 'M 7 4 L 7.8 6.2 L 10 7 L 7.8 7.8 L 7 10 L 6.2 7.8 L 4 7 L 6.2 6.2 Z',
          fill: ACC,
          stroke: 'none',
        }),
      );
    case 'illuminated-knot':
      return g(
        v('path', {
          d: 'M 1 16 L 1 1 L 16 1 M 4 13 L 4 4 L 13 4',
          fill: 'none',
          stroke: ACC,
          'stroke-width': '1.3',
        }),
        v('circle', {
          cx: '4',
          cy: '4',
          r: '2.2',
          fill: 'none',
          stroke: ACC,
          'stroke-width': '1.1',
        }),
        v('circle', { cx: '4', cy: '4', r: '0.9', fill: SEC, stroke: 'none' }),
      );
    case 'broadsheet-crop':
      return g(
        v('path', {
          d: 'M 1 11 L 1 1 L 11 1 M 4 4 L 8 4 M 4 4 L 4 8',
          fill: 'none',
          stroke: STR,
          'stroke-width': '1.1',
        }),
      );
    default:
      return null;
  }
}
