// The single shared WebGL stage for `bespoke-3d` (CLAUDE.md §3.5): ONE renderer on ONE
// transparent fixed overlay canvas, created on first lease and reused by every cue, so 20
// consecutive mount/destroy cycles never approach Chromium's 16-context limit. The stage owns no
// frame loop: engines drive it from `ctx.raf` and call `lease.render()`, so pause, Calm Mode and
// unmount stop drawing through the runtime context. Only bespoke-3d imports this file (three.js
// must never reach the initial reader chunk or any other engine chunk).
import { ACESFilmicToneMapping, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { createStageContext, inAndroidWebView } from './gl-guard.ts';

export interface WorldBounds {
  halfWidth: number;
  halfHeight: number;
}

export interface StageLease {
  readonly canvas: HTMLCanvasElement;
  readonly renderer: WebGLRenderer;
  readonly scene: Scene;
  readonly camera: PerspectiveCamera;
  /** True once the overlay canvas / viewport has non-zero layout dimensions. */
  ready(): boolean;
  /** Visible world rectangle at z = 0, inset from the safe areas. */
  bounds(): WorldBounds;
  /** Draws one frame (no-op while the context is lost or after release). */
  render(): void;
  /** True between `webglcontextlost` and `webglcontextrestored`. */
  readonly lost: boolean;
  /** Hides + clears the canvas and frees the lease; the renderer idles, then is disposed. */
  release(): void;
}

export interface StageStats {
  contextsCreated: number;
  live: boolean;
  leases: number;
  lost: boolean;
  geometries: number;
  textures: number;
  programs: number;
}

const FOV = 35;
const DIE_WORLD = 0.9;
const IDLE_DISPOSE_MS = 8000;

interface Stage {
  canvas: HTMLCanvasElement;
  renderer: WebGLRenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  width: number;
  height: number;
  dpr: number;
  unitsPerPx: number;
  inset: { x: number; y: number };
  lost: boolean;
  stale: boolean;
  ro: ResizeObserver | null;
  resize(): void;
}

let stage: Stage | null = null;
/** A refused stage (software GL in a WebView) stays refused: never re-probe per cue. */
let refusal: Error | null = null;
let leases = 0;
let contextsCreated = 0;
let idle: ReturnType<typeof setTimeout> | undefined;

function create(): Stage {
  const canvas = document.createElement('canvas');
  canvas.className = 'kn-stage-gl';
  canvas.setAttribute('aria-hidden', 'true');
  // Mount visible with GPU layer promotion BEFORE creating the WebGL context so Android WebView's
  // compositor creates a real hardware surface. Avoid `100dvh` (resolves to 0px in Android WebView).
  canvas.style.cssText =
    'position:fixed;top:0;left:0;right:0;bottom:0;width:100%;height:100%;pointer-events:none;z-index:40;display:block;transform:translate3d(0,0,0);will-change:transform';
  document.body.append(canvas);
  const webview = inAndroidWebView(typeof navigator === 'undefined' ? '' : navigator.userAgent);
  let context: WebGLRenderingContext | WebGL2RenderingContext;
  try {
    context = createStageContext(canvas); // throws -> caller lands the 2D plaque
  } catch (err) {
    canvas.remove();
    throw err;
  }
  const renderer = new WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: !webview,
    preserveDrawingBuffer: webview,
  });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = ACESFilmicToneMapping; // keeps ivory from clipping to flat white
  const s: Stage = {
    canvas,
    renderer,
    scene: new Scene(),
    camera: new PerspectiveCamera(FOV, 1, 0.1, 100),
    width: 0,
    height: 0,
    dpr: 0,
    unitsPerPx: 0.015,
    inset: { x: 8, y: 8 },
    lost: false,
    stale: false,
    ro: null,
    resize() {
      const w =
        window.innerWidth || document.documentElement.clientWidth || canvas.clientWidth || 0;
      const h =
        window.innerHeight || document.documentElement.clientHeight || canvas.clientHeight || 0;
      if (w <= 0 || h <= 0) return;
      const hi = document.documentElement.dataset.tierPref === 'high';
      const dpr = Math.min(window.devicePixelRatio || 1, hi ? 2 : 1.5);
      if (w === s.width && h === s.height && dpr === s.dpr) return;
      s.width = w;
      s.height = h;
      s.dpr = dpr;
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, true);
      // A die is about 15% of the short screen edge (56–96 px), as in the v1 stage.
      s.unitsPerPx = DIE_WORLD / Math.max(56, Math.min(96, Math.min(w, h) * 0.15));
      s.camera.aspect = w / h;
      s.camera.position.set(0, 0, (h * s.unitsPerPx) / 2 / Math.tan((FOV * Math.PI) / 360));
      s.camera.lookAt(0, 0, 0);
      s.camera.updateProjectionMatrix();
      const top = parseFloat(getComputedStyle(document.documentElement).paddingTop) || 0;
      s.inset = { x: 8, y: Math.max(8, top + 8) };
    },
  };
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    s.lost = s.stale = true;
    console.warn('[stage] WebGL context lost; the spectacle finishes without drawing');
  });
  canvas.addEventListener('webglcontextrestored', () => (s.lost = false));
  window.addEventListener('resize', s.resize);
  if (typeof ResizeObserver === 'function') {
    s.ro = new ResizeObserver(() => s.resize());
    s.ro.observe(canvas);
  }
  s.resize();
  contextsCreated++;
  return s;
}

function destroy(): void {
  clearTimeout(idle);
  if (!stage) return;
  const s = stage;
  stage = null;
  s.ro?.disconnect();
  window.removeEventListener('resize', s.resize);
  s.scene.clear();
  s.renderer.dispose();
  if (!s.lost) s.renderer.forceContextLoss();
  s.canvas.remove();
}

/** Leases the shared stage (creating its single context on first use). Throws without WebGL. */
export function acquireStage(): StageLease {
  clearTimeout(idle);
  if (stage?.stale && leases === 0) destroy();
  if (refusal) throw refusal;
  try {
    stage ??= create();
  } catch (err) {
    refusal = err instanceof Error ? err : new Error(String(err));
    throw refusal;
  }
  const s = stage;
  leases++;
  let released = false;
  s.canvas.style.display = 'block';
  s.resize();
  return {
    canvas: s.canvas,
    renderer: s.renderer,
    scene: s.scene,
    camera: s.camera,
    ready: () => {
      if (s.width <= 0 || s.height <= 0) s.resize();
      return s.width > 0 && s.height > 0;
    },
    bounds: () => {
      const w = s.width || window.innerWidth;
      const h = s.height || window.innerHeight;
      return {
        halfWidth: (w / 2 - s.inset.x) * s.unitsPerPx,
        halfHeight: (h / 2 - s.inset.y) * s.unitsPerPx,
      };
    },
    get lost() {
      return s.lost;
    },
    render() {
      if (!released && !s.lost && stage === s && s.width > 0 && s.height > 0)
        s.renderer.render(s.scene, s.camera);
    },
    release() {
      if (released) return;
      released = true;
      if (--leases > 0 || stage !== s) return;
      if (!s.lost) s.renderer.clear();
      s.canvas.style.display = 'none';
      if (s.stale) destroy();
      else idle = setTimeout(destroy, IDLE_DISPOSE_MS);
    },
  };
}

export function webglStageStats(): StageStats {
  const info = stage?.renderer.info;
  return {
    contextsCreated,
    live: stage !== null,
    leases,
    lost: stage?.lost ?? false,
    geometries: info?.memory.geometries ?? 0,
    textures: info?.memory.textures ?? 0,
    programs: info?.programs?.length ?? 0,
  };
}

/** Drops the context now if nothing holds it (sandbox leak checks, page hide). */
export function disposeIdleStage(): void {
  if (leases === 0) destroy();
}

/** Smoke / sandbox telemetry hook (`window.__knWebglStage()`); never used for control flow. */
if (typeof window !== 'undefined') {
  Object.assign(window, { __knWebglStage: webglStageStats, __knWebglDispose: disposeIdleStage });
  window.addEventListener('pagehide', disposeIdleStage);
}
