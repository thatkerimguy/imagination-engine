// Layer 2 Scene Atmosphere runtime (lazy-loaded only for chapters with atmosphere metadata).
// Smoothly crossfades invisible chapter/scene-break audio, particles, and lighting without
// injecting visible block cards into prose. Honors Calm Mode, reduced tier, and page lifecycle.
import type { AtmosphereMeta, Block } from '@kn/core/guard';
import type { QualityTier } from '@kn/core/renderer';
import {
  findAudioPreset,
  findLightingPreset,
  findParticlePreset,
  type ParticlePresetSpec,
} from '@kn/engines/atmosphere';
import { ensureAtmosphereStyle, SAMPLE_URLS } from './scene-atmosphere-assets.ts';
import type { AudioBus } from './audio-bus.ts';
import { DNA_EVENT } from './dna-bus.ts';
import { isAppActive, LIFECYCLE_EVENT } from './lifecycle.ts';
import { TIER_EVENT, type TierChange } from './tier-bus.ts';

const ROLE_VAR: Record<ParticlePresetSpec['colorRole'], [string, string]> = {
  primary: ['--dna-accent', '#4fd1c5'],
  secondary: ['--dna-accent-2', '#b794f4'],
  warning: ['--dna-warn', '#f6ad55'],
  neutral: ['--dna-muted', '#a0aec0'],
};

export interface SceneAtmosphereOptions {
  root: HTMLElement;
  blocks: readonly Block[];
  elements: readonly HTMLElement[];
  chapterAtmosphere?: AtmosphereMeta;
  audio: AudioBus;
  tier: QualityTier;
  calm: boolean;
  restoreIndex: number | null;
}

export interface SceneAtmosphereHandle { dispose(): void }

/** Merges chapter-opening atmosphere with scene-break deltas up to `maxIndex`. */
export function resolveAtmosphereAt(
  chapterAtmosphere: AtmosphereMeta | undefined,
  blocks: readonly Block[],
  maxIndex: number,
): AtmosphereMeta {
  const out: AtmosphereMeta = {};
  const apply = (m?: AtmosphereMeta): void => {
    if (!m) return;
    if (m.audioPreset !== undefined) out.audioPreset = m.audioPreset;
    if (m.particlePreset !== undefined) out.particlePreset = m.particlePreset;
    if (m.lightingPreset !== undefined) out.lightingPreset = m.lightingPreset;
  };
  apply(chapterAtmosphere);
  for (let i = 0; i <= maxIndex && i < blocks.length; i++) {
    const b = blocks[i];
    if (b?.kind === 'scene-break' && b.atmosphere) apply(b.atmosphere);
  }
  return out;
}

export function mountSceneAtmosphere(opts: SceneAtmosphereOptions): SceneAtmosphereHandle {
  ensureAtmosphereStyle();
  const ac = new AbortController();
  const { signal } = ac;
  let tier: QualityTier = opts.calm ? 'reduced' : opts.tier;
  let calm = opts.calm;
  let paused = !isAppActive() || document.hidden;
  let disposed = false;

  const current: AtmosphereMeta = {};
  let particleWrap: HTMLElement | null = null;
  let lightingEl: HTMLElement | null = null;
  let rafId = 0;
  let activeParticle: ParticlePresetSpec | null = null;
  let particleSeq = 0;

  const isStill = (): boolean => tier === 'reduced' || calm;

  const stopParticles = (): void => {
    particleSeq++;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    particleWrap?.classList.remove('is-on');
  };

  const applyAudio = (presetId?: string): void => {
    const next = presetId ?? 'none';
    if (current.audioPreset === next) return;
    current.audioPreset = next;
    opts.root.dataset.sceneAudio = next;
    const spec = findAudioPreset(next);
    if (!spec) return opts.audio.stopAmbient(1.5);
    const urls = SAMPLE_URLS.get(spec.id) ?? [];
    void import('@kn/engines/audio-bed/scenes').then(({ SCENES, buildBed }) => {
      if (disposed || current.audioPreset !== next) return;
      const def = SCENES[spec.scene];
      opts.audio.setAmbientSample(
        `scene:${spec.id}`,
        urls,
        (c, out) => {
          const built = buildBed(c, out, def);
          built.level.gain.setValueAtTime(def.level * 0.6, c.currentTime);
          return { stop: (atTime) => built.stop(atTime) };
        },
        { volume: spec.volume, fadeSeconds: spec.fadeSeconds },
      );
    });
  };

  const startParticleLoop = (spec: ParticlePresetSpec): void => {
    stopParticles();
    if (disposed || isStill() || paused) return;
    const seq = ++particleSeq;
    void import('@kn/engines/particle-field/sim').then(({ paint, spawn, step }) => {
      if (disposed || seq !== particleSeq || isStill() || paused) return;
      if (!particleWrap) {
        particleWrap = document.createElement('div');
        particleWrap.className = 'kn-scene-particles';
        particleWrap.setAttribute('aria-hidden', 'true');
        particleWrap.append(document.createElement('canvas'));
        document.body.append(particleWrap);
      }
      const canvas = particleWrap.querySelector('canvas')!;
      let g: CanvasRenderingContext2D | null = null;
      try { g = canvas.getContext('2d'); } catch { g = null; }
      if (!g) return;
      const sizeCanvas = (): [number, number] => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = window.innerWidth || 390;
        const h = window.innerHeight || 844;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        return [w, h];
      };
      let [w, h] = sizeCanvas();
      const [varName, fallbackColor] = ROLE_VAR[spec.colorRole];
      const readTheme = (): void => {
        color = getComputedStyle(opts.root).getPropertyValue(varName).trim() || fallbackColor;
        light = document.documentElement.dataset.theme === 'warm';
      };
      let color = fallbackColor;
      let light = false;
      readTheme();
      const loopAc = new AbortController();
      signal.addEventListener('abort', () => loopAc.abort(), { once: true });
      window.addEventListener('resize', () => (seq !== particleSeq ? loopAc.abort() : ([w, h] = sizeCanvas())), { signal: loopAc.signal });
      window.addEventListener(DNA_EVENT, () => (seq !== particleSeq ? loopAc.abort() : readTheme()), { signal: loopAc.signal });
      const ps = Array.from({ length: Math.min(spec.density, tier === 'high' ? 40 : 16) }, () => spawn(spec.preset, w, h, true));
      particleWrap.classList.add('is-on');
      let last: number | null = null;
      const tick = (t: number): void => {
        if (disposed || seq !== particleSeq || isStill() || paused) return loopAc.abort();
        const dt = last === null ? 16 : Math.min(50, t - last);
        last = t;
        for (const p of ps) step(p, spec.preset, dt / 1000, spec.wind, spec.speed, w, h);
        g.clearRect(0, 0, w, h);
        paint(g, ps, spec.preset, color, h, light);
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    });
  };

  const applyParticles = (presetId?: string): void => {
    const next = presetId ?? 'none';
    if (current.particlePreset === next) return;
    current.particlePreset = next;
    opts.root.dataset.sceneParticles = next;
    activeParticle = findParticlePreset(next);
    if (!activeParticle) return stopParticles();
    startParticleLoop(activeParticle);
  };

  const mountLightingEl = (spec: NonNullable<ReturnType<typeof findLightingPreset>>): void => {
    if (!lightingEl) {
      lightingEl = document.createElement('div');
      lightingEl.className = 'kn-scene-lighting';
      lightingEl.setAttribute('aria-hidden', 'true');
      opts.root.append(lightingEl);
    }
    lightingEl.dataset.lighting = spec.id;
    lightingEl.style.setProperty('--kn-l-i', String(spec.intensity));
    lightingEl.classList.add('is-on');
  };

  const applyLighting = (presetId?: string): void => {
    const next = presetId ?? 'none';
    if (current.lightingPreset === next) return;
    current.lightingPreset = next;
    opts.root.dataset.sceneLighting = next;
    const spec = findLightingPreset(next);
    if (!spec || isStill()) return void lightingEl?.classList.remove('is-on');
    mountLightingEl(spec);
  };

  const applyMeta = (meta: AtmosphereMeta): void => {
    applyAudio(meta.audioPreset);
    applyParticles(meta.particlePreset);
    applyLighting(meta.lightingPreset);
  };

  applyMeta(resolveAtmosphereAt(opts.chapterAtmosphere, opts.blocks, opts.restoreIndex ?? -1));

  let io: IntersectionObserver | null = null;
  const breakIndices = opts.blocks.flatMap((b, i) => (b.kind === 'scene-break' && b.atmosphere ? [i] : []));
  const syncScrollAtmosphere = (): void => {
    const line = (window.innerHeight || 844) * 0.7;
    let active = -1;
    let hasLayout = false;
    for (const i of breakIndices) {
      const el = opts.elements[i];
      if (!el || el.hidden) continue;
      const r = el.getBoundingClientRect();
      if (r.height > 0 || r.top !== 0 || r.bottom !== 0) hasLayout = true;
      if (r.top <= line) active = i;
    }
    if (hasLayout) applyMeta(resolveAtmosphereAt(opts.chapterAtmosphere, opts.blocks, active));
  };

  if (breakIndices.length > 0 && typeof IntersectionObserver !== 'undefined') {
    io = new IntersectionObserver((entries) => {
      let hit = false;
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        hit = true;
        const idx = opts.elements.indexOf(e.target as HTMLElement);
        if (idx >= 0) applyMeta(resolveAtmosphereAt(opts.chapterAtmosphere, opts.blocks, idx));
      }
      if (!hit) syncScrollAtmosphere();
    }, { rootMargin: '0px 0px -30% 0px', threshold: 0.05 });
    for (const i of breakIndices) if (opts.elements[i]) io.observe(opts.elements[i]!);
  }

  const syncVisuals = (): void => {
    if (isStill() || paused) return (stopParticles(), void lightingEl?.classList.remove('is-on'));
    if (activeParticle) startParticleLoop(activeParticle);
    const lSpec = findLightingPreset(current.lightingPreset);
    if (lSpec) mountLightingEl(lSpec);
  };

  window.addEventListener(TIER_EVENT, (e) => {
    const d = (e as CustomEvent<TierChange>).detail;
    tier = d.calm ? 'reduced' : d.tier;
    calm = d.calm;
    syncVisuals();
  }, { signal });
  window.addEventListener(LIFECYCLE_EVENT, (e) => ((paused = !(e as CustomEvent<{ active: boolean }>).detail.active), syncVisuals()), { signal });
  document.addEventListener('visibilitychange', () => ((paused = document.hidden || !isAppActive()), syncVisuals()), { signal });

  return {
    dispose() {
      if (disposed) return;
      disposed = true;
      ac.abort();
      io?.disconnect();
      stopParticles();
      particleWrap?.remove();
      lightingEl?.remove();
      delete opts.root.dataset.sceneAudio;
      delete opts.root.dataset.sceneParticles;
      delete opts.root.dataset.sceneLighting;
    },
  };
}
