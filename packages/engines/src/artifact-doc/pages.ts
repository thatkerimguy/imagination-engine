// artifact-doc multi-page mode (OVERHAUL-07B): one authored page at a time, Previous / Next and
// a "Page n of N" indicator. A reader's page turns are never remembered.
import type { EngineRuntimeContext } from '@kn/core/gimmicks';
import { cls, el } from '../shared/dom-safe.ts';
import { isStill } from '../shared/kit.ts';
import type { DocPage } from '../shared/multi-view.ts';
import { glideHeight } from '../shared/stage-glide.ts';
import { docLabels } from './labels.ts';

const c = (part: string): string => cls('artifact-doc', part);

/** Returns the pager nodes; `paras` is the existing paragraph container whose content is swapped. */
export function buildPager(
  pages: readonly DocPage[],
  ctx: EngineRuntimeContext,
  stage: HTMLElement,
  paras: HTMLElement,
): HTMLElement {
  const L = docLabels();
  let at = 0;
  const status = el('span', { class: c('pageno'), 'aria-live': 'polite' });
  const prev = el('button', { type: 'button', class: c('pgbtn') }, L.prev);
  const next = el('button', { type: 'button', class: c('pgbtn') }, L.next);
  const render = (): void => {
    const p = pages[at];
    if (!p) return;
    paras.replaceChildren(
      ...(p.heading ? [el('h4', { class: c('pghead') }, p.heading)] : []),
      ...p.body
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => el('p', {}, s)),
    );
    status.textContent = L.page(at + 1, pages.length);
    prev.disabled = at === 0;
    next.disabled = at === pages.length - 1;
  };
  const turn = (d: number): void => {
    const to = Math.min(pages.length - 1, Math.max(0, at + d));
    if (to === at) return;
    glideHeight(
      stage,
      () => {
        at = to;
        render();
      },
      ctx.tier,
    );
    if (!isStill(ctx)) {
      ctx.audio.stinger('paper-rustle', { gain: 0.35 });
      ctx.haptics('tap');
    }
  };
  prev.addEventListener('click', () => turn(-1), { signal: ctx.signal });
  next.addEventListener('click', () => turn(1), { signal: ctx.signal });
  const nav = el('nav', { class: c('pager') }, prev, status, next);
  nav.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        turn(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        turn(1);
      }
    },
    { signal: ctx.signal },
  );
  render();
  return nav;
}
