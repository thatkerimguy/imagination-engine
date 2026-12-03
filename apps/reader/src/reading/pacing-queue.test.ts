// @vitest-environment happy-dom
// OVERHAUL-07C-2.1 §1.3: three-class viewport-aware cue queue (passive / sequenced / interactive).
import type { Block, CueBlock } from '@kn/core/guard';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BlockHost } from '../runtime/block-host.ts';
import { classifyCue } from './cue-class.ts';
import { Pacer } from './pacing.ts';

type IOCb = (entries: Partial<IntersectionObserverEntry>[]) => void;
const ioCallbacks: IOCb[] = [];

beforeEach(() => {
  vi.useFakeTimers();
  ioCallbacks.length = 0;
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb: IOCb) {
        ioCallbacks.push(cb);
      }
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    },
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

const ENGINES: Record<string, string> = { chat: 'chat-thread', dice: 'bespoke-3d' };
Object.assign(ENGINES, { seal: 'tactile-reveal', hud: 'frame-hud' });
const ULID = ['01M7WD7TG0SRH8FFJAF28FHTHC', '01M7WD7TG1R63M5MJ69NG6995F'];
ULID.push('01M7WD7TG2E6A9YY5JE036YWV9');
const cue = (bp: string, n: number): CueBlock =>
  ({ id: ULID[n]!, kind: 'cue', blueprintId: bp, version: 1, props: {} }) as CueBlock;

interface Rig {
  pacer: Pacer;
  elements: HTMLElement[];
  log: Array<[string, number]>;
  resolve: Map<string, () => void>;
  see(i: number): void;
}

async function rig(ids: string[], pending: string[]): Promise<Rig> {
  const blocks: Block[] = ids.map(cue);
  const elements = blocks.map(() => document.createElement('div'));
  document.body.append(...elements);
  const log: Array<[string, number]> = [];
  const resolve = new Map<string, () => void>();
  const pacer = new Pacer({
    blocks,
    elements,
    tier: 'high',
    restoreIndex: null,
    engineOf: (b) => ENGINES[b.blueprintId] ?? null,
    createHost: (block): BlockHost => ({
      mount: async () => true,
      trigger: () => {
        log.push([block.blueprintId, Date.now()]);
        if (!pending.includes(block.blueprintId)) return Promise.resolve();
        return new Promise<void>((r) => resolve.set(block.blueprintId, r));
      },
      dispose: () => {},
    }),
    onPosition: () => {},
    onFinished: () => {},
    onLastSegment: () => {},
  });
  await pacer.start();
  // Third IO registered in the Pacer constructor is `visible`.
  const see = (i: number): void =>
    ioCallbacks[2]!([{ isIntersecting: true, target: elements[i]! }]);
  return { pacer, elements, log, resolve, see };
}

const at = (log: Array<[string, number]>, id: string): number | undefined =>
  log.find(([b]) => b === id)?.[1];

describe('classifyCue', () => {
  it('partitions engines into passive, sequenced and interactive', () => {
    const of = (b: CueBlock): string | null => ENGINES[b.blueprintId] ?? null;
    expect(classifyCue(cue('chat', 0), undefined, of)).toBe('sequenced');
    expect(classifyCue(cue('dice', 0), undefined, of)).toBe('sequenced');
    expect(classifyCue(cue('seal', 0), undefined, of)).toBe('interactive');
    expect(classifyCue(cue('hud', 0), undefined, of)).toBe('passive');
    expect(classifyCue(cue('unknown', 0), undefined, of)).toBe('passive');
    expect(classifyCue(cue('hud', 0), () => true, of)).toBe('interactive');
  });
});

describe('Pacer three-class queue', () => {
  it('waits for chat-thread plus a 250 ms breath before bespoke-3d', async () => {
    const r = await rig(['chat', 'dice'], ['chat']);
    const t0 = Date.now();
    r.see(1);
    await vi.advanceTimersByTimeAsync(1000);
    expect(r.log.map(([b]) => b)).toEqual(['chat']);
    r.resolve.get('chat')!();
    await vi.advanceTimersByTimeAsync(249);
    expect(at(r.log, 'dice')).toBeUndefined();
    await vi.advanceTimersByTimeAsync(1);
    expect(at(r.log, 'dice')! - t0).toBe(1250);
    r.pacer.dispose();
  });

  it('caps a stuck chat-thread at 5000 ms + 250 ms breath', async () => {
    const r = await rig(['chat', 'dice'], ['chat']);
    const t0 = Date.now();
    r.see(1);
    await vi.advanceTimersByTimeAsync(5249);
    expect(at(r.log, 'dice')).toBeUndefined();
    await vi.advanceTimersByTimeAsync(1);
    expect(at(r.log, 'dice')! - t0).toBe(5250);
    r.pacer.dispose();
  });

  it('never stalls downstream cues behind an untapped tactile-reveal', async () => {
    const r = await rig(['seal', 'dice'], ['seal']);
    const t0 = Date.now();
    r.see(1);
    await vi.advanceTimersByTimeAsync(0);
    expect(r.log.map(([b, t]) => [b, t - t0])).toEqual([
      ['seal', 0],
      ['dice', 0],
    ]);
    r.pacer.dispose();
  });

  it('fires passive frame-hud immediately while chat-thread plays', async () => {
    const r = await rig(['chat', 'hud', 'dice'], ['chat']);
    const t0 = Date.now();
    r.see(2);
    await vi.advanceTimersByTimeAsync(0);
    expect(at(r.log, 'hud')! - t0).toBe(0);
    expect(at(r.log, 'dice')).toBeUndefined();
    r.pacer.dispose();
  });

  it('advances the queue when the active sequenced cue is tapped', async () => {
    const r = await rig(['chat', 'dice'], ['chat']);
    const t0 = Date.now();
    r.see(1);
    await vi.advanceTimersByTimeAsync(400);
    r.elements[0]!.dispatchEvent(new Event('click'));
    await vi.advanceTimersByTimeAsync(250);
    expect(at(r.log, 'dice')! - t0).toBe(650);
    r.pacer.dispose();
  });

  it('dispose() aborts pending timers so nothing fires afterwards', async () => {
    const r = await rig(['chat', 'dice'], ['chat']);
    r.see(1);
    await vi.advanceTimersByTimeAsync(100);
    r.pacer.dispose();
    await vi.advanceTimersByTimeAsync(10000);
    expect(r.log.map(([b]) => b)).toEqual(['chat']);
    expect(vi.getTimerCount()).toBe(0);
  });
});
