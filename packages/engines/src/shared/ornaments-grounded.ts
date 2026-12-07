// OVERHAUL-04B grounded print ornaments (folio colophon, postmark, clinical ruler, surveyor
// compass, broken hairline, catalog punch): asymmetric / centred motifs anchored to card edges via
// nested <svg x="0|50%|100%"> so nothing stretches. Pure createElementNS, zero innerHTML.
import type { OrnamentGrammar } from '@kn/core/dna';
import { svgEl } from './dom-safe.ts';
import { ACC, SEC, STR, v } from './ornaments-recipes.ts';

/** Edge-anchored grounded ornaments (asymmetric / centred print motifs). */
export function mountSpecialOrnament(svg: SVGSVGElement, grammar: OrnamentGrammar): boolean {
  const anchor = (x: string, y: string, sx: number, sy: number, node: SVGElement): void => {
    const sub = svgEl('svg', { x, y, width: '1', height: '1', overflow: 'visible' });
    const inner = svgEl('g', { transform: `scale(${sx},${sy})` });
    inner.appendChild(node);
    sub.appendChild(inner);
    svg.appendChild(sub);
  };
  switch (grammar) {
    case 'folio-colophon':
      anchor(
        '50%',
        '0%',
        1,
        1,
        v('polygon', { points: '0,-3.5 3.5,0 0,3.5 -3.5,0', fill: ACC, stroke: 'none' }),
      );
      return true;
    case 'stationery-postmark':
      anchor(
        '100%',
        '100%',
        -1,
        -1,
        v(
          'g',
          { opacity: '0.38' },
          v('circle', {
            cx: '14',
            cy: '14',
            r: '7',
            fill: 'none',
            stroke: ACC,
            'stroke-width': '0.9',
            'stroke-dasharray': '2 1.5',
          }),
          v('path', {
            d: 'M 23 11 Q 27 9 31 11 T 39 11 M 23 15 Q 27 13 31 15 T 39 15',
            fill: 'none',
            stroke: SEC,
            'stroke-width': '0.9',
          }),
        ),
      );
      return true;
    case 'clinical-ruler': {
      const ruler = svgEl('g', { opacity: '0.58' });
      for (let x = 10; x <= 74; x += 8) {
        ruler.appendChild(
          v('line', {
            x1: String(x),
            y1: '0',
            x2: String(x),
            y2: x % 16 === 0 ? '7' : '4',
            stroke: ACC,
            'stroke-width': '1',
          }),
        );
      }
      anchor('0%', '0%', 1, 1, ruler);
      anchor(
        '50%',
        '0%',
        1,
        1,
        v('rect', {
          x: '-24',
          y: '0',
          width: '48',
          height: '4',
          rx: '2',
          fill: ACC,
          stroke: 'none',
          opacity: '0.8',
        }),
      );
      return true;
    }
    case 'surveyor-compass':
      anchor(
        '100%',
        '0%',
        -1,
        1,
        v(
          'g',
          { opacity: '0.62' },
          v('path', { d: 'M 8 10 L 16 10 M 12 6 L 12 14', stroke: ACC, 'stroke-width': '1.1' }),
          v('circle', {
            cx: '12',
            cy: '10',
            r: '3.2',
            fill: 'none',
            stroke: SEC,
            'stroke-width': '0.9',
          }),
        ),
      );
      return true;
    case 'broken-hairline':
      anchor(
        '18%',
        '0%',
        1,
        1,
        v('line', { x1: '0', y1: '0', x2: '0', y2: '4', stroke: ACC, 'stroke-width': '1.2' }),
      );
      anchor(
        '82%',
        '100%',
        1,
        -1,
        v('line', { x1: '0', y1: '0', x2: '0', y2: '4', stroke: SEC, 'stroke-width': '1.2' }),
      );
      return true;
    case 'catalog-punch':
      svg.appendChild(
        v('line', {
          x1: '0',
          y1: '9',
          x2: '100%',
          y2: '9',
          stroke: ACC,
          'stroke-width': '1',
          opacity: '0.45',
        }),
      );
      anchor(
        '50%',
        '100%',
        1,
        -1,
        v('circle', {
          cx: '0',
          cy: '14',
          r: '5',
          fill: 'none',
          stroke: STR,
          'stroke-width': '1',
          opacity: '0.5',
        }),
      );
      return true;
    default:
      return false;
  }
}
