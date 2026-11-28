// Classical (artifact) decorations for the decree layout: heraldic diamond divider + tiny wax seal.
import { svgEl } from '../shared/dom-safe.ts';

const FILL = 'fill:var(--kn-e-accent)';

/** Centred hairline-diamond-hairline divider (no brackets). */
export function diamondDivider(): SVGSVGElement {
  const ln = (x1: number, x2: number) =>
    svgEl('line', {
      x1,
      x2,
      y1: 7,
      y2: 7,
      style: 'stroke:var(--dna-border-strong);stroke-width:1',
    });
  return svgEl(
    'svg',
    {
      class: 'kn-e-frame-hud__div',
      viewBox: '0 0 200 14',
      'aria-hidden': 'true',
      focusable: 'false',
    },
    ln(0, 86),
    ln(114, 200),
    svgEl('polygon', { points: '100,1 107,7 100,13 93,7', style: FILL }),
    svgEl('polygon', {
      points: '100,4.5 103,7 100,9.5 97,7',
      style: 'fill:var(--dna-paper-bg,var(--dna-surface))',
    }),
  );
}

/** 16 px scalloped wax seal with a raised inner rim. */
export function waxSeal(): SVGSVGElement {
  const pts: string[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = i % 2 ? 7 : 8.4;
    pts.push(`${(9 + Math.cos(a) * r).toFixed(1)},${(9 + Math.sin(a) * r).toFixed(1)}`);
  }
  return svgEl(
    'svg',
    {
      class: 'kn-e-frame-hud__seal',
      viewBox: '0 0 18 18',
      'aria-hidden': 'true',
      focusable: 'false',
    },
    svgEl('polygon', { points: pts.join(' '), style: FILL }),
    svgEl('circle', {
      cx: 9,
      cy: 9,
      r: 4.4,
      style: 'fill:none;stroke:var(--dna-paper-bg,#fff);stroke-opacity:.6;stroke-width:.8',
    }),
    svgEl('polygon', {
      points: '9,6.4 11.6,9 9,11.6 6.4,9',
      style: 'fill:var(--dna-paper-bg,#fff);fill-opacity:.7',
    }),
  );
}
