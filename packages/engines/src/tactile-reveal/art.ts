// tactile-reveal mechanism art (OVERHAUL-04B): the envelope + scalloped wax seal (artifact) and the
// recessed biometric well with fingerprint ridges and progress ring (diegetic). Pure svgEl; DNA
// colours are set through inline style because SVG attributes cannot read CSS variables.
import { cls, svgEl } from '../shared/dom-safe.ts';

const ID = 'tactile-reveal';
let gradSeq = 0;
const A = (name: string): string => cls(ID, name);

const svgRoot = (viewBox: string, klass: string, ...children: SVGElement[]): SVGSVGElement =>
  svgEl('svg', { viewBox, class: klass, 'aria-hidden': 'true', focusable: 'false' }, ...children);

/** Scalloped half-outline between two angles (degrees), closed through a small crack zigzag. */
function waxHalf(side: 'l' | 'r'): string {
  const pts: string[] = [];
  const from = side === 'l' ? 90 : -90;
  for (let k = 0; k <= 24; k++) {
    const a = ((from + k * 7.5) * Math.PI) / 180;
    const r = (k % 2 ? 41 : 45) + Math.sin(k * 2.7) * 1.4;
    pts.push(`${(50 + Math.cos(a) * r).toFixed(1)},${(50 + Math.sin(a) * r).toFixed(1)}`);
  }
  return `${pts.join(' ')} 50,${side === 'l' ? 28 : 36} 46,50 52,64`;
}

/** Folded envelope: top flap polygon + V creases, wax seal centred on the flap tip. */
export function sealSvg(): { env: SVGSVGElement; wax: SVGSVGElement } {
  const id = `kn-tr-emboss-${++gradSeq}`;
  const line = (x1: number, y1: number, x2: number, y2: number): SVGLineElement =>
    svgEl('line', { class: A('crease'), x1, y1, x2, y2 });
  const env = svgRoot(
    '0 0 360 120',
    `${A('env')} ${A('svg')}`,
    svgEl('rect', { class: A('paper'), x: 0, y: 0, width: 360, height: 120 }),
    line(0, 120, 180, 56),
    line(360, 120, 180, 56),
    svgEl('polygon', { class: A('flap'), points: '0,0 360,0 180,86' }),
    line(0, 0, 180, 86),
    line(360, 0, 180, 86),
  );
  env.setAttribute('preserveAspectRatio', 'none');
  const grad = svgEl(
    'radialGradient',
    { id, cx: '38%', cy: '34%', r: '70%' },
    svgEl('stop', { offset: '0%', 'stop-color': '#fff', 'stop-opacity': '0.34' }),
    svgEl('stop', { offset: '100%', 'stop-color': '#000', 'stop-opacity': '0.32' }),
  );
  const half = (side: 'l' | 'r'): SVGGElement => {
    const points = waxHalf(side);
    return svgEl(
      'g',
      { class: `${A('half')} ${A(`half-${side}`)}` },
      svgEl('polygon', { points }),
      svgEl('polygon', { points, fill: `url(#${id})` }),
    );
  };
  const wax = svgRoot(
    '0 0 100 100',
    `${A('wax')} ${A('svg')}`,
    svgEl('defs', {}, grad),
    half('l'),
    half('r'),
    svgEl('circle', { class: `${A('rim')} ${A('ring')}`, cx: 50, cy: 50, r: 29 }),
    svgEl('polygon', { class: `${A('gem')} ${A('ring')}`, points: '50,36 62,50 50,64 38,50' }),
  );
  return { env, wax };
}

/** Recessed glass well: concentric ridges, 650 ms progress ring (CSS), laser bar sits beside it. */
export function ringSvg(): SVGSVGElement {
  const ridge = (r: number, dash: string, n: number): SVGCircleElement =>
    svgEl('circle', {
      class: A('print'),
      cx: 50,
      cy: 50,
      r,
      'stroke-dasharray': dash,
      transform: `rotate(${n * 37} 50 50)`,
    });
  return svgRoot(
    '0 0 100 100',
    A('svg'),
    svgEl('circle', { class: A('track'), cx: 50, cy: 50, r: 46 }),
    svgEl('circle', {
      class: A('bar'),
      cx: 50,
      cy: 50,
      r: 46,
      pathLength: 100,
      transform: 'rotate(-90 50 50)',
    }),
    ridge(7, '30 6', 0),
    ridge(13, '60 9 20 7', 1),
    ridge(19, '90 8 30 6', 2),
    ridge(25, '110 10 40 8', 3),
    ridge(31, '150 12 40 9', 4),
    ridge(37, '170 14 50 10', 5),
  );
}
