// glideHeight: the one WAAPI height glide every in-card state change uses (seal break, footnote
// open, tab swap, page turn), so prose below the card slides instead of jumping. 300 ms on high,
// 160 ms on lite, 0 ms on reduced / Calm or when the OS asks for reduced motion.
import type { EngineTier } from '@kn/core/gimmicks';

export const GLIDE_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
export const GLIDE_MS: Record<EngineTier, number> = { high: 300, lite: 160, reduced: 0 };

const running = new WeakMap<HTMLElement, Animation>();

function osReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function release(stage: HTMLElement): void {
  stage.style.height = '';
  stage.style.overflow = '';
  running.delete(stage);
}

/**
 * Runs `mutate` (which changes the stage's content) and animates the stage from its old height
 * to its new one. A glide already running on the same stage is cancelled from where it is, so
 * rapid taps never stack or snap. Always ends with the stage back on `height: auto`.
 */
export function glideHeight(stage: HTMLElement, mutate: () => void, tier: EngineTier): void {
  const dur = osReducedMotion() ? 0 : GLIDE_MS[tier];
  const prev = running.get(stage);
  if (!dur || typeof stage.animate !== 'function') {
    prev?.cancel();
    release(stage);
    mutate();
    return;
  }
  const startH = stage.getBoundingClientRect().height;
  prev?.cancel();
  stage.style.overflow = 'hidden';
  stage.style.height = `${startH}px`;
  mutate();
  stage.style.height = 'auto';
  const endH = stage.getBoundingClientRect().height;
  if (Math.abs(endH - startH) < 1) {
    release(stage);
    return;
  }
  stage.style.height = `${endH}px`;
  const anim = stage.animate([{ height: `${startH}px` }, { height: `${endH}px` }], {
    duration: dur,
    easing: GLIDE_EASE,
  });
  running.set(stage, anim);
  const done = (): void => {
    if (running.get(stage) === anim) release(stage);
  };
  anim.onfinish = done;
  anim.oncancel = done;
}
