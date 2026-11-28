// OVERHAUL-04B: the 9 new deterministic Mulberry32 Canvas 2D surface materials (the other 6 live
// in surface-tiles.ts). Each draws one seamless-enough 128×128 tile at very low alpha; there are
// zero SVG feTurbulence filters anywhere. `alphaScale` follows the DNA grain step (0.5..2).
import type { SurfaceMaterial } from '@kn/core/dna';

type Rand = () => number;
const WRAP: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [-128, 0],
  [128, 0],
  [0, -128],
  [0, 128],
];

/** Draws `material` into `ctx`; false when the material is not one of the 9 handled here. */
export function drawMaterialTile(
  ctx: CanvasRenderingContext2D,
  material: SurfaceMaterial,
  dk: boolean,
  rand: Rand,
  alphaScale: number,
): boolean {
  const a = (n: number): string => (n * alphaScale).toFixed(3);
  switch (material) {
    case 'mottled-stone': {
      for (let i = 0; i < 14; i++) {
        const x = rand() * 128;
        const y = rand() * 128;
        const r = 10 + rand() * 22;
        const c = dk ? '180,136,235' : '64,52,82';
        for (const [dx, dy] of WRAP) {
          const grad = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
          grad.addColorStop(0, `rgba(${c},${a(0.036)})`);
          grad.addColorStop(1, `rgba(${c},0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      return true;
    }
    case 'xuan-paper': {
      ctx.fillStyle = dk ? `rgba(238,240,234,${a(0.022)})` : `rgba(24,107,81,${a(0.022)})`;
      for (let y = 0; y < 128; y += 6) ctx.fillRect(0, y, 128, 1);
      ctx.strokeStyle = dk ? `rgba(238,240,234,${a(0.035)})` : `rgba(54,48,38,${a(0.04)})`;
      for (let i = 0; i < 40; i++) {
        const x = rand() * 128;
        const y = rand() * 128;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 8, y + (rand() - 0.5) * 6, x + 16, y + (rand() - 0.5) * 8);
        ctx.stroke();
      }
      return true;
    }
    case 'alloy-grid': {
      ctx.fillStyle = dk ? `rgba(242,180,75,${a(0.055)})` : `rgba(13,102,136,${a(0.05)})`;
      for (let x = 8; x < 128; x += 16)
        for (let y = 8; y < 128; y += 16) ctx.fillRect(x, y, 1.3, 1.3);
      ctx.strokeStyle = dk ? `rgba(92,198,234,${a(0.028)})` : `rgba(13,102,136,${a(0.025)})`;
      ctx.beginPath();
      ctx.moveTo(0, 64);
      ctx.lineTo(128, 64);
      ctx.moveTo(64, 0);
      ctx.lineTo(64, 128);
      ctx.stroke();
      return true;
    }
    case 'salvage-grit': {
      for (let i = 0; i < 480; i++) {
        const al = a(rand() * 0.04);
        ctx.fillStyle = dk ? `rgba(235,141,73,${al})` : `rgba(88,52,28,${al})`;
        ctx.fillRect(rand() * 128, rand() * 128, rand() > 0.7 ? 2 : 1, 1);
      }
      return true;
    }
    case 'satin-matte': {
      for (let i = 0; i < 220; i++) {
        ctx.fillStyle = dk
          ? `rgba(242,142,164,${a(rand() * 0.024)})`
          : `rgba(173,46,77,${a(rand() * 0.02)})`;
        ctx.fillRect(rand() * 128, rand() * 128, 1, 1);
      }
      return true;
    }
    case 'laid-vellum': {
      ctx.fillStyle = dk ? `rgba(219,178,101,${a(0.034)})` : `rgba(117,78,16,${a(0.034)})`;
      for (let y = 0; y < 128; y += 5) ctx.fillRect(0, y, 128, 1);
      ctx.fillStyle = dk ? `rgba(243,234,219,${a(0.022)})` : `rgba(31,24,19,${a(0.022)})`;
      for (let x = 0; x < 128; x += 32) ctx.fillRect(x, 0, 1, 128);
      return true;
    }
    case 'clinical-grid': {
      ctx.strokeStyle = dk ? `rgba(96,199,192,${a(0.04)})` : `rgba(13,99,96,${a(0.04)})`;
      for (let p = 16; p < 128; p += 16) {
        ctx.beginPath();
        ctx.moveTo(p + 0.5, 0);
        ctx.lineTo(p + 0.5, 128);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, p + 0.5);
        ctx.lineTo(128, p + 0.5);
        ctx.stroke();
      }
      return true;
    }
    case 'topo-canvas': {
      ctx.strokeStyle = dk ? `rgba(165,196,106,${a(0.045)})` : `rgba(74,94,30,${a(0.048)})`;
      for (let r = 22; r < 110; r += 22) {
        for (const [dx, dy] of WRAP) {
          ctx.beginPath();
          ctx.ellipse(64 + dx, 64 + dy, r, r * 0.64, 0.35, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      return true;
    }
    case 'ruled-index': {
      ctx.fillStyle = dk ? `rgba(212,186,102,${a(0.05)})` : `rgba(102,84,24,${a(0.055)})`;
      for (let y = 24; y < 128; y += 24) ctx.fillRect(0, y, 128, 1);
      return true;
    }
    default:
      return false;
  }
}
