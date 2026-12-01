// High tier dice: the pre-simulated cannon-es throw replayed with PBR dice on the shared WebGL
// stage. Every frame comes from `ctx.raf` (deferred while paused), timers from `ctx.timeout`, and
// `stop()` tears down instantly (Calm Mode / reduced / unmount): frame loop cancelled, every
// geometry / material / texture / env map disposed, the stage canvas hidden and its lease freed.
import type { EngineRuntimeContext } from '@kn/core/gimmicks';
import {
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  PlaneGeometry,
  Quaternion,
  type MeshBasicMaterial,
} from 'three';
import { glRendererName } from '../../shared/gl-guard.ts';
import { acquireStage } from '../../shared/webgl-stage.ts';
import { scheduleClatter } from '../sfx.ts';
import type { Running } from '../types.ts';
import { createDieMaterial, disposeDieMaterial, roundedCube } from './dice-mesh.ts';
import { FACE_VALUES } from './faces.ts';
import type { DiceMaterial } from './palette.ts';
import { remapRotation } from './remap.ts';
import { blobTexture, createShadow, updateShadow } from './shadow.ts';
import { DIE_SIZE, FLOATS_PER_DIE, recordThrow, STEP } from './simulate.ts';

export interface DiceOptions {
  count: number;
  /** Scripted faces (1-6) or null for a genuine random roll. */
  values: number[] | null;
  material: DiceMaterial;
  holdSeconds: number;
  throwFrom: 'left' | 'right' | 'bottom';
  sound: boolean;
}

const FADE_S = 0.45;
const LIFT = 0.65;

export function playDiceHigh(
  ctx: EngineRuntimeContext,
  o: DiceOptions,
  onHandoff: (values: number[]) => void,
): Running {
  const lease = acquireStage(); // throws without WebGL: the caller falls back to lite
  // Gate 4: a context already lost at lease time never draws; hand straight to the lite tumble
  // instead of holding a blank card through the whole invisible roll.
  if (lease.lost) {
    lease.release();
    return {
      done: Promise.resolve(),
      stop: () => undefined,
      values: o.values ?? undefined,
      lost: true,
    };
  }
  // Lightweight direct lighting (no PMREMGenerator / RoomEnvironment): keeps Android WebView
  // first-frame shader compile ~15 ms instead of >1,200 ms.
  const material = createDieMaterial(o.material);
  const geometry = roundedCube(DIE_SIZE, 0.12, 7);
  const blob = blobTexture();
  const blobGeo = new PlaneGeometry(1, 1);
  const group = new Group();
  const hemi = new HemisphereLight(0xf6f3ec, 0x3a3228, 1.15);
  const key = new DirectionalLight(0xffffff, 1.65);
  key.position.set(-7.5, 8.5, 10);
  const fill = new DirectionalLight(0xd8e4ff, 0.45);
  fill.position.set(6, -4, 7);
  group.add(hemi, key, key.target, fill, fill.target);
  const dice: Mesh[] = [];
  const shadows: Mesh<PlaneGeometry, MeshBasicMaterial>[] = [];
  for (let i = 0; i < o.count; i++) {
    const die = new Mesh(geometry, material);
    const shadow = createShadow(blobGeo, blob);
    dice.push(die);
    shadows.push(shadow);
    group.add(shadow, die);
  }
  lease.scene.add(group);

  let finish: () => void = () => undefined;
  const done = new Promise<void>((resolve) => (finish = resolve));
  const run: Running = { done, stop: () => undefined, values: o.values ?? undefined };
  let stopped = false;
  let cancelFrame: () => void = () => undefined;
  let cancelHold: () => void = () => undefined;
  let stopSound: () => void = () => undefined;
  let layoutObserver: ResizeObserver | null = null;
  const hold = new AbortController();

  const stop = (): void => {
    if (stopped) return;
    stopped = true;
    layoutObserver?.disconnect();
    layoutObserver = null;
    cancelFrame();
    cancelHold();
    hold.abort();
    stopSound();
    lease.scene.remove(group);
    geometry.dispose();
    blobGeo.dispose();
    blob.dispose();
    for (const s of shadows) s.material.dispose();
    disposeDieMaterial(material);
    lease.release();
    finish();
  };

  let started = false;
  const begin = (): void => {
    if (started || stopped) return;
    started = true;
    layoutObserver?.disconnect();
    layoutObserver = null;
    const rec = recordThrow({
      count: o.count,
      bounds: lease.bounds(),
      throwFrom: o.throwFrom,
      seed: Math.floor(Math.random() * 1e9),
    });
    const values = rec.landedFaces.map((f, i) => o.values?.[i] ?? FACE_VALUES[f]!);
    run.values = values;
    const remaps = rec.landedFaces.map((face, i) => {
      const [x, y, z, w] = remapRotation(values[i]!, face);
      return new Quaternion(x, y, z, w);
    });
    stopSound = o.sound ? scheduleClatter(ctx, rec.impacts, o.material) : () => undefined;
    const settleAt = (rec.frameCount - 1) * STEP;
    const q = new Quaternion();
    const q2 = new Quaternion();

    const pose = (t: number): void => {
      const f = Math.min(rec.frameCount - 1, t / STEP);
      const i0 = Math.floor(f);
      const i1 = Math.min(rec.frameCount - 1, i0 + 1);
      const a = f - i0;
      const fr = rec.frames;
      dice.forEach((mesh, d) => {
        const o0 = (i0 * rec.count + d) * FLOATS_PER_DIE;
        const o1 = (i1 * rec.count + d) * FLOATS_PER_DIE;
        const lerp = (k: number): number => fr[o0 + k]! + (fr[o1 + k]! - fr[o0 + k]!) * a;
        mesh.position.set(lerp(0), lerp(1), lerp(2));
        q.set(fr[o0 + 3]!, fr[o0 + 4]!, fr[o0 + 5]!, fr[o0 + 6]!);
        q2.set(fr[o1 + 3]!, fr[o1 + 4]!, fr[o1 + 5]!, fr[o1 + 6]!);
        // Body orientation × cube-symmetry remap = the scripted face lands on top.
        mesh.quaternion.slerpQuaternions(q, q2, a).multiply(remaps[d]!);
        updateShadow(shadows[d]!, mesh.position, 1);
      });
    };

    let phase: 'roll' | 'hold' | 'fade' = 'roll';
    let t = 0;
    let fadeStart = 0;
    let last = -1;
    let frameCount = 0;
    let diagLogged = false;
    const settledZ: number[] = [];
    const logPreviewFrame = (): void => {
      if (diagLogged || typeof document === 'undefined' || document.documentElement.dataset.preview !== '1')
        return;
      diagLogged = true;
      try {
        const gl = lease.renderer.getContext();
        const p = dice[0]!.position.clone().project(lease.camera);
        const bw = gl.drawingBufferWidth;
        const bh = gl.drawingBufferHeight;
        const px = Math.max(2, Math.min(bw - 3, Math.round((p.x * 0.5 + 0.5) * bw)));
        const py = Math.max(2, Math.min(bh - 3, Math.round((p.y * 0.5 + 0.5) * bh)));
        const buf = new Uint8Array(5 * 5 * 4);
        gl.readPixels(px - 2, py - 2, 5, 5, gl.RGBA, gl.UNSIGNED_BYTE, buf);
        let maxA = 0;
        for (let i = 3; i < buf.length; i += 4) if (buf[i]! > maxA) maxA = buf[i]!;
        const r = lease.canvas.getBoundingClientRect();
        console.warn(
          `[bespoke-3d] diag gpu="${glRendererName(gl)}" err=${gl.getError()} css=${Math.round(r.width)}x${Math.round(r.height)} buf=${bw}x${bh} calls=${lease.renderer.info.render.calls} maxA=${maxA}`,
        );
      } catch (e) {
        console.warn('[bespoke-3d] diag failed', e);
      }
    };
    const startFade = (): void => {
      if (phase !== 'hold' || stopped) return;
      phase = 'fade';
      fadeStart = t;
      hold.abort();
      onHandoff(values);
    };
    const frame = (now: number): void => {
      if (stopped) return;
      // Lost before (or while) the dice are in flight: nothing will ever draw. Stop now and let
      // the caller replay the same faces as the instant 2D lite tumble.
      if (lease.lost && phase === 'roll') {
        run.lost = true;
        return stop();
      }
      const dt = last < 0 ? 1 / 60 : (now - last) / 1000;
      last = now;
      // Clamp the roll so a resumed tab never teleports; the fade runs on (capped) real time.
      t += Math.min(dt, phase === 'fade' ? 0.25 : 1 / 20);
      if (phase === 'roll') {
        pose(Math.min(t, settleAt));
        if (t >= settleAt) {
          phase = 'hold';
          dice.forEach((m, i) => (settledZ[i] = m.position.z));
          ctx.haptics('tap');
          cancelHold = ctx.timeout(startFade, o.holdSeconds * 1000);
          // A tap anywhere skips the hold (registered after settling, so the throw tap can't).
          addEventListener('pointerdown', startFade, { once: true, signal: hold.signal });
          ctx.signal.addEventListener('abort', () => hold.abort(), { signal: hold.signal });
        }
      } else if (phase === 'fade') {
        const k = Math.min(1, (t - fadeStart) / FADE_S);
        const e = k * k * (3 - 2 * k);
        material.opacity = 1 - e;
        dice.forEach((m, i) => {
          m.position.z = settledZ[i]! + e * LIFT;
          updateShadow(shadows[i]!, m.position, 1 - e);
        });
        if (k >= 1) {
          lease.render();
          return stop();
        }
      }
      lease.render();
      if (!run.framed && !lease.lost && lease.renderer.info.render.calls > 0) run.framed = true;
      if (++frameCount === 15 && !lease.lost) logPreviewFrame();
      cancelFrame = ctx.raf(frame);
    };
    pose(0);
    cancelFrame = ctx.raf(frame);
  };

  run.stop = stop;
  if (lease.ready()) {
    begin();
  } else {
    const check = (): void => {
      if (stopped || started) return;
      if (lease.ready()) begin();
      else cancelFrame = ctx.raf(check);
    };
    if (typeof ResizeObserver === 'function' && lease.canvas) {
      layoutObserver = new ResizeObserver(() => lease.ready() && begin());
      layoutObserver.observe(lease.canvas);
    }
    cancelFrame = ctx.raf(check);
  }
  return run;
}
