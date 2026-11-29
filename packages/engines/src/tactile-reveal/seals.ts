// tactile-reveal seal variants (OVERHAUL-07B): wax (default), manila-string, pressed-vellum and
// linen-flap. Every seal is an envelope SVG (360x120, stretched) plus a closure SVG (100x100) made
// of a left and right half so the same break animation works. Inline SVG, DNA tokens only.
import { cls, svgEl } from '../shared/dom-safe.ts';
import { sealSvg } from './art.ts';

export const SEALS = ['wax', 'manila-string', 'pressed-vellum', 'linen-flap'] as const;
export type SealKind = (typeof SEALS)[number];

const A = (name: string): string => cls('tactile-reveal', name);
let seq = 0;

const svgRoot = (viewBox: string, klass: string, ...kids: SVGElement[]): SVGSVGElement =>
  svgEl('svg', { viewBox, class: klass, 'aria-hidden': 'true', focusable: 'false' }, ...kids);

const line = (x1: number, y1: number, x2: number, y2: number): SVGLineElement =>
  svgEl('line', { class: A('crease'), x1, y1, x2, y2 });

const half = (side: 'l' | 'r', ...kids: SVGElement[]): SVGGElement =>
  svgEl('g', { class: `${A('half')} ${A(`half-${side}`)}` }, ...kids);

function envelope(kind: SealKind, ...kids: SVGElement[]): SVGSVGElement {
  const env = svgRoot('0 0 360 120', `${A('env')} ${A('svg')} ${A(`env-${kind}`)}`, ...kids);
  env.setAttribute('preserveAspectRatio', 'none');
  return env;
}

const closure = (kind: SealKind, ...kids: SVGElement[]): SVGSVGElement =>
  svgRoot('0 0 100 100', `${A('wax')} ${A('svg')} ${A(`clasp-${kind}`)}`, ...kids);

function manila(): { env: SVGSVGElement; wax: SVGSVGElement } {
  const env = envelope(
    'manila-string',
    svgEl('rect', { class: A('paper'), x: 0, y: 0, width: 360, height: 120 }),
    line(0, 120, 180, 56),
    line(360, 120, 180, 56),
    svgEl('polygon', { class: A('flap'), points: '0,0 360,0 180,86' }),
    line(0, 0, 180, 86),
    line(360, 0, 180, 86),
    svgEl('rect', { class: A('tabline'), x: 150, y: 0, width: 60, height: 12 }),
  );
  const button = (cx: number): SVGCircleElement =>
    svgEl('circle', { class: A('button'), cx, cy: 50, r: 11 });
  const wax = closure(
    'manila-string',
    half(
      'l',
      svgEl('path', { class: A('string'), d: 'M2 50 C16 50 20 34 36 50 S24 66 36 50' }),
      button(36),
    ),
    half(
      'r',
      svgEl('path', { class: A('string'), d: 'M98 50 C84 50 80 34 64 50 S76 66 64 50' }),
      button(64),
    ),
    svgEl('path', { class: `${A('string')} ${A('ring')}`, d: 'M36 50 H64' }),
  );
  return { env, wax };
}

function vellum(): { env: SVGSVGElement; wax: SVGSVGElement } {
  const env = envelope(
    'pressed-vellum',
    svgEl('rect', { class: `${A('paper')} ${A('vellum')}`, x: 0, y: 0, width: 360, height: 120 }),
    svgEl('polygon', { class: `${A('flap')} ${A('vellum')}`, points: '0,0 360,0 180,86' }),
    line(0, 120, 180, 56),
    line(360, 120, 180, 56),
    svgEl('rect', { class: A('deckle'), x: 4, y: 4, width: 352, height: 112, rx: 3 }),
  );
  const petal = (deg: number): SVGEllipseElement =>
    svgEl('ellipse', {
      class: A('petal'),
      cx: 50,
      cy: 29,
      rx: 8,
      ry: 15,
      transform: `rotate(${deg} 50 50)`,
    });
  const wax = closure(
    'pressed-vellum',
    half('l', petal(-72), petal(-144)),
    half('r', petal(0), petal(72), petal(144)),
    svgEl('circle', { class: `${A('pistil')} ${A('ring')}`, cx: 50, cy: 50, r: 7 }),
    svgEl('path', { class: `${A('stem')} ${A('ring')}`, d: 'M50 57 C48 74 52 84 50 96' }),
  );
  return { env, wax };
}

function linen(): { env: SVGSVGElement; wax: SVGSVGElement } {
  const pid = `kn-tr-weave-${++seq}`;
  const weave = svgEl(
    'pattern',
    { id: pid, width: 6, height: 6, patternUnits: 'userSpaceOnUse' },
    svgEl('path', { class: A('weave'), d: 'M0 1.5H6M0 4.5H6M1.5 0V6M4.5 0V6' }),
  );
  const flap = 'M0 0H360V8Q360 14 340 30L204 98Q180 112 156 98L20 30Q0 14 0 8Z';
  const env = envelope(
    'linen-flap',
    svgEl('defs', {}, weave),
    svgEl('rect', { class: A('paper'), x: 0, y: 0, width: 360, height: 120 }),
    svgEl('rect', {
      class: A('linen-weave'),
      x: 0,
      y: 0,
      width: 360,
      height: 120,
      fill: `url(#${pid})`,
    }),
    line(0, 120, 150, 70),
    line(360, 120, 210, 70),
    svgEl('path', { class: `${A('flap')} ${A('linen-flap')}`, d: flap }),
    svgEl('path', { class: A('flap-weave'), d: flap, fill: `url(#${pid})` }),
  );
  const wax = closure(
    'linen-flap',
    half(
      'l',
      svgEl('path', { class: A('tab'), d: 'M50 22 H30 Q22 22 22 30 V70 Q22 78 30 78 H50Z' }),
    ),
    half(
      'r',
      svgEl('path', { class: A('tab'), d: 'M50 22 H70 Q78 22 78 30 V70 Q78 78 70 78 H50Z' }),
    ),
    svgEl('circle', { class: `${A('gem')} ${A('ring')}`, cx: 50, cy: 50, r: 8 }),
  );
  return { env, wax };
}

/** Envelope + closure pair for the chosen seal. */
export function buildSeal(kind: SealKind): { env: SVGSVGElement; wax: SVGSVGElement } {
  switch (kind) {
    case 'manila-string':
      return manila();
    case 'pressed-vellum':
      return vellum();
    case 'linen-flap':
      return linen();
    default:
      return sealSvg();
  }
}
