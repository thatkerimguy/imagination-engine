// @vitest-environment happy-dom
// OVERHAUL-07C-2 tests: CC0 sample-backed AudioBus with procedural fallback + Layer 2 Scene Atmosphere.
import type { Block } from '@kn/core/guard';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAudioBus } from './audio-bus.ts';
import { mountSceneAtmosphere, resolveAtmosphereAt } from './scene-atmosphere.ts';
import { dispatchTierChange } from './tier-bus.ts';

class FakeGain {
  gain = {
    value: 1,
    setValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    setTargetAtTime: vi.fn(),
    cancelScheduledValues: vi.fn(),
  };
  connect = vi.fn();
  disconnect = vi.fn();
}

class FakeBufferSource {
  buffer: unknown = null;
  loop = false;
  onended: (() => void) | null = null;
  connect = vi.fn();
  start = vi.fn();
  stop = vi.fn();
}

class FakeAudioContext {
  currentTime = 0;
  sampleRate = 44100;
  destination = {};
  sources: FakeBufferSource[] = [];
  decodeAudioData = vi.fn(async () => ({ duration: 2 }) as unknown as AudioBuffer);
  createGain = vi.fn(() => new FakeGain() as unknown as GainNode);
  createBuffer = vi.fn(() => ({}) as unknown as AudioBuffer);
  createBufferSource = vi.fn(() => {
    const s = new FakeBufferSource();
    this.sources.push(s);
    return s as unknown as AudioBufferSourceNode;
  });
  resume = vi.fn(async () => undefined);
  suspend = vi.fn(async () => undefined);
}

type IOCb = (entries: Partial<IntersectionObserverEntry>[]) => void;
const ioCallbacks: IOCb[] = [];
let fakeCtx: FakeAudioContext;

beforeEach(() => {
  ioCallbacks.length = 0;
  fakeCtx = new FakeAudioContext();
  vi.stubGlobal(
    'AudioContext',
    vi.fn(function () {
      return fakeCtx;
    }),
  );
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
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

describe('CC0 AudioBus sample + procedural fallback', () => {
  it('uses procedural fallback immediately when no sample URLs are registered', () => {
    const bus = createAudioBus();
    bus.unlock(true);
    const stop = vi.fn();
    const fallback = vi.fn(() => ({ stop }));
    bus.setAmbientSample('scene:rain-on-tin', [], fallback, { volume: 0.5, fadeSeconds: 2 });
    expect(fallback).toHaveBeenCalledTimes(1);
    bus.stopAmbient(1);
    expect(stop).toHaveBeenCalledTimes(1);
  });

  it('decodes and loops CC0 sample when available, and falls back on fetch failure', async () => {
    const fetchMock = vi.fn(async (url: string) => ({
      ok: url.endsWith('.ogg'),
      arrayBuffer: async () => new ArrayBuffer(16),
    }));
    vi.stubGlobal('fetch', fetchMock);
    const bus = createAudioBus();
    bus.unlock(true);

    const fallback = vi.fn(() => ({ stop: vi.fn() }));
    bus.setAmbientSample('scene:rain-on-tin', ['./audio/rain-on-tin.ogg'], fallback, {
      volume: 0.5,
      fadeSeconds: 2,
    });
    await new Promise((r) => setTimeout(r, 15));
    expect(fetchMock).toHaveBeenCalledWith('./audio/rain-on-tin.ogg');
    expect(fakeCtx.decodeAudioData).toHaveBeenCalledTimes(1);
    expect(fallback).not.toHaveBeenCalled();
    expect(fakeCtx.sources.some((s) => s.loop)).toBe(true);

    // Offline / 404 sample falls back to procedural synth seamlessly.
    const offlineFallback = vi.fn(() => ({ stop: vi.fn() }));
    bus.setAmbientSample('scene:barroom-hum', ['./audio/missing.mp3'], offlineFallback, {
      volume: 0.4,
      fadeSeconds: 2,
    });
    await new Promise((r) => setTimeout(r, 15));
    expect(offlineFallback).toHaveBeenCalledTimes(1);
  });

  it('silences active beds and blocks stingers when Calm Mode / reduced tier triggers', () => {
    const bus = createAudioBus();
    bus.unlock(true);
    const stop = vi.fn();
    bus.setAmbientSample('scene:rain-on-tin', [], () => ({ stop }), { volume: 0.5, fadeSeconds: 2 });
    dispatchTierChange('reduced', true);
    expect(stop).toHaveBeenCalledTimes(1);
    expect(bus.context).toBeNull();
    const stingerFallback = vi.fn();
    bus.playStingerSample('stinger:bell', [], stingerFallback);
    expect(stingerFallback).not.toHaveBeenCalled();
  });
});

describe('Layer 2 Scene Atmosphere controller', () => {
  const blocks: Block[] = [
    { id: '01M7WD7TG0SRH8FFJAF28FHTHC', kind: 'prose', text: 'Opening.' },
    {
      id: '01M7WD7TG1R63M5MJ69NG6995F',
      kind: 'scene-break',
      label: 'Later',
      atmosphere: { audioPreset: 'barroom-hum', lightingPreset: 'crt-scanline' },
    },
    {
      id: '01M7WD7TG2E6A9YY5JE036YWV9',
      kind: 'scene-break',
      label: 'Silence',
      atmosphere: { audioPreset: 'none', lightingPreset: 'none' },
    },
  ];

  it('merges chapter atmosphere forward across scene breaks', () => {
    const init = resolveAtmosphereAt({ audioPreset: 'rain-on-tin' }, blocks, 0);
    expect(init).toEqual({ audioPreset: 'rain-on-tin' });
    const mid = resolveAtmosphereAt({ audioPreset: 'rain-on-tin' }, blocks, 1);
    expect(mid).toEqual({ audioPreset: 'barroom-hum', lightingPreset: 'crt-scanline' });
    const end = resolveAtmosphereAt({ audioPreset: 'rain-on-tin' }, blocks, 2);
    expect(end).toEqual({ audioPreset: 'none', lightingPreset: 'none' });
  });

  it('applies opening atmosphere, transitions on scene-break intersection, and cleans up with 0 leaks', () => {
    const root = document.createElement('main');
    const elements = blocks.map(() => document.createElement('div'));
    document.body.append(root);
    const bus = createAudioBus();
    const handle = mountSceneAtmosphere({
      root,
      blocks,
      elements,
      chapterAtmosphere: { audioPreset: 'rain-on-tin' },
      audio: bus,
      tier: 'high',
      calm: false,
      restoreIndex: null,
    });
    expect(root.dataset.sceneAudio).toBe('rain-on-tin');
    expect(document.querySelector('.kn-scene-lighting')).toBeNull();

    // Scroll into scene-break #1
    ioCallbacks[0]!([{ isIntersecting: true, target: elements[1]! }]);
    expect(root.dataset.sceneAudio).toBe('barroom-hum');
    expect(root.dataset.sceneLighting).toBe('crt-scanline');
    expect(document.querySelector('.kn-scene-lighting.is-on')).not.toBeNull();

    // Scroll into scene-break #2 ('none' clears lighting & audio)
    ioCallbacks[0]!([{ isIntersecting: true, target: elements[2]! }]);
    expect(root.dataset.sceneAudio).toBe('none');
    expect(document.querySelector('.kn-scene-lighting.is-on')).toBeNull();

    handle.dispose();
    expect(document.querySelector('.kn-scene-lighting')).toBeNull();
    expect(root.dataset.sceneAudio).toBeUndefined();
  });
});
