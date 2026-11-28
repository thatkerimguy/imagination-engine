// Lite tier dice: a 550 ms CSS tumble of crisp SVG vector dice across the felt plaque (no
// canvas, no WebGL). Also the instant fallback when the WebGL stage is lost before frame 1.
import type { EngineRuntimeContext } from '@kn/core/gimmicks';
import { cls, el } from '../shared/dom-safe.ts';
import type { DiceMaterial } from './dice/palette.ts';
import { dieSvg } from './plaque.ts';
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
