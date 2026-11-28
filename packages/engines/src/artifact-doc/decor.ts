// Paper-object decorations for artifact-doc: dossier folder tab + staple, diary deckle edges.
import { cls, el, svgEl } from '../shared/dom-safe.ts';

/** Protruding top-left folder tab carrying the reference number, with a tiny staple line. */
export function folderTab(ref: string): HTMLElement {
  const staple = svgEl(
    'svg',
    {
      class: cls('artifact-doc', 'staple'),
      viewBox: '0 0 14 8',
      width: 14,
      height: 8,
      'aria-hidden': 'true',
      focusable: 'false',
    },
    svgEl('path', {
      d: 'M1 4h12',
      style: 'stroke:var(--dna-muted);stroke-width:1.4;stroke-linecap:round;fill:none',
    }),
  );
  return el('div', { class: cls('artifact-doc', 'tab'), 'aria-hidden': 'true' }, staple, ref);
}

/** Serrated deckle strip: a polygon of tiny teeth, `top` flips which edge is jagged. */
export function deckle(top: boolean): SVGSVGElement {
  const pts: string[] = [];
  const edge = top ? 0 : 11;
  const base = top ? 11 : 0;
  const n = 36;
  for (let i = 0; i <= n; i++) {
    const y = i % 2 ? (top ? 5 : 6) : edge;
    pts.push(`${(i * 360) / n},${i % 3 === 1 ? y + (top ? 1 : -1) : y}`);
  }
  pts.push(`360,${base}`, `0,${base}`);
  return svgEl(
    'svg',
    {
      class: cls('artifact-doc', top ? 'deckle-top' : 'deckle-bot'),
      viewBox: '0 0 360 11',
      preserveAspectRatio: 'none',
      'aria-hidden': 'true',
      focusable: 'false',
    },
    svgEl('polygon', {
      points: pts.join(' '),
      style: 'fill:var(--dna-paper-bg,var(--dna-surface))',
    }),
  );
}
