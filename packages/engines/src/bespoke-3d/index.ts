// bespoke-3d: hand-crafted hero spectacles. Dice + brass lighter run on the single shared WebGL
// stage (three.js + cannon-es live only in their lazy chunks); heirloom coin + desk compass are
// grounded 2.5D Canvas 2D beats. Inline, every spectacle is a physical Archetype D plaque: felt
// tabletop for dice / coin, brushed brass for lighter / compass, never sci-fi brackets.
// Tiers: high = WebGL (falls to the lite tumble at once if the stage is lost before frame 1),
// lite = SVG dice / canvas beat, reduced or Calm Mode = a serene static settled plaque.
import {
  propBool,
  propList,
  propNumber,
  propText,
  type EngineInstance,
  type GimmickEngine,
} from '@kn/core/gimmicks';
import { cls, el, injectEngineStyle } from '../shared/dom-safe.ts';
import { rt } from '../shared/i18n-reader.ts';
import { isStill, mountFrame, variantOf } from '../shared/kit.ts';
import { drawResting, drawStill, headingLabel, playCanvas, type CanvasBeat } from './canvas25d.ts';
import { describeRoll } from './dice/faces.ts';
import { DICE_MATERIALS, type DiceMaterial } from './dice/palette.ts';
import { playDiceLite, playZippoLite } from './lite.ts';
import { dieSvg, lighterSvg, restingDieSvg } from './plaque.ts';
import { CSS } from './styles.ts';
import { isCanvasSpectacle, SPECTACLES, type Running } from './types.ts';

const ID = 'bespoke-3d';
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1).replace('-', ' ');
const GO = { 'dice-throw': 'rollDice', 'zippo-lighter': 'strikeLighter' } as const;
/** No real WebGL frame by then -> settled plaque (generous for Adreno 610 cold chunk + compile). */
export const WATCHDOG_MS = 3500;
/** Internal: the high path was abandoned (unmount, Calm or watchdog) after the chunk loaded. */
class Skip extends Error {}

function logGlDiagnostic(msg: string, err?: unknown): void {
  const args = err !== undefined ? [msg, err] : [msg];
  console.warn(...args);
  // Surface WebGL / chunk failures as errors in live Android Preview so `adb logcat` catches them.
  if (typeof document !== 'undefined' && document.documentElement.dataset.preview === '1') {
    console.error(...args);
  }
}

export const bespoke3dEngine: GimmickEngine = {
  id: ID,
  mount(host, blueprint, props, ctx): EngineInstance {
    injectEngineStyle(ID, CSS);
    const spectacle = variantOf(blueprint, props, 'spectacle', SPECTACLES);
    const dice = spectacle === 'dice-throw';
    const canvasKind = isCanvasSpectacle(spectacle) ? spectacle : null;
    const count = Math.min(4, Math.max(1, Math.round(propNumber(props, 'count', 2))));
    const mat = propText(props, 'material', 'ivory') as DiceMaterial;
    const material: DiceMaterial = DICE_MATERIALS.includes(mat) ? mat : 'ivory';
    const scripted = propList(props, 'values')
      .map((v) => Math.round(Number(v)))
      .filter((v) => v >= 1 && v <= 6);
    const fixed = scripted.length > 0 ? scripted : null;
    const face = propText(props, 'face', 'heads');
    const beat: CanvasBeat | null = canvasKind && {
      kind: canvasKind,
      heads: face === 'random' ? Math.random() < 0.5 : face !== 'tails',
      heading: propNumber(props, 'heading', 42),
    };
    const settledText = propText(props, 'settledText', 'The lighter flame steadies.');
    const settle = (vals: number[]): (Node | string)[] => {
      if (beat) {
        const head =
          beat.kind === 'heirloom-coin'
            ? rt(beat.heads ? 'heads' : 'tails')
            : `${rt('heading')} ${headingLabel(beat.heading)}`;
        const sub = propText(props, 'settledText');
        return [
          el('span', { class: cls(ID, 'line') }, el('span', { class: cls(ID, 'vals') }, head)),
          ...(sub ? [el('span', { class: cls(ID, 'sub') }, sub)] : []),
        ];
      }
      if (!dice) return [settledText];
      const outcome = describeRoll(vals).trim();
      return [
        el(
          'span',
          { class: cls(ID, 'line') },
          `${count}× D6 ${cap(material)} settle `,
          // 'on [6, 6]' never breaks apart, so the pill cannot orphan on a 360 dp phone.
          el(
            'span',
            { class: cls(ID, 'tail') },
            'on ',
            el('span', { class: cls(ID, 'vals') }, `[${vals.join(', ')}]`),
          ),
        ),
        ...(outcome ? [el('span', { class: cls(ID, 'sub') }, outcome)] : []),
      ];
    };
    const caption = propText(props, 'caption');
    const tapMode = propText(props, 'trigger', 'auto') === 'tap';
    const { root, body } = mountFrame(host, blueprint, ctx, {
      label: caption || blueprint.name,
      layout: spectacle,
      archetype: 'stage',
    });
    root.dataset.plaque = dice || spectacle === 'heirloom-coin' ? 'felt' : 'brass';
    const label =
      spectacle === 'heirloom-coin'
        ? rt('flipCoin')
        : spectacle === 'desk-compass'
          ? rt('readCompass')
          : rt(GO[spectacle]);
    const go = el('button', { type: 'button', class: cls(ID, 'go'), hidden: true }, label);
    const tray = el('div', { class: cls(ID, 'tray') });
    const faces = el('span', { class: cls(ID, 'faces'), 'aria-hidden': 'true' });
    const result = el('p', { class: cls(ID, 'result'), 'aria-live': 'polite' });
    const head = el('p', { class: cls(ID, 'cap') }, caption);
    const finish = material === 'obsidian' ? 'obsidian' : 'brass';
    if (dice) faces.replaceChildren(...Array.from({ length: count }, () => restingDieSvg(material, 40)));
    else if (spectacle === 'zippo-lighter') faces.replaceChildren(lighterSvg(finish));
    else if (beat) (isStill(ctx) ? drawStill : drawResting)(ctx, tray, beat);
    root.dataset.state = tapMode && !isStill(ctx) ? 'ready' : 'resting';
    if (tapMode && !isStill(ctx)) go.hidden = false;
    body.append(head, go, tray, faces, result);

    let running: Running | null = null;
    let hasRolled = false;
    let landed = false;
    let destroyed = false;
    let preTapped = false;
    let playing: Promise<void> | null = null;
    const roll = (): number[] =>
      Array.from({ length: count }, (_, i) => fixed?.[i] ?? 1 + Math.floor(Math.random() * 6));
    const land = (vals: number[]): void => {
      if (landed || destroyed) return;
      hasRolled = true;
      landed = true;
      go.hidden = true;
      if (!hasRolled) return;
      if (dice) {
        if (tray.childElementCount === 0)
          faces.replaceChildren(...vals.map((v) => dieSvg(v, material, 40)));
        else faces.replaceChildren();
      } else if (spectacle === 'zippo-lighter' && tray.childElementCount > 0) {
        faces.replaceChildren();
      }
      result.replaceChildren(...settle(vals));
      root.dataset.state = 'done';
      root.dataset.settled = 'true';
    };
    /** Calm path: everything in flight stops now; the static plaque is the whole beat. */
    const calm = (): void => {
      running?.stop();
      running = null;
      if (beat) drawStill(ctx, tray, beat);
      else tray.replaceChildren();
      land(fixed ?? roll());
    };
    ctx.onTierChange(() => isStill(ctx) && calm());
    if (beat) ctx.onDnaChange(() => !destroyed && (landed || isStill(ctx) ? drawStill : drawResting)(ctx, tray, beat));
    if (isStill(ctx)) calm();

    const waitTap = (): Promise<void> => {
      if (preTapped) return Promise.resolve();
      return new Promise((resolve) => {
        go.hidden = false;
        root.dataset.state = 'ready';
        const off = new AbortController();
        const done = (): void => (off.abort(), resolve());
        go.addEventListener('click', done, { signal: off.signal });
        ctx.signal.addEventListener('abort', done, { signal: off.signal });
        ctx.onTierChange(() => isStill(ctx) && done());
      });
    };

    const play = async (): Promise<void> => {
      if (tapMode) await waitTap();
      if (destroyed || landed || isStill(ctx)) return;
      go.hidden = true;
      root.dataset.state = 'rolling';
      if (beat) {
        running = playCanvas(ctx, tray, beat);
        await running.done;
        return land([]);
      }
      const sound = propBool(props, 'sound', true);
      const holdSeconds = Math.min(6, Math.max(0.3, propNumber(props, 'holdSeconds', 1.5)));
      let lostVals: number[] | null = null;
      if (ctx.tier === 'high') {
        // First-frame watchdog: a chunk that never loads, a context that never paints or a GPU
        // that silently drops frames must never leave a blank plaque. Paused clocks pause it too.
        let tripped = false;
        const cancelDog = ctx.timeout(() => {
          if (running?.framed) return;
          tripped = true;
          logGlDiagnostic(
            `[bespoke-3d] no WebGL frame within ${WATCHDOG_MS} ms, using the settled plaque`,
          );
          running?.stop();
        }, WATCHDOG_MS);
        try {
          if (dice) {
            const m = await import('./dice/high.ts');
            if (destroyed || isStill(ctx) || tripped) throw new Skip();
            const throwFrom = propText(props, 'throwFrom', 'right');
            const from = throwFrom === 'left' || throwFrom === 'bottom' ? throwFrom : 'right';
            running = m.playDiceHigh(
              ctx,
              { count, values: fixed, material, holdSeconds, throwFrom: from, sound },
              land,
            );
          } else {
            const m = await import('./zippo/high.ts');
            if (destroyed || isStill(ctx) || tripped) throw new Skip();
            const finish = material === 'obsidian' ? 'obsidian' : 'brass';
            running = m.playZippoHigh(ctx, { finish, holdSeconds, sound });
          }
          await running.done;
          if (!running.lost && !tripped) return land(running.values ?? roll());
          if (running.lost)
            logGlDiagnostic('[bespoke-3d] WebGL lost before the first frame, using lite tier');
          lostVals = running.values ?? null;
        } catch (err) {
          if (!(err instanceof Skip))
            logGlDiagnostic('[bespoke-3d] WebGL unavailable, using lite tier', err);
        } finally {
          cancelDog();
        }
        if (destroyed || isStill(ctx)) return;
        // Watchdog trip: tear down was instant; land the full settled faces with no second wait.
        if (tripped) return land(lostVals ?? fixed ?? roll());
      }
      if (destroyed || isStill(ctx)) return;
      const vals = lostVals ?? roll();
      running = dice ? playDiceLite(ctx, tray, vals, material) : playZippoLite(ctx, tray, finish, sound);
      await running?.done;
      land(vals);
    };

    const start = (): Promise<void> => {
      if (landed || destroyed) return Promise.resolve();
      playing ??= play().finally(() => (running = null));
      return playing;
    };
    if (tapMode) {
      go.addEventListener(
        'click',
        () => {
          if (playing || landed || destroyed) return;
          preTapped = true;
          void start();
        },
        { signal: ctx.signal },
      );
    }

    return {
      trigger: start,
      destroy(): void {
        if (destroyed) return;
        destroyed = true;
        running?.stop();
        running = null;
        root.remove();
      },
    };
  },
};

export default bespoke3dEngine;
