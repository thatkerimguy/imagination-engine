// glideHeight: the one WAAPI height glide every in-card state change uses (seal break, footnote
// open, tab swap, page turn), so prose below the card slides instead of jumping and the reader's
// viewport follows expansions and shrinks smoothly. 300 ms on high, 160 ms on lite, 0 ms on reduced.
import type { EngineTier } from '@kn/core/gimmicks';

export const GLIDE_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
export const GLIDE_MS: Record<EngineTier, number> = { high: 300, lite: 160, reduced: 0 };

const running = new WeakMap<HTMLElement, Animation>();
const scrolling = new WeakMap<HTMLElement, () => void>();

function osReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function release(stage: HTMLElement): void {
  stage.style.height = '';
  stage.style.overflow = '';
  running.delete(stage);
}

/** Smooth cubic-out progress matching GLIDE_EASE for synchronized scroll follow. */
const easeOut = (t: number): number => 1 - Math.pow(1 - t, 3);

function scrollDelta(startTop: number, startH: number, endH: number): number {
  if (typeof window === 'undefined' || !Number.isFinite(startTop)) return 0;
  const vh = window.innerHeight || 0;
  if (vh <= 0) return 0;
  const endBottom = startTop + endH;
  if (endH > startH) {
    if (endBottom > vh - 24) {
      return Math.min(endBottom - (vh - 24), Math.max(0, startTop - 64));
    }
    return 0;
  }
  if (endH < startH) {
    const band = Math.min(vh * 0.35, 160);
    if (endBottom < band || startTop < 64) {
      const targetTop = Math.min(64, vh - 24 - endH);
      const want = startTop - targetTop;
      const sy = typeof window.scrollY === 'number' ? window.scrollY : 0;
      return want < 0 ? Math.max(-sy, want) : 0;
    }
  }
  return 0;
}

function glideScroll(stage: HTMLElement, deltaY: number, dur: number): void {
  scrolling.get(stage)?.();
  scrolling.delete(stage);
  if (Math.abs(deltaY) < 1 || typeof window === 'undefined' || typeof window.scrollBy !== 'function')
    return;
  if (!dur || typeof requestAnimationFrame !== 'function') {
    window.scrollBy({ top: deltaY, behavior: 'auto' });
    return;
  }
  let rafId = 0;
  let applied = 0;
  let startTs = -1;
  const off = new AbortController();
  const stop = (): void => {
    if (rafId) cancelAnimationFrame(rafId);
    off.abort();
    if (scrolling.get(stage) === stop) scrolling.delete(stage);
  };
  addEventListener('wheel', stop, { passive: true, once: true, signal: off.signal });
  addEventListener('touchstart', stop, { passive: true, once: true, signal: off.signal });
  const step = (now: number): void => {
    if (startTs < 0) startTs = now;
    const k = Math.min(1, (now - startTs) / dur);
    const target = deltaY * easeOut(k);
    const inc = target - applied;
    if (Math.abs(inc) >= 0.5 || k >= 1) {
      window.scrollBy({ top: inc, behavior: 'auto' });
      applied = target;
    }
    if (k < 1) rafId = requestAnimationFrame(step);
    else stop();
  };
  scrolling.set(stage, stop);
  rafId = requestAnimationFrame(step);
}

/**
 * Runs `mutate` (which changes the stage's content) and animates the stage from its old height
 * to its new one while smoothly keeping the card anchored in the reader's viewport.
 */
export function glideHeight(
  stage: HTMLElement,
  mutate: () => void,
  tier: EngineTier,
  onFinish?: () => void,
): void {
  const dur = osReducedMotion() ? 0 : GLIDE_MS[tier];
  const prev = running.get(stage);
  scrolling.get(stage)?.();
  const startRect = stage.getBoundingClientRect();
  const startH = startRect.height;
  const startTop = startRect.top;
  if (!dur || typeof stage.animate !== 'function') {
    prev?.cancel();
    release(stage);
    mutate();
    const endH = stage.getBoundingClientRect().height;
    glideScroll(stage, scrollDelta(startTop, startH, endH), 0);
    onFinish?.();
    return;
  }
  prev?.cancel();
  stage.style.overflow = 'hidden';
  stage.style.height = `${startH}px`;
  mutate();
  stage.style.height = 'auto';
  const endH = stage.getBoundingClientRect().height;
  if (Math.abs(endH - startH) < 1) {
    release(stage);
    onFinish?.();
    return;
  }
  stage.style.height = `${endH}px`;
  const anim = stage.animate([{ height: `${startH}px` }, { height: `${endH}px` }], {
    duration: dur,
    easing: GLIDE_EASE,
  });
  running.set(stage, anim);
  glideScroll(stage, scrollDelta(startTop, startH, endH), dur);
  const done = (): void => {
    if (running.get(stage) === anim) release(stage);
    onFinish?.();
  };
  anim.onfinish = done;
  anim.oncancel = done;
}
