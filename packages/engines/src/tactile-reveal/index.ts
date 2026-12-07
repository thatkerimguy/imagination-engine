// tactile-reveal: a physical gesture (seal, scratch, hold, wipe) that uncovers hidden text.
// Reader-driven: trigger() only plays a short attention cue; revealing is the reader's act.
import {
  propList,
  propText,
  type EngineInstance,
  type GimmickEngine,
  type Unsubscribe,
} from '@kn/core/gimmicks';
import { cls, el, injectEngineStyle } from '../shared/dom-safe.ts';
import { rt } from '../shared/i18n-reader.ts';
import { cue, isStill, mountFrame, variantOf } from '../shared/kit.ts';
import { glideHeight } from '../shared/stage-glide.ts';
import { buildSeal, ID, MECHANISMS, ringSvg, SEALS } from './mechanisms.ts';
import { CSS } from './styles.ts';
import { capturePointer, createWipe } from './wipe.ts';

const HOLD_MS = 650;
const CUE_MS = 600;
const COLS = 6;
const ROWS = 6;
const NEED = 0.35;
let uid = 0;

export const tactileRevealEngine: GimmickEngine = {
  id: ID,
  mount(host, blueprint, props, ctx): EngineInstance {
    injectEngineStyle(ID, CSS);
    const mech = variantOf(blueprint, props, 'mechanism', MECHANISMS);
    const fallback =
      mech === 'wax-seal'
        ? rt('breakSeal')
        : mech === 'biometric-hold'
          ? rt('holdToScan')
          : rt('lookAgain');
    const label = propText(props, 'label', fallback);
    const { root, body } = mountFrame(host, blueprint, ctx, {
      label,
      layout: mech,
      archetype: mech === 'wax-seal' || mech === 'scratch-off' ? 'artifact' : 'diegetic',
    });
    const rid = `kn-tr-${++uid}`;
    const wipe = mech === 'scratch-off' || mech === 'fog-wipe';
    const cover = el('div', { class: cls(ID, 'cover'), 'aria-hidden': 'true' });
    const hasSeal =
      mech === 'wax-seal' ||
      (typeof props.seal === 'string' && (SEALS as readonly string[]).includes(props.seal));
    const seal = hasSeal ? buildSeal(variantOf(blueprint, props, 'seal', SEALS)) : null;
    if (seal) root.classList.add('has-seal');
    const stage = el(
      'div',
      { class: cls(ID, 'stage') },
      seal?.env,
      seal?.wax,
      mech === 'biometric-hold' ? ringSvg() : null,
      mech === 'biometric-hold'
        ? el('span', { class: cls(ID, 'laser'), 'aria-hidden': 'true' })
        : null,
      wipe && !seal ? el('span', { class: cls(ID, 'peek'), 'aria-hidden': 'true' }, '?') : null,
      wipe ? cover : null,
    );
    const btn = el(
      'button',
      {
        type: 'button',
        class: cls(ID, 'btn'),
        'aria-label': label,
        'aria-expanded': 'false',
        'aria-controls': rid,
      },
      stage,
      el('span', { class: cls(ID, 'hint') }, label),
    );
    const region = el(
      'div',
      { id: rid, class: cls(ID, 'region'), hidden: true },
      el('h3', { class: cls(ID, 'title') }, propText(props, 'revealedTitle')),
      ...propList(props, 'revealedBody').map((line) => el('p', {}, line)),
    );
    body.append(el('p', { class: cls(ID, 'prompt') }, propText(props, 'prompt')), btn, region);

    const wipeLayer = wipe
      ? createWipe(
          cover,
          mech as 'scratch-off' | 'fog-wipe',
          () => getComputedStyle(root).getPropertyValue('--dna-surface-alt').trim() || '#2a2d33',
        )
      : null;
    let done = false;
    let destroyed = false;
    let holdStop: Unsubscribe | null = null;
    let endCue: (() => void) | null = null;
    let cuePromise: Promise<void> | null = null;
    const cells = new Set<number>();
    let down = false;
    let dragged = false;
    const rich = (): boolean => ctx.tier === 'high' && !isStill(ctx);

    const cancelHold = (): void => {
      holdStop?.();
      holdStop = null;
    };
    /** `touch-action: none` lives only on the live gesture button; the card keeps native pan. */
    const syncTouch = (): void => {
      const gesture = wipe || mech === 'biometric-hold';
      btn.style.touchAction = gesture && !done && rich() ? 'none' : '';
    };
    const reveal = (): void => {
      if (done || destroyed) return;
      done = true;
      syncTouch();
      cancelHold();
      endCue?.();
      glideHeight(
        root,
        () => {
          btn.setAttribute('aria-expanded', 'true');
          region.hidden = false;
          root.dataset.state = 'done';
          root.classList.add('is-open');
        },
        ctx.tier,
      );
      cue(ctx, blueprint, props);
    };
    const startHold = (): void => {
      if (done || holdStop) return;
      root.classList.add('is-holding');
      root.style.setProperty('--p', '0');
      ctx.haptics('tap');
      let t0 = -1;
      let cancelRaf = (): void => undefined;
      const tick = (now: number): void => {
        if (done || !holdStop) return;
        if (t0 < 0) t0 = now;
        const p = Math.min(1, (now - t0) / HOLD_MS);
        root.style.setProperty('--p', p.toFixed(3));
        if (p < 1) cancelRaf = ctx.raf(tick);
      };
      cancelRaf = ctx.raf(tick);
      const stopPulse = ctx.interval(() => ctx.haptics('tap'), 210);
      const stopDone = ctx.timeout(() => {
        holdStop = null;
        cancelRaf();
        stopPulse();
        root.style.setProperty('--p', '1');
        reveal();
      }, HOLD_MS);
      holdStop = () => (cancelRaf(), stopPulse(), stopDone(), root.classList.remove('is-holding'), root.style.setProperty('--p', '0'));
    };
    const sweep = (e: PointerEvent, begin = false): void => {
      const r = btn.getBoundingClientRect();
      const sr = stage.getBoundingClientRect();
      wipeLayer?.erase(e.clientX - sr.left, e.clientY - sr.top, begin);
      const x = Math.floor(((e.clientX - r.left) / (r.width || 360)) * COLS);
      const y = Math.floor(((e.clientY - r.top) / (r.height || 160)) * ROWS);
      cells.add(Math.min(ROWS - 1, Math.max(0, y)) * COLS + Math.min(COLS - 1, Math.max(0, x)));
      const f = cells.size / (COLS * ROWS);
      if (!cover.dataset.canvas) cover.style.opacity = String(Math.max(0, 1 - f / NEED));
      if (f >= NEED) reveal();
    };
    const on = <K extends keyof HTMLElementEventMap>(
      type: K,
      fn: (e: HTMLElementEventMap[K]) => void,
    ): void => btn.addEventListener(type, fn, { signal: ctx.signal });
    const holdKey = (e: KeyboardEvent): boolean =>
      e.key === ' ' && mech === 'biometric-hold' && rich();

    on('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); reveal(); }
      else if (holdKey(e)) { e.preventDefault(); if (!e.repeat) startHold(); }
    });
    on('keyup', (e) => {
      if (holdKey(e)) { e.preventDefault(); cancelHold(); }
    });
    on('blur', cancelHold);
    on('pointerdown', (e) => {
      if (done || !rich()) return;
      if (mech === 'biometric-hold') { capturePointer(btn, e); startHold(); }
      else if (wipe) { capturePointer(btn, e); down = true; dragged = false; wipeLayer?.ensure(); sweep(e, true); }
    });
    on('pointermove', (e) => {
      if (down && !done) { dragged = true; sweep(e); }
    });
    const release = (): void => {
      down = false;
      if (mech === 'biometric-hold') cancelHold();
    };
    on('pointerup', release);
    on('pointercancel', release);
    on('click', (e) => {
      if (rich() && e.detail !== 0) {
        if (mech === 'biometric-hold') return;
        if (wipe && dragged) {
          dragged = false;
          return;
        }
      }
      reveal();
    });

    ctx.onTierChange(() => {
      syncTouch();
      if (!isStill(ctx)) {
        if (rich() && !done) wipeLayer?.ensure();
        return;
      }
      cancelHold();
      wipeLayer?.remove();
      reveal();
    });
    syncTouch();
    if (isStill(ctx)) reveal();
    else if (rich()) wipeLayer?.ensure();

    return {
      trigger(): Promise<void> {
        if (destroyed || done || isStill(ctx)) return Promise.resolve();
        cuePromise ??= new Promise<void>((resolve) => {
          root.dataset.state = 'ready';
          root.classList.add('is-cue');
          const end = (): void => {
            stop();
            root.classList.remove('is-cue');
            endCue = null;
            resolve();
          };
          const stop = ctx.timeout(end, CUE_MS);
          endCue = end;
          ctx.signal.addEventListener('abort', end, { once: true });
        });
        return cuePromise;
      },
      destroy(): void {
        if (destroyed) return;
        destroyed = true;
        cancelHold();
        wipeLayer?.remove();
        endCue?.();
        root.remove();
      },
    };
  },
};

export default tactileRevealEngine;
