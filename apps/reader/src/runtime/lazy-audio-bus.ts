// Lazy proxy over createAudioBus(): keeps audio-bus.ts (~1.5 KB gz) out of Initial Reader JS on
// Shelf / TOC / prose-only chapters. Call preload() before user gestures (curtain / preview /
// settings) so unlock(true) runs synchronously inside the tap handler.
import type { AmbientOptions } from '@kn/core/renderer';
import type { AmbientBuilder, AudioBus, StingerSampleOptions } from './audio-bus.ts';

export function createLazyAudioBus(): AudioBus {
  let real: AudioBus | null = null;
  let loading: Promise<AudioBus> | null = null;
  let pendingSound = true;
  let pendingCalm = false;
  let pendingUnlock: boolean | null = null;
  let pendingBed: {
    key: string;
    urls: readonly string[];
    fallback: AmbientBuilder;
    options: AmbientOptions;
  } | null = null;

  const ensure = (): Promise<AudioBus> => {
    if (real) return Promise.resolve(real);
    loading ??= import('./audio-bus.ts').then((m) => {
      const b = m.createAudioBus();
      b.setSound(pendingSound);
      b.setCalm(pendingCalm);
      if (pendingUnlock !== null) b.unlock(pendingUnlock);
      if (pendingBed) {
        b.setAmbientSample(pendingBed.key, pendingBed.urls, pendingBed.fallback, pendingBed.options);
        pendingBed = null;
      }
      real = b;
      return b;
    });
    return loading;
  };

  return {
    get context() {
      return real?.context ?? null;
    },
    get sfx() {
      return real?.sfx ?? null;
    },
    get ambience() {
      return real?.ambience ?? null;
    },
    get unlocked() {
      return real ? real.unlocked : pendingUnlock !== null;
    },
    async preload() {
      await ensure();
    },
    unlock(sound) {
      if (real) return real.unlock(sound);
      pendingSound = sound;
      pendingUnlock = sound;
      if (sound) void ensure();
    },
    setSound(on) {
      pendingSound = on;
      if (real) real.setSound(on);
      else if (on && pendingUnlock !== null) void ensure();
    },
    setCalm(on) {
      pendingCalm = on;
      real?.setCalm(on);
    },
    setAmbient(key, build, options) {
      this.setAmbientSample(key, [], build, options);
    },
    setAmbientSample(key, urls, fallback, options) {
      if (real) return real.setAmbientSample(key, urls, fallback, options);
      pendingBed = { key, urls, fallback, options };
      void ensure();
    },
    stopAmbient(fadeSeconds) {
      pendingBed = null;
      real?.stopAmbient(fadeSeconds);
    },
    duck(amount, seconds) {
      real?.duck(amount, seconds);
    },
    playStingerSample(key, urls, fallback, options?: StingerSampleOptions) {
      if (real) return real.playStingerSample(key, urls, fallback, options);
      void ensure().then((b) => b.playStingerSample(key, urls, fallback, options));
    },
  };
}
