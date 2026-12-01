// @vitest-environment happy-dom
// OVERHAUL-07B handset fix: the high tier's first-frame watchdog. A WebGL stage that never paints
// (Android 15 handset: no 3D dice, blank 68 px bar) must land the full settled plaque within
// WATCHDOG_MS, and a stage that does paint must never be interrupted.
import { afterEach, describe, expect, it, vi } from 'vitest';
import engine, { WATCHDOG_MS } from './bespoke-3d/index.ts';
import { CSS } from './bespoke-3d/styles.ts';
import { BATCH_D } from './blueprints/batch-d.ts';
import { createTestContext, type TestContext } from './shared/test-context.ts';
import type { Running } from './bespoke-3d/types.ts';

const h = vi.hoisted(() => ({
  framed: false,
  stops: 0,
  last: null as null | { resolve: () => void },
}));

vi.mock('./bespoke-3d/dice/high.ts', () => ({
  playDiceHigh: (): Running => {
    let resolve: () => void = () => undefined;
    const done = new Promise<void>((r) => (resolve = r));
    h.last = { resolve };
    return {
      done,
      framed: h.framed,
      values: [6, 6],
      stop: () => {
        h.stops++;
        resolve();
      },
    };
  },
}));

const live: TestContext[] = [];
afterEach(() => {
  for (const t of live.splice(0)) t.dispose();
  document.body.replaceChildren();
  vi.restoreAllMocks();
  h.framed = false;
  h.stops = 0;
});

function mountDice() {
  const t = createTestContext('high', 'heirloom-chronicle');
  live.push(t);
  const host = document.createElement('div');
  document.body.append(host);
  const b = BATCH_D.find((x) => x.id === 'dice-throw-3d')!;
  const inst = engine.mount(
    host,
    b,
    { ...b.defaultProps, values: ['6', '6'], trigger: 'auto' },
    t.ctx,
  );
  return { t, inst, root: host.firstElementChild as HTMLElement };
}
const tick = async (t: TestContext, ms: number): Promise<void> => {
  for (let i = 0; i < 10; i++) {
    await new Promise((r) => setTimeout(r, 0));
    t.advance(ms / 10);
  }
};

describe('bespoke-3d first-frame watchdog', () => {
  it('renders resting inline SVG faces from Frame 0 and marks data-settled=true on land', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { t, inst, root } = mountDice();
    // Frame 0: resting SVG plaque is populated before trigger/settle.
    expect(root.dataset.state).toBe('resting');
    expect(root.querySelectorAll('.kn-e-bespoke-3d__faces svg')).toHaveLength(2);
    void inst.trigger?.();
    await tick(t, WATCHDOG_MS + 50);
    expect(h.stops).toBe(1);
    expect(root.dataset.state).toBe('done');
    expect(root.dataset.settled).toBe('true');
    expect(root.querySelectorAll('.kn-e-bespoke-3d__faces svg')).toHaveLength(2);
    expect(root.querySelector('.kn-e-bespoke-3d__result')?.textContent).toContain('[6, 6]');
    expect(warn.mock.calls.some((c) => String(c[0]).includes('no WebGL frame'))).toBe(true);
  });

  it('never interrupts a stage that has drawn a frame', async () => {
    h.framed = true;
    const { t, inst, root } = mountDice();
    void inst.trigger?.();
    await tick(t, WATCHDOG_MS * 2);
    expect(h.stops).toBe(0);
    expect(root.dataset.state).not.toBe('done');
    h.last?.resolve();
    await tick(t, 10);
    expect(root.dataset.state).toBe('done');
  });

  it('keeps the plaque >= 110 px and the result pill glued to "on"', () => {
    expect(CSS).toContain('.kn-e-bespoke-3d{min-height:110px}');
    expect(CSS).toMatch(/__tail\{white-space:nowrap\}|__tail\{[^}]*white-space:nowrap/);
  });
});
