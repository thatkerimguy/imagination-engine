// One AudioContext for the whole reader: ambient bed (CC0 sample or procedural fallback,
// crossfaded & duckable) + one-shot SFX. Created only inside a user gesture (the chapter curtain),
// honoring Calm Mode, reduced tier, and iOS/Android WebView autoplay rules.
import type { AmbientOptions, AmbientSource, AudioBusAccess } from '@kn/core/renderer';
import { LIFECYCLE_EVENT, isAppActive } from './lifecycle.ts';
import { TIER_EVENT, type TierChange } from './tier-bus.ts';

export type AmbientBuilder = (ctx: AudioContext, out: AudioNode) => AmbientSource;

export interface StingerSampleOptions {
  gain?: number;
  duck?: number;
  duckSeconds?: number;
}
interface Bed { key: string; gain: GainNode; source: AmbientSource }
interface WantedBed { key: string; urls: readonly string[]; build: AmbientBuilder; options: AmbientOptions }

export interface AudioBus extends AudioBusAccess {
  unlock(sound: boolean): void;
  readonly unlocked: boolean;
  preload?(): Promise<void>;
  setSound(on: boolean): void;
  setCalm(on: boolean): void;
  setAmbientSample(key: string, urls: readonly string[], fallback: AmbientBuilder, options: AmbientOptions): void;
  playStingerSample(key: string, urls: readonly string[], fallback: (ctx: AudioContext, out: AudioNode) => void, options?: StingerSampleOptions): void;
}

export function createAudioBus(): AudioBus {
  let ctx: AudioContext | null = null;
  let sound = true;
  let calm = false;
  let unlocked = false;
  let master: GainNode | null = null;
  let ambientBus: GainNode | null = null;
  let sfx: GainNode | null = null;
  let bed: Bed | null = null;
  let bedSeq = 0;
  let wanted: WantedBed | null = null;
  const decodedCache = new WeakMap<AudioContext, Map<string, Promise<AudioBuffer | null>>>();

  const active = (): AudioContext | null => (sound && !calm && unlocked ? ctx : null);

  const decodeSample = (c: AudioContext, key: string, urls: readonly string[]): Promise<AudioBuffer | null> => {
    if (urls.length === 0 || typeof fetch !== 'function') return Promise.resolve(null);
    let map = decodedCache.get(c);
    if (!map) decodedCache.set(c, (map = new Map()));
    const cacheKey = `${key}:${urls.join('|')}`;
    const hit = map.get(cacheKey);
    if (hit) return hit;
    const task = (async (): Promise<AudioBuffer | null> => {
      for (const url of urls) {
        try {
          const res = await fetch(url);
          if (!res.ok) continue;
          return await c.decodeAudioData((await res.arrayBuffer()).slice(0));
        } catch {
          // Try next codec candidate or fall back to procedural synth.
        }
      }
      return null;
    })();
    map.set(cacheKey, task);
    return task;
  };

  const fadeOut = (seconds: number): void => {
    const c = ctx;
    if (!c || !bed) return;
    const old = bed;
    bed = null;
    const now = c.currentTime;
    const end = now + Math.max(0.05, seconds);
    old.gain.gain.cancelScheduledValues(now);
    old.gain.gain.setValueAtTime(Math.max(0.0001, old.gain.gain.value), now);
    old.gain.gain.exponentialRampToValueAtTime(0.0001, end);
    old.source.stop(end + 0.05);
    window.setTimeout(() => old.gain.disconnect(), (end - now) * 1000 + 200);
  };

  const mountBedSource = (
    c: AudioContext,
    key: string,
    build: AmbientBuilder,
    { volume, fadeSeconds }: AmbientOptions,
  ): void => {
    if (!ambientBus) return;
    const now = c.currentTime;
    const fade = Math.max(0.05, fadeSeconds);
    if (bed?.key === key) {
      bed.gain.gain.cancelScheduledValues(now);
      bed.gain.gain.setTargetAtTime(volume, now, fade / 3);
      return;
    }
    fadeOut(fade);
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume), now + fade);
    gain.connect(ambientBus);
    bed = { key, gain, source: build(c, gain) };
  };

  const startWanted = (req: WantedBed): void => {
    const c = active();
    if (!c || !ambientBus) return;
    const seq = ++bedSeq;
    if (req.urls.length === 0) {
      mountBedSource(c, req.key, req.build, req.options);
      return;
    }
    void decodeSample(c, req.key, req.urls).then((buf) => {
      if (seq !== bedSeq || !active() || !ambientBus) return;
      const builder: AmbientBuilder = buf
        ? (ac, out) => {
            const src = ac.createBufferSource();
            src.buffer = buf;
            src.loop = true;
            src.connect(out);
            src.start();
            return {
              stop(atTime: number) {
                try {
                  src.stop(atTime);
                } catch {
                  // Already stopped.
                }
              },
            };
          }
        : req.build;
      mountBedSource(c, req.key, builder, req.options);
    });
  };

  const syncPlayback = (): void => {
    if (!ctx) return;
    if (document.hidden || !isAppActive()) void ctx.suspend().catch(() => undefined);
    else if (sound && !calm && unlocked) void ctx.resume().catch(() => undefined);
  };
  document.addEventListener('visibilitychange', syncPlayback);
  window.addEventListener('pagehide', () => {
    if (ctx) void ctx.suspend().catch(() => undefined);
  });
  window.addEventListener(LIFECYCLE_EVENT, syncPlayback);

  const bus: AudioBus = {
    get context() {
      return active();
    },
    get sfx() {
      return active() ? sfx : null;
    },
    get ambience() {
      return active() ? ambientBus : null;
    },
    get unlocked() {
      return unlocked;
    },
    unlock(withSound) {
      sound = withSound;
      unlocked = true;
      if (!withSound) return;
      if (!ctx) {
        const Ctor =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return;
        ctx = new Ctor();
        master = ctx.createGain();
        master.connect(ctx.destination);
        ambientBus = ctx.createGain();
        ambientBus.connect(master);
        sfx = ctx.createGain();
        sfx.connect(master);
      }
      if (!document.hidden && isAppActive() && !calm) void ctx.resume().catch(() => undefined);
      const blip = ctx.createBufferSource();
      blip.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      blip.connect(ctx.destination);
      blip.start();
      if (wanted && !calm) startWanted(wanted);
    },
    setSound(on) {
      if (on && !ctx && unlocked) return bus.unlock(true);
      sound = on;
      if (!ctx || !master) return;
      master.gain.setTargetAtTime(on && !calm ? 1 : 0, ctx.currentTime, 0.08);
      if (on && !calm && wanted && !bed) startWanted(wanted);
    },
    setCalm(on) {
      calm = on;
      if (on) {
        bedSeq++;
        fadeOut(0.15);
        if (ctx && master) master.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
        return;
      }
      if (ctx && master) master.gain.setTargetAtTime(sound ? 1 : 0, ctx.currentTime, 0.08);
      if (sound && unlocked && wanted && !bed) startWanted(wanted);
    },
    setAmbient(key, build, options) {
      bus.setAmbientSample(key, [], build, options);
    },
    setAmbientSample(key, urls, fallback, options) {
      wanted = { key, urls, build: fallback, options };
      startWanted(wanted);
    },
    stopAmbient(fadeSeconds) {
      bedSeq++;
      wanted = null;
      fadeOut(fadeSeconds);
    },
    duck(amount, seconds) {
      const c = active();
      if (!c || !ambientBus) return;
      const g = ambientBus.gain;
      const now = c.currentTime;
      g.cancelScheduledValues(now);
      g.setTargetAtTime(1 - Math.min(0.9, amount), now, 0.05);
      g.setTargetAtTime(1, now + seconds, 0.4);
    },
    playStingerSample(key, urls, fallback, options = {}) {
      const c = active();
      if (!c || !sfx) return;
      const applyDuck = (): void => {
        if (options.duck && options.duck > 0) bus.duck(options.duck, options.duckSeconds ?? 0.6);
      };
      if (urls.length === 0) {
        applyDuck();
        fallback(c, sfx);
        return;
      }
      void decodeSample(c, key, urls).then((buf) => {
        const live = active();
        if (!live || !sfx) return;
        applyDuck();
        if (!buf) {
          fallback(live, sfx);
          return;
        }
        const g = live.createGain();
        g.gain.value = options.gain ?? 0.7;
        g.connect(sfx);
        const src = live.createBufferSource();
        src.buffer = buf;
        src.connect(g);
        src.onended = () => g.disconnect();
        src.start();
      });
    },
  };

  window.addEventListener(TIER_EVENT, (e) => {
    const d = (e as CustomEvent<TierChange>).detail;
    bus.setCalm(d.calm || d.tier === 'reduced');
  });

  return bus;
}
