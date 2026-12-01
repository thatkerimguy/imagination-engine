// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readActions, readPages, readViews } from './multi-view.ts';
import { GLIDE_EASE, glideHeight } from './stage-glide.ts';

function stageWith(heights: number[]): { stage: HTMLElement; animate: ReturnType<typeof vi.fn> } {
  const stage = document.createElement('div');
  let i = 0;
  stage.getBoundingClientRect = () =>
    ({ height: heights[Math.min(i++, heights.length - 1)] }) as DOMRect;
  const anim = { cancel: vi.fn(), onfinish: null, oncancel: null } as unknown as Animation;
  const animate = vi.fn(() => anim);
  stage.animate = animate as unknown as HTMLElement['animate'];
  return { stage, animate };
}

afterEach(() => vi.unstubAllGlobals());

describe('glideHeight', () => {
  it('animates from the old to the new height with the shared ease on high', () => {
    const { stage, animate } = stageWith([100, 180]);
    const mutate = vi.fn();
    glideHeight(stage, mutate, 'high');
    expect(mutate).toHaveBeenCalledOnce();
    expect(animate).toHaveBeenCalledWith([{ height: '100px' }, { height: '180px' }], {
      duration: 300,
      easing: GLIDE_EASE,
    });
    expect(stage.style.overflow).toBe('hidden');
  });

  it('uses 160 ms on lite', () => {
    const { stage, animate } = stageWith([100, 60]);
    glideHeight(stage, () => {}, 'lite');
    expect(animate.mock.calls[0]?.[1]).toMatchObject({ duration: 160 });
  });

  it('is instant on reduced and leaves no inline height behind', () => {
    const { stage, animate } = stageWith([100, 180]);
    const mutate = vi.fn();
    glideHeight(stage, mutate, 'reduced');
    expect(mutate).toHaveBeenCalledOnce();
    expect(animate).not.toHaveBeenCalled();
    expect(stage.style.height).toBe('');
  });

  it('is instant when the OS asks for reduced motion', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const { stage, animate } = stageWith([100, 180]);
    glideHeight(stage, () => {}, 'high');
    expect(animate).not.toHaveBeenCalled();
  });

  it('skips the animation when the height does not change', () => {
    const { stage, animate } = stageWith([120, 120]);
    glideHeight(stage, () => {}, 'high');
    expect(animate).not.toHaveBeenCalled();
    expect(stage.style.height).toBe('');
  });

  it('cancels a running glide before starting the next', () => {
    const { stage, animate } = stageWith([100, 180, 180, 90]);
    glideHeight(stage, () => {}, 'high');
    const first = animate.mock.results[0]?.value as Animation;
    glideHeight(stage, () => {}, 'high');
    expect(first.cancel).toHaveBeenCalled();
    expect(animate).toHaveBeenCalledTimes(2);
  });

  it('follows expand and shrink cleanly in the viewport (0 ms jump on reduced)', () => {
    const scrollBy = vi.fn();
    vi.stubGlobal('innerHeight', 800);
    vi.stubGlobal('scrollY', 500);
    vi.stubGlobal('scrollBy', scrollBy);

    // Expand past bottom edge -> scrolls down keeping header >= 64 px
    const expandStage = document.createElement('div');
    let ei = 0;
    const expandRects = [
      { top: 400, height: 120 },
      { top: 400, height: 520 },
    ];
    expandStage.getBoundingClientRect = () =>
      expandRects[Math.min(ei++, expandRects.length - 1)] as DOMRect;
    glideHeight(expandStage, () => {}, 'reduced');
    expect(scrollBy).toHaveBeenLastCalledWith({ top: 144, behavior: 'auto' });

    // Shrink while top is scrolled above header -> scrolls back up
    const shrinkStage = document.createElement('div');
    let si = 0;
    const shrinkRects = [
      { top: -200, height: 700 },
      { top: -200, height: 180 },
    ];
    shrinkStage.getBoundingClientRect = () =>
      shrinkRects[Math.min(si++, shrinkRects.length - 1)] as DOMRect;
    glideHeight(shrinkStage, () => {}, 'reduced');
    expect(scrollBy).toHaveBeenLastCalledWith({ top: -264, behavior: 'auto' });
  });
});

describe('multi-view readers', () => {
  it('reads tab views and needs at least two', () => {
    expect(readViews({ views: [{ label: 'Stats', lines: 'STR 9\nDEX 12' }] })).toEqual([]);
    const v = readViews({
      views: [
        { label: 'Stats', lines: 'STR 9\n\n DEX 12 ', badge: 'LV 4' },
        { label: 'Skills', lines: 'Parry' },
        { label: '', lines: 'dropped' },
      ],
    });
    expect(v).toEqual([
      { label: 'Stats', lines: ['STR 9', 'DEX 12'], badge: 'LV 4' },
      { label: 'Skills', lines: ['Parry'] },
    ]);
  });

  it('reads document pages and tap-to-inspect actions', () => {
    expect(readPages({ pages: [{ body: 'one' }, { heading: 'II', body: 'two' }] })).toEqual([
      { body: 'one' },
      { heading: 'II', body: 'two' },
    ]);
    expect(readPages({})).toEqual([]);
    expect(
      readActions({ actions: [{ label: 'Inspect', reveal: 'A brass key.' }, { label: 'x' }] }),
    ).toEqual([{ label: 'Inspect', reveal: 'A brass key.' }]);
  });
});
