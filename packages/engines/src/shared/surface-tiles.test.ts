// Seamless-tile contract for all 15 Canvas 2D surface materials: a minimal recording fake
// CanvasRenderingContext2D captures every drawn shape's bounding box, then we assert that any shape
// crossing a tile edge has its ±128 wrapped twin, gradients are centred on their own copy, and
// periodic rows/columns divide 128 evenly.
import { describe, expect, it } from 'vitest';
import { SURFACE_MATERIALS, type SurfaceMaterial } from '@kn/core/dna';
import { paintMaterialTile } from './surface-tiles.ts';

const T = 128;
const EPS = 1e-6;

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
interface Grad {
  x: number;
  y: number;
}
interface Op extends Box {
  kind: 'rect' | 'fill' | 'stroke';
  grad?: Grad;
}

function recorder(): { g: CanvasRenderingContext2D; ops: Op[] } {
  const ops: Op[] = [];
  let pts: Box[] = [];
  const pt = (x: number, y: number, r = 0): void => {
    pts.push({ x0: x - r, y0: y - r, x1: x + r, y1: y + r });
  };
  const bbox = (): Box => ({
    x0: Math.min(...pts.map((p) => p.x0)),
    y0: Math.min(...pts.map((p) => p.y0)),
    x1: Math.max(...pts.map((p) => p.x1)),
    y1: Math.max(...pts.map((p) => p.y1)),
  });
  const ctx = {
    fillStyle: '' as string | Grad,
    strokeStyle: '',
    lineWidth: 1,
    beginPath: (): void => {
      pts = [];
    },
    moveTo: (x: number, y: number): void => pt(x, y),
    lineTo: (x: number, y: number): void => pt(x, y),
    quadraticCurveTo: (cx: number, cy: number, x: number, y: number): void => {
      pt(cx, cy);
      pt(x, y);
    },
    arc: (x: number, y: number, r: number): void => pt(x, y, r),
    ellipse: (x: number, y: number, rx: number, ry: number): void => pt(x, y, Math.max(rx, ry)),
    createRadialGradient: (x: number, y: number): Grad & { addColorStop: () => void } => ({
      x,
      y,
      addColorStop: () => undefined,
    }),
    fillRect: (x: number, y: number, w: number, h: number): void => {
      const grad = typeof ctx.fillStyle === 'string' ? undefined : ctx.fillStyle;
      ops.push({ kind: 'rect', x0: x, y0: y, x1: x + w, y1: y + h, grad });
    },
    fill: (): void => {
      const grad = typeof ctx.fillStyle === 'string' ? undefined : ctx.fillStyle;
      ops.push({ kind: 'fill', ...bbox(), grad });
    },
    stroke: (): void => {
      ops.push({ kind: 'stroke', ...bbox() });
    },
  };
  return { g: ctx as unknown as CanvasRenderingContext2D, ops };
}

function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MATERIALS = SURFACE_MATERIALS.filter((m): m is SurfaceMaterial => m !== 'clean');
const paint = (m: SurfaceMaterial, dark: boolean): Op[] => {
  const { g, ops } = recorder();
  expect(paintMaterialTile(g, m, dark, mulberry(7), 1)).toBe(true);
  return ops;
};
const near = (a: number, b: number): boolean => Math.abs(a - b) < EPS;
const hasTwin = (ops: Op[], o: Op, dx: number, dy: number): boolean =>
  ops.some(
    (p) =>
      p.kind === o.kind &&
      near(p.x0, o.x0 + dx) &&
      near(p.x1, o.x1 + dx) &&
      near(p.y0, o.y0 + dy) &&
      near(p.y1, o.y1 + dy),
  );
const gaps = (vals: number[]): number[] => {
  const s = [...new Set(vals)].sort((a, b) => a - b);
  return s.map((v, i) => (i + 1 < s.length ? s[i + 1]! - v : s[0]! + T - v));
};

describe('surface tiles · seamless wrap', () => {
  it('covers all 15 non-clean materials', () => {
    expect(MATERIALS).toHaveLength(15);
  });

  for (const dark of [false, true]) {
    for (const m of MATERIALS) {
      it(`${m} (${dark ? 'dark' : 'light'}) wraps every edge-crossing shape`, () => {
        const ops = paint(m, dark);
        expect(ops.length).toBeGreaterThan(0);
        for (const o of ops) {
          const inX = o.x1 > EPS && o.x0 < T - EPS;
          const inY = o.y1 > EPS && o.y0 < T - EPS;
          if (!inX || !inY) continue;
          if (o.x0 < -EPS) expect(hasTwin(ops, o, T, 0), `${m} left`).toBe(true);
          if (o.x1 > T + EPS) expect(hasTwin(ops, o, -T, 0), `${m} right`).toBe(true);
          if (o.y0 < -EPS) expect(hasTwin(ops, o, 0, T), `${m} top`).toBe(true);
          if (o.y1 > T + EPS) expect(hasTwin(ops, o, 0, -T), `${m} bottom`).toBe(true);
          if (o.grad) {
            expect(near(o.grad.x, (o.x0 + o.x1) / 2), `${m} grad x`).toBe(true);
            expect(near(o.grad.y, (o.y0 + o.y1) / 2), `${m} grad y`).toBe(true);
          }
        }
        const rows = ops.filter(
          (o) => o.kind === 'rect' && near(o.x1 - o.x0, T) && near(o.y1 - o.y0, 1),
        );
        const cols = ops.filter(
          (o) => o.kind === 'rect' && near(o.y1 - o.y0, T) && near(o.x1 - o.x0, 1),
        );
        for (const set of [rows.map((o) => o.y0), cols.map((o) => o.x0)]) {
          if (set.length < 2) continue;
          const g = gaps(set);
          expect(Math.max(...g) - Math.min(...g), `${m} periodic`).toBeLessThanOrEqual(1);
        }
      });
    }
  }

  it('crt-glass columns and newsprint dots divide 128 exactly', () => {
    const crt = paint('crt-glass', true).filter((o) => near(o.y1 - o.y0, T));
    expect(new Set(gaps(crt.map((o) => o.x0)))).toEqual(new Set([4]));
    const dots = paint('newsprint', false).filter((o) => o.kind === 'fill');
    const ys = dots.map((o) => (o.y0 + o.y1) / 2);
    const xs = dots.map((o) => (o.x0 + o.x1) / 2);
    const rowCount = new Set(ys).size;
    expect(rowCount % 2).toBe(0);
    expect(new Set(gaps(ys))).toEqual(new Set([T / rowCount]));
    expect(new Set(gaps(xs)).size).toBe(1);
  });

  it('parchment builds one gradient per wrapped blot copy', () => {
    const fills = paint('parchment', true).filter((o) => o.grad);
    expect(fills.length).toBe(9 * 9);
    expect(new Set(fills.map((o) => o.grad)).size).toBe(fills.length);
  });
});
