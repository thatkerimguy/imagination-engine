// Segmented tactical bars for telemetry-meter: 16 cells per reading, optional 2 px threshold tick.
import { el, setText } from '../shared/dom-safe.ts';
import type { Gfx, GfxSpec } from './gfx.ts';

const S = 'kn-e-telemetry-meter';
const CELLS = 16;
const frac = (n: number, d: number): number => (d > 0 ? Math.max(0, Math.min(1, n / d)) : 0);

export function bars(s: GfxSpec): Gfx {
  const rows = [{ name: s.label, value: s.value, max: s.max, main: true }].concat(
    s.items.map((i) => ({ ...i, main: false })),
  );
  const parts = rows.map((r) => {
    const num = el('span', { class: `${S}__t` }, '0');
    const cells = Array.from({ length: CELLS }, () => el('span', { class: `${S}__cell` }));
    const tick =
      r.main && s.threshold !== null
        ? el('i', {
            class: `${S}__tick`,
            style: `left:${((Math.round(frac(s.threshold, r.max) * CELLS) / CELLS) * 100).toFixed(2)}%`,
          })
        : null;
    const node = el(
      'div',
      { class: `${S}__seg-row`, 'data-main': r.main ? 'true' : null },
      el('div', { class: `${S}__seg-head` }, el('span', { class: `${S}__t` }, r.name), num),
      el('div', { class: `${S}__seg`, 'aria-hidden': 'true' }, ...cells, tick),
    );
    return { r, num, cells, node };
  });
  return {
    node: el('div', { class: `${S}__segs` }, ...parts.map((p) => p.node)),
    set(v) {
      const f = frac(v, s.value);
      for (const p of parts) {
        const part = frac(f * p.r.value, p.r.max);
        const lit = Math.round(part * CELLS);
        p.cells.forEach((c, i) => c.classList.toggle('is-on', i < lit));
        setText(p.num, String(Math.round(f * p.r.value)));
      }
    },
  };
}
