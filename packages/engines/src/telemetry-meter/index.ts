// telemetry-meter: a pure-SVG readout (bars, countdown, ekg, radar, compass) that lands on a value.
import {
  propNumber,
  propRecords,
  propText,
  type EngineInstance,
  type GimmickEngine,
  type Unsubscribe,
} from '@kn/core/gimmicks';
import { cls, el, injectEngineStyle, setText } from '../shared/dom-safe.ts';
import { cue, isStill, mountFrame, variantOf } from '../shared/kit.ts';
import { buildGfx, STYLES, type MeterItem } from './gfx.ts';
import { CSS } from './styles.ts';

const ID = 'telemetry-meter';
const INTRO_MS = 900;
const LITE_MS = 320;

const mmss = (s: number): string => {
  const n = Math.max(0, Math.round(s));
  return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
};

export const telemetryMeterEngine: GimmickEngine = {
  id: ID,
  mount(host, blueprint, props, ctx): EngineInstance {
    injectEngineStyle(ID, CSS);
    const style = variantOf(blueprint, props, 'style', STYLES);
    const label = propText(props, 'label', 'Reading');
    const unit = propText(props, 'unit');
    const min = propNumber(props, 'min', 0);
    const value = Math.max(min, propNumber(props, 'value', min));
    const max = Math.max(min + 0.001, propNumber(props, 'max', 100));
    const threshold = typeof props.threshold === 'number' ? props.threshold : null;
    const warnWhen = propText(props, 'warnWhen');
    const statusLabel = propText(props, 'statusLabel') || 'UNSTABLE';
    const steadyLabel = propText(props, 'steadyLabel') || 'STEADY';
    const items: MeterItem[] = propRecords(props, 'items').map((r) => ({
      name: String(r.name ?? '').slice(0, 24),
      value: Math.max(0, Number(r.value) || 0),
      max: Math.max(1, Number(r.max) || 100),
    }));
    const { root, body } = mountFrame(host, blueprint, ctx, {
      label,
      layout: style,
      archetype: 'diegetic',
    });
    // Explicit warnWhen overrides default direction (bars deplete downward; other styles warn upward).
    const warnBelow = warnWhen === 'below' ? true : warnWhen === 'above' ? false : style === 'bars';
    const over = threshold !== null && (warnBelow ? value <= threshold : value >= threshold);
    root.dataset.over = String(over);

    const gfx = buildGfx(style, { label, value, min, max, items, threshold });
    const dec = Number.isInteger(value) ? 0 : Math.min(2, (String(value).split('.')[1] ?? '').length);
    const fmt = (v: number): string =>
      style === 'countdown' ? mmss(v) : dec > 0 ? v.toFixed(dec) : String(Math.round(v));
    const num = el('span', { class: cls(ID, 'num') }, fmt(min));
    const readout = el(
      'div',
      {
        class: cls(ID, 'readout'),
        role: 'meter',
        'aria-label': label,
        'aria-valuemin': min,
        'aria-valuemax': max,
        'aria-valuenow': min,
      },
      num,
      style === 'countdown' || !unit ? null : el('small', { class: cls(ID, 'unit') }, unit),
    );
    body.append(
      el(
        'div',
        { class: cls(ID, 'head') },
        el('i', { class: 'kn-status-dot', 'aria-hidden': 'true' }),
        el('span', { class: cls(ID, 'name') }, label),
        threshold === null
          ? null
          : el(
              'span',
              { class: cls(ID, 'badge'), 'data-over': String(over) },
              over ? statusLabel : steadyLabel,
            ),
      ),
      readout,
      gfx.node,
    );

    const draw = (v: number): void => {
      gfx.set(v);
      setText(num, fmt(v));
    };
    const announce = (v: number): void => {
      readout.setAttribute('aria-valuenow', dec > 0 ? v.toFixed(dec) : String(Math.round(v)));
      readout.setAttribute(
        'aria-valuetext',
        style === 'countdown' ? mmss(v) : `${fmt(v)} ${unit}`.trim(),
      );
    };

    let destroyed = false;
    let landed = false;
    let stopRun: Unsubscribe | null = null;
    let stopTick: Unsubscribe | null = null;
    let run: Promise<void> | null = null;
    let settle: (() => void) | null = null;
    const cancelAll = (): void => {
      stopRun?.();
      stopRun = null;
      stopTick?.();
      stopTick = null;
    };
    const finishStatic = (): void => {
      cancelAll();
      draw(value);
      announce(value);
      landed = true;
      root.dataset.state = 'done';
      settle?.();
      settle = null;
    };
    const startTick = (): void => {
      let rem = value;
      stopTick = ctx.interval(() => {
        rem = Math.max(0, rem - 1);
        draw(rem);
        if (rem > 0) return;
        stopTick?.();
        stopTick = null;
        announce(0);
      }, 1000);
    };
    const land = (): void => {
      landed = true;
      root.dataset.state = 'done';
      announce(value);
      cue(ctx, blueprint, props);
      if (style === 'countdown' && value > 0 && ctx.tier === 'high') startTick();
      settle?.();
      settle = null;
    };
    const play = (): void => {
      root.dataset.state = 'playing';
      if (ctx.tier !== 'high') {
        draw(value);
        stopRun = ctx.timeout(land, LITE_MS);
        return;
      }
      const dur = INTRO_MS / ctx.dna.motion.tempo;
      let elapsed = 0;
      let last: number | null = null;
      const step = (t: number): void => {
        if (destroyed) {
          stopRun = null;
          return;
        }
        const dt = last === null ? 0 : Math.min(50, t - last);
        last = t;
        if (elapsed < dur) {
          elapsed += dt;
          const q = Math.min(1, elapsed / dur);
          draw(min + (value - min) * (1 - (1 - q) ** 3));
          if (elapsed >= dur) {
            draw(value);
            land();
          }
        }
        gfx.loop?.(dt);
        stopRun =
          ctx.tier === 'high' && (elapsed < dur || gfx.loop) ? ctx.raf(step) : null;
      };
      stopRun = ctx.raf(step);
    };
    const resumeLoop = (): void => {
      if (destroyed || !landed || ctx.tier !== 'high' || !gfx.loop || stopRun) return;
      let last: number | null = null;
      const step = (t: number): void => {
        if (destroyed || ctx.tier !== 'high') {
          stopRun = null;
          return;
        }
        const dt = last === null ? 0 : Math.min(50, t - last);
        last = t;
        gfx.loop?.(dt);
        stopRun = ctx.raf(step);
      };
      stopRun = ctx.raf(step);
    };

    ctx.onTierChange(() => {
      if (isStill(ctx)) finishStatic();
      else if (ctx.tier !== 'high') {
        cancelAll();
        draw(value);
        if (!landed) land();
      } else {
        resumeLoop();
      }
    });
    ctx.signal.addEventListener('abort', () => settle?.(), { once: true });
    if (isStill(ctx)) finishStatic();
    else {
      draw(min);
      announce(min);
    }

    return {
      trigger(): Promise<void> {
        if (destroyed || landed || isStill(ctx)) {
          if (!destroyed && !landed) finishStatic();
          return Promise.resolve();
        }
        run ??= new Promise<void>((resolve) => {
          settle = resolve;
          play();
        });
        return run;
      },
      destroy(): void {
        if (destroyed) return;
        destroyed = true;
        cancelAll();
        settle?.();
        settle = null;
        root.remove();
      },
    };
  },
};

export default telemetryMeterEngine;
