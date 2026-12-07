import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAutosaver, type SaveStatus } from './autosave.ts';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('createAutosaver', () => {
  it('collapses rapid schedules into one save with the latest value', async () => {
    const save = vi.fn(async () => {});
    const statuses: SaveStatus[] = [];
    const saver = createAutosaver(save, (s) => statuses.push(s), 600);
    saver.schedule('a');
    saver.schedule('b');
    saver.schedule('c');
    await vi.advanceTimersByTimeAsync(599);
    expect(save).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(2);
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith('c');
    expect(statuses.at(-1)).toBe('saved');
  });

  it('reports pending -> saving -> saved', async () => {
    const statuses: SaveStatus[] = [];
    const saver = createAutosaver(
      async () => {},
      (s) => statuses.push(s),
    );
    saver.schedule(1);
    await vi.runAllTimersAsync();
    expect(statuses).toEqual(['pending', 'saving', 'saved']);
  });

  it('flush saves immediately', async () => {
    const save = vi.fn(async () => {});
    const saver = createAutosaver(save, () => {});
    saver.schedule(7);
    await saver.flush();
    expect(save).toHaveBeenCalledWith(7);
    await vi.runAllTimersAsync();
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('never overlaps a save in flight', async () => {
    const resolvers: (() => void)[] = [];
    let active = 0;
    let maxActive = 0;
    const order: string[] = [];
    const save = vi.fn(
      (v: string) =>
        new Promise<void>((resolve) => {
          active++;
          maxActive = Math.max(maxActive, active);
          order.push(v);
          resolvers.push(() => {
            active--;
            resolve();
          });
        }),
    );
    const saver = createAutosaver(save, () => {}, 100);
    saver.schedule('first');
    await vi.advanceTimersByTimeAsync(100);
    expect(save).toHaveBeenCalledTimes(1);
    saver.schedule('second');
    await vi.advanceTimersByTimeAsync(100);
    expect(save).toHaveBeenCalledTimes(1);
    resolvers[0]?.();
    await vi.advanceTimersByTimeAsync(0);
    expect(save).toHaveBeenCalledTimes(2);
    resolvers[1]?.();
    await vi.runAllTimersAsync();
    expect(order).toEqual(['first', 'second']);
    expect(maxActive).toBe(1);
  });

  it('reports error status on rejection', async () => {
    const boom = new Error('boom');
    const onStatus = vi.fn();
    const saver = createAutosaver(() => Promise.reject(boom), onStatus);
    saver.schedule(1);
    await vi.runAllTimersAsync();
    expect(onStatus).toHaveBeenLastCalledWith('error', boom);
  });

  it('dispose cancels a pending save', async () => {
    const save = vi.fn(async () => {});
    const saver = createAutosaver(save, () => {});
    saver.schedule(1);
    saver.dispose();
    await vi.runAllTimersAsync();
    expect(save).not.toHaveBeenCalled();
  });

  it('defaults to 1000 ms idle debounce across typing and boundary edits', async () => {
    const save = vi.fn(async () => {});
    const saver = createAutosaver(save, () => {});
    saver.schedule('typing');
    await vi.advanceTimersByTimeAsync(700);
    // Boundary formatting tap resets the 1000 ms idle timer rather than writing immediately.
    saver.schedule('formatted');
    await vi.advanceTimersByTimeAsync(999);
    expect(save).not.toHaveBeenCalled();
    expect(saver.hasPending()).toBe(true);
    await vi.advanceTimersByTimeAsync(1);
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith('formatted');
    expect(saver.hasPending()).toBe(false);
  });

  it('flushes silently at the 10,000 ms max-wait cap during nonstop typing', async () => {
    const save = vi.fn(async () => {});
    const saver = createAutosaver(save, () => {}, { delayMs: 1000, maxWaitMs: 10_000 });
    for (let i = 1; i <= 20; i++) {
      saver.schedule(`v${i}`);
      await vi.advanceTimersByTimeAsync(500);
    }
    // 20 × 500 ms = 10,000 ms of continuous typing without a 1 s pause -> safety cap flushed.
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith('v20');
  });

  it('flushes immediately and clears pending state on exit or AppState background', async () => {
    const save = vi.fn(async () => {});
    const saver = createAutosaver(save, () => {}, { delayMs: 1000, maxWaitMs: 10_000 });
    saver.schedule('unsaved');
    await vi.advanceTimersByTimeAsync(200);
    expect(save).not.toHaveBeenCalled();
    expect(saver.hasPending()).toBe(true);
    // Simulates beforeRemove / AppState background flush.
    await saver.flush();
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith('unsaved');
    expect(saver.hasPending()).toBe(false);
    await vi.advanceTimersByTimeAsync(15_000);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('retains failed draft so flush retries and saves cleanly', async () => {
    let failOnce = true;
    const save = vi.fn(async () => {
      if (failOnce) {
        failOnce = false;
        throw new Error('disk full');
      }
    });
    const statuses: SaveStatus[] = [];
    const saver = createAutosaver(save, (s) => statuses.push(s), 100);
    saver.schedule('precious');
    await vi.advanceTimersByTimeAsync(100);
    expect(statuses.at(-1)).toBe('error');
    expect(saver.hasPending()).toBe(true);
    await saver.flush();
    expect(save).toHaveBeenCalledTimes(2);
    expect(save).toHaveBeenLastCalledWith('precious');
    expect(saver.hasPending()).toBe(false);
    expect(statuses.at(-1)).toBe('saved');
  });

  it('loops while edits arrive mid-flush so flush resolves with latest draft saved', async () => {
    const saved: string[] = [];
    let releaseFirst: () => void = () => {};
    const save = vi.fn(async (v: string) => {
      if (v === 'v1') {
        await new Promise<void>((r) => {
          releaseFirst = r;
        });
      }
      saved.push(v);
    });
    const saver = createAutosaver(save, () => {}, 100);
    saver.schedule('v1');
    const p = saver.flush();
    saver.schedule('v2');
    releaseFirst();
    await p;
    expect(saved).toEqual(['v1', 'v2']);
    expect(saver.hasPending()).toBe(false);
  });
});
