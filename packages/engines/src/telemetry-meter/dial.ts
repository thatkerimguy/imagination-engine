// telemetry-meter `dial` style (OVERHAUL-07B): an analog 180 degree gauge with a brass bezel, tick
// marks, a warn-colour threshold tick and a needle. `set(v)` is driven by the engine's intro on
// high (sweep), once with a CSS ease on lite, and once statically on reduced.
import { svgEl } from '../shared/dom-safe.ts';
import type { Gfx, GfxSpec } from './gfx.ts';

const S = 'kn-e-telemetry-meter';
const CX = 50;
const CY = 52;
const R = 38;

const frac = (n: number, d: number): number => (d > 0 ? Math.max(0, Math.min(1, n / d)) : 0);
/** Gauge angle in degrees: -90 (left end) .. +90 (right end), 0 straight up. */
const angleOf = (f: number): number => -90 + 180 * f;
const polar = (deg: number, r: number): [number, number] => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [CX + Math.cos(a) * r, CY + Math.sin(a) * r];
};
const arcPath = (r: number): string => {
  const [x0, y0] = polar(-90, r);
  const [x1, y1] = polar(90, r);
  return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
};
const tickLine = (deg: number, r0: number, r1: number, klass: string): SVGLineElement => {
  const [x1, y1] = polar(deg, r0);
  const [x2, y2] = polar(deg, r1);
  return svgEl('line', {
    class: `${S}__${klass}`,
    x1: x1.toFixed(1),
    y1: y1.toFixed(1),
    x2: x2.toFixed(1),
    y2: y2.toFixed(1),
  });
};

export function dial(s: GfxSpec): Gfx {
  const min = s.min ?? 0;
  const span = Math.max(1e-6, s.max - min);
  const ticks = Array.from({ length: 11 }, (_v, i) =>
    tickLine(angleOf(i / 10), R - (i % 5 === 0 ? 7 : 4), R, 'dial-tick'),
  );
  const needle = svgEl('line', {
    class: `${S}__dial-needle`,
    x1: CX,
    y1: CY,
    x2: CX,
    y2: CY - R + 6,
  });
  needle.style.transformOrigin = `${CX}px ${CY}px`;
  needle.style.transform = `rotate(${angleOf(0)}deg)`;
  const warn =
    s.threshold === null
      ? null
      : tickLine(angleOf(frac(s.threshold - min, span)), R - 10, R + 3, 'dial-warn');
  const node = svgEl(
    'svg',
    {
      viewBox: '0 0 100 62',
      class: `${S}__svg ${S}__dial`,
      'aria-hidden': 'true',
      focusable: 'false',
    },
    svgEl('path', { class: `${S}__dial-bezel`, d: arcPath(R + 8) }),
    svgEl('path', { class: `${S}__dial-rim`, d: arcPath(R + 4) }),
    svgEl('path', { class: `${S}__dial-face`, d: `${arcPath(R + 2)} Z` }),
    ...ticks,
    ...(warn ? [warn] : []),
    needle,
    svgEl('circle', { class: `${S}__dial-hub`, cx: CX, cy: CY, r: 3.4 }),
  );
  return {
    node,
    set(v) {
      needle.style.transform = `rotate(${angleOf(frac(v - min, span)).toFixed(1)}deg)`;
    },
  };
}
