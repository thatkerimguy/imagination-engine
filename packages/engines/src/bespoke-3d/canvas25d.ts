// Grounded 2.5D Canvas 2D spectacles for Batch 3 (Historical & Campus) blueprints: an heirloom
// brass coin toss and a damped brass desk compass. No WebGL and no three.js: one small canvas in
// the card, every frame on `ctx.raf`, ≤ 1.6 Hz flips / ≤ 1.1 Hz needle swing, and `drawStill`
// paints the settled state instantly for reduced / Calm Mode.
import type { EngineRuntimeContext } from '@kn/core/gimmicks';
import { cls, el } from '../shared/dom-safe.ts';
import type { CanvasSpectacle, Running } from './types.ts';

const ID = 'bespoke-3d';
const PX = 132;
const TAU = Math.PI * 2;

export interface CanvasBeat {
  kind: CanvasSpectacle;
  /** Coin: true = heads. */
  heads: boolean;
  /** Compass: settled heading in degrees. */
  heading: number;
}

interface Paint {
  brass: string;
  ink: string;
  muted: string;
  face: string;
  accent: string;
}

const paintOf = (ctx: EngineRuntimeContext): Paint => ({
  brass: ctx.dna.tokens['--dna-brass-accent'] ?? '#b8893a',
  ink: ctx.dna.colors['--dna-ink'],
  muted: ctx.dna.colors['--dna-muted'],
  face: ctx.dna.colors['--dna-surface-alt'],
  accent: ctx.dna.colors['--dna-accent'],
});

function canvasIn(tray: HTMLElement): CanvasRenderingContext2D | null {
  const c = el('canvas', {
    class: cls(ID, 'canvas'),
    width: PX * 2,
    height: PX * 2,
    'aria-hidden': 'true',
  });
  tray.replaceChildren(c);
  const g = c.getContext('2d');
  g?.scale(2, 2);
  return g;
}

function coin(g: CanvasRenderingContext2D, p: Paint, angle: number, lift: number): void {
  const c = PX / 2;
  const squash = Math.cos(angle);
  const heads = squash >= 0;
  g.clearRect(0, 0, PX, PX);
  // Soft table shadow shrinks as the coin rises.
  g.fillStyle = 'rgba(0,0,0,0.22)';
  g.beginPath();
  g.ellipse(c, PX - 14, 34 - lift * 0.4, 6, 0, 0, TAU);
  g.fill();
  g.save();
  g.translate(c, c - 6 - lift);
  g.scale(1, Math.max(0.04, Math.abs(squash)));
  const grad = g.createRadialGradient(-12, -14, 4, 0, 0, 44);
  grad.addColorStop(0, 'rgba(255,255,255,0.55)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.35)');
  for (const fill of [p.brass, grad]) {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(0, 0, 40, 0, TAU);
    g.fill();
  }
  g.strokeStyle = 'rgba(0,0,0,0.35)';
  g.lineWidth = 1;
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * TAU;
    g.beginPath();
    g.moveTo(Math.cos(a) * 37, Math.sin(a) * 37);
    g.lineTo(Math.cos(a) * 40, Math.sin(a) * 40);
    g.stroke();
  }
  g.beginPath();
  g.arc(0, 0, 31, 0, TAU);
  g.stroke();
  g.fillStyle = 'rgba(40,24,6,0.62)';
  if (heads) {
    // Laurel ring + five-point star.
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      g.beginPath();
      g.ellipse(Math.cos(a) * 25, Math.sin(a) * 25, 4.2, 1.8, a + Math.PI / 2.6, 0, TAU);
      g.fill();
    }
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 6 : 14;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath();
    g.fill();
  } else {
    g.font = '600 30px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('I', 0, 1);
    g.fillRect(-16, -19, 32, 2);
    g.fillRect(-16, 17, 32, 2);
  }
  g.restore();
}

function compass(g: CanvasRenderingContext2D, p: Paint, deg: number): void {
  const c = PX / 2;
  g.clearRect(0, 0, PX, PX);
  g.fillStyle = p.brass;
  g.beginPath();
  g.arc(c, c, 60, 0, TAU);
  g.fill();
  g.fillStyle = p.face;
  g.beginPath();
  g.arc(c, c, 52, 0, TAU);
  g.fill();
  g.strokeStyle = p.muted;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    const r0 = i % 6 === 0 ? 42 : 46;
    g.lineWidth = i % 6 === 0 ? 1.6 : 1;
    g.beginPath();
    g.moveTo(c + Math.sin(a) * r0, c - Math.cos(a) * r0);
    g.lineTo(c + Math.sin(a) * 50, c - Math.cos(a) * 50);
    g.stroke();
  }
  g.fillStyle = p.ink;
  g.font = '600 11px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  ['N', 'E', 'S', 'W'].forEach((t, i) => {
    const a = (i / 4) * TAU;
    g.fillText(t, c + Math.sin(a) * 34, c - Math.cos(a) * 34);
  });
  g.save();
  g.translate(c, c);
  g.rotate((deg * Math.PI) / 180);
  // Cardinal red magnetic North tip so the needle reads instantly on any DNA palette.
  g.fillStyle = '#b93a2b';
  g.beginPath();
  g.moveTo(0, -40);
  g.lineTo(5, 0);
  g.lineTo(-5, 0);
  g.closePath();
  g.fill();
  g.fillStyle = p.muted;
  g.beginPath();
  g.moveTo(0, 40);
  g.lineTo(5, 0);
  g.lineTo(-5, 0);
  g.closePath();
  g.fill();
  g.fillStyle = p.brass;
  g.beginPath();
  g.arc(0, 0, 3.5, 0, TAU);
  g.fill();
  g.restore();
}

/** Neutral unspoiled Frame-0 resting pose (coin tilted edge-on / compass pointing North). */
export function drawResting(ctx: EngineRuntimeContext, tray: HTMLElement, beat: CanvasBeat): void {
  const g = canvasIn(tray);
  if (!g) return;
  if (beat.kind === 'heirloom-coin') coin(g, paintOf(ctx), Math.PI * 0.44, 0);
  else compass(g, paintOf(ctx), 0);
}

/** The settled frame, painted at once (reduced / Calm Mode / after the beat). */
export function drawStill(ctx: EngineRuntimeContext, tray: HTMLElement, beat: CanvasBeat): void {
  const g = canvasIn(tray);
  if (!g) return;
  if (beat.kind === 'heirloom-coin') coin(g, paintOf(ctx), beat.heads ? 0 : Math.PI, 0);
  else compass(g, paintOf(ctx), beat.heading);
}

/** Plays the coin toss / compass settle; `stop()` freezes on the settled frame. */
export function playCanvas(
  ctx: EngineRuntimeContext,
  tray: HTMLElement,
  beat: CanvasBeat,
): Running {
  const g = canvasIn(tray);
  let finish: () => void = () => undefined;
  const done = new Promise<void>((r) => (finish = r));
  let cancel: () => void = () => undefined;
  let stopped = false;
  const stop = (): void => {
    if (stopped) return;
    stopped = true;
    cancel();
    drawStill(ctx, tray, beat);
    finish();
  };
  if (!g) return (finish(), { done, stop });
  const p = paintOf(ctx);
  const tempo = ctx.dna.motion.tempo;
  const dur = (beat.kind === 'heirloom-coin' ? 1600 : 2400) / tempo;
  // Coin: 5 half-turns (odd → tails from a heads start) over 1.6 s ≈ 1.6 Hz, on a toss arc.
  const turns = beat.heads ? 4 : 5;
  const start = beat.heading + 72;
  let t0 = -1;
  const frame = (now: number): void => {
    if (stopped) return;
    if (t0 < 0) t0 = now;
    const k = Math.min(1, (now - t0) / dur);
    if (beat.kind === 'heirloom-coin') {
      const e = 1 - (1 - k) ** 3;
      coin(g, p, Math.PI * turns * e, Math.sin(Math.PI * k) * 30);
    } else {
      const s = (k * dur) / 1000;
      compass(
        g,
        p,
        beat.heading + (start - beat.heading) * Math.exp(-s / 0.55) * Math.cos(TAU * 1.1 * s),
      );
    }
    if (k >= 1) {
      ctx.haptics('tap');
      return stop();
    }
    cancel = ctx.raf(frame);
  };
  cancel = ctx.raf(frame);
  ctx.signal.addEventListener('abort', stop, { once: true });
  return { done, stop };
}

/** Reader-facing heading label, e.g. 42 → "042° NE". */
export function headingLabel(deg: number): string {
  const d = ((Math.round(deg) % 360) + 360) % 360;
  const pts = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return `${String(d).padStart(3, '0')}° ${pts[Math.round(d / 45) % 8]}`;
}
