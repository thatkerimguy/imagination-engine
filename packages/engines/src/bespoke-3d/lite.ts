// Lite tier dice: a 550 ms CSS tumble of crisp SVG vector dice across the felt plaque (no
// canvas, no WebGL). Also the instant fallback when the WebGL stage is lost before frame 1.
import type { EngineRuntimeContext } from '@kn/core/gimmicks';
import { cls, el } from '../shared/dom-safe.ts';
import type { DiceMaterial } from './dice/palette.ts';
import { dieSvg, lighterSvg } from './plaque.ts';
import { playClack, playIgnite } from './sfx.ts';
import type { Running } from './types.ts';

const ID = 'bespoke-3d';

export function dieFace(value: number, material: DiceMaterial): HTMLElement {
  return el('span', { class: cls(ID, 'die'), 'aria-hidden': 'true' }, dieSvg(value, material));
}

export function playDiceLite(
  ctx: EngineRuntimeContext,
  tray: HTMLElement,
  values: number[],
  material: DiceMaterial,
): Running {
  tray.replaceChildren(...values.map((v) => dieFace(v, material)));
  let finish: () => void = () => undefined;
  const done = new Promise<void>((r) => (finish = r));
  const cancel = ctx.timeout(
    () => {
      ctx.haptics('tap');
      finish();
    },
    Math.round(550 / ctx.dna.motion.tempo),
  );
  ctx.signal.addEventListener('abort', () => finish(), { once: true });
  const stop = (): void => {
    cancel();
    for (const d of tray.children) (d as HTMLElement).style.animation = 'none';
    finish();
  };
  return { done, stop, values };
}

/** Lite tier lighter: crisp 2D silhouette ignite beat with optional clack + whoosh SFX. */
export function playZippoLite(
  ctx: EngineRuntimeContext,
  tray: HTMLElement,
  finish: 'brass' | 'obsidian',
  sound: boolean,
): Running {
  tray.replaceChildren(
    el('span', { class: cls(ID, 'zippo-lite'), 'aria-hidden': 'true' }, lighterSvg(finish)),
  );
  let finishDone: () => void = () => undefined;
  const done = new Promise<void>((r) => (finishDone = r));
  let stopSound: () => void = sound ? playClack(ctx) : () => undefined;
  const c1 = ctx.timeout(() => {
    if (sound) stopSound = playIgnite(ctx);
    ctx.haptics('tap');
  }, Math.round(180 / ctx.dna.motion.tempo));
  const c2 = ctx.timeout(finishDone, Math.round(720 / ctx.dna.motion.tempo));
  ctx.signal.addEventListener('abort', () => finishDone(), { once: true });
  const stop = (): void => {
    c1();
    c2();
    stopSound();
    finishDone();
  };
  return { done, stop };
}
