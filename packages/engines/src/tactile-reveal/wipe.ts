// Canvas 2D pointer-sweep layer for scratch-off and fog-wipe: frost / condensation droplets or
// silver foil painted once, then erased with `destination-out` under a 22 px round brush.
type Mech = 'scratch-off' | 'fog-wipe';

const BRUSH = 22;
const W = 320;
const H = 96;

export interface WipeLayer {
  /** Paints the cover canvas if missing; false when Canvas 2D is unavailable. */
  ensure(): boolean;
  /** Erases from the previous point to (x, y) in CSS px relative to the stage; `begin` resets. */
  erase(x: number, y: number, begin: boolean): void;
  remove(): void;
}

export function createWipe(cover: HTMLElement, mech: Mech, base: () => string): WipeLayer {
  let canvas: HTMLCanvasElement | null = null;
  let g: CanvasRenderingContext2D | null = null;
  let last: [number, number] = [0, 0];
  let seed = mech === 'fog-wipe' ? 7 : 19;
  const rnd = (): number => ((seed = (seed * 16807) % 2147483647), seed / 2147483647);

  const paint = (c: CanvasRenderingContext2D): void => {
    c.globalCompositeOperation = 'source-over';
    if (mech === 'fog-wipe') {
      const grad = c.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, 'rgba(182,196,210,.92)');
      grad.addColorStop(0.5, 'rgba(216,226,235,.88)');
      grad.addColorStop(1, 'rgba(168,184,200,.92)');
      c.fillStyle = base();
      c.globalAlpha = 0.72;
      c.fillRect(0, 0, W, H);
      c.globalAlpha = 0.62;
      c.fillStyle = grad;
      c.fillRect(0, 0, W, H);
      c.globalAlpha = 1;
      for (let i = 0; i < 72; i++) {
        const r = 1.4 + rnd() * 4.2;
        const x = rnd() * W;
        const y = rnd() * H;
        c.fillStyle = `rgba(34,48,64,${(0.1 + rnd() * 0.12).toFixed(2)})`;
        c.beginPath();
        c.arc(x + 0.6, y + 0.8, r, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = `rgba(255,255,255,${(0.24 + rnd() * 0.24).toFixed(2)})`;
        c.beginPath();
        c.arc(x, y, r * 0.9, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,.55)';
        c.beginPath();
        c.arc(x - r * 0.3, y - r * 0.3, r * 0.28, 0, Math.PI * 2);
        c.fill();
      }
    } else {
      c.fillStyle = base();
      c.fillRect(0, 0, W, H);
      c.strokeStyle = 'rgba(255,255,255,.16)';
      c.lineWidth = 1;
      for (let x = -H; x < W; x += 7) {
        c.beginPath();
        c.moveTo(x, H);
        c.lineTo(x + H, 0);
        c.stroke();
      }
      for (let i = 0; i < 90; i++) {
        c.fillStyle = `rgba(255,255,255,${(0.06 + rnd() * 0.18).toFixed(2)})`;
        c.fillRect(rnd() * W, rnd() * H, 2, 2);
      }
    }
  };

  return {
    ensure() {
      if (canvas) return true;
      const el = document.createElement('canvas');
      const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
      el.width = W * dpr;
      el.height = H * dpr;
      const c = typeof el.getContext === 'function' ? el.getContext('2d') : null;
      if (!c) return false;
      c.scale(dpr, dpr);
      paint(c);
      canvas = el;
      g = c;
      cover.dataset.canvas = '1';
      cover.append(el);
      return true;
    },
    erase(x, y, begin) {
      if (!g || !canvas) return;
      const sx = W / (cover.clientWidth || W);
      const sy = H / (cover.clientHeight || H);
      const p: [number, number] = [x * sx, y * sy];
      if (begin) last = p;
      g.globalCompositeOperation = 'destination-out';
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.lineWidth = BRUSH;
      g.beginPath();
      g.moveTo(last[0], last[1]);
      g.lineTo(p[0], p[1]);
      g.stroke();
      last = p;
    },
    remove() {
      canvas?.remove();
      canvas = null;
      g = null;
      delete cover.dataset.canvas;
    },
  };
}

/** Pointer capture keeps a sweep alive when the finger leaves the button; failures are benign. */
export function capturePointer(btn: HTMLElement, e: PointerEvent): void {
  if (typeof btn.setPointerCapture !== 'function') return;
  try {
    btn.setPointerCapture(e.pointerId);
  } catch {
    // Synthetic or released pointers cannot be captured; the gesture still works.
  }
}
