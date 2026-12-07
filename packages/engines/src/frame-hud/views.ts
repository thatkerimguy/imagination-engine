// frame-hud multi-view parts (OVERHAUL-07B): an accessible tab bar that swaps authored line sets,
// and tap-to-inspect rows that reveal authored text. Nothing here is remembered or branches prose.
import type { EngineRuntimeContext } from '@kn/core/gimmicks';
import { cls, el } from '../shared/dom-safe.ts';
import type { HudAction, HudView } from '../shared/multi-view.ts';
import { glideHeight } from '../shared/stage-glide.ts';

const c = (part: string): string => cls('frame-hud', part);

export interface TabParts {
  bar: HTMLElement;
}

/** Tab bar under the title; selecting a tab replaces `ul` lines and the badge text inside a glide. */
export function buildTabs(
  views: readonly HudView[],
  ctx: EngineRuntimeContext,
  stage: HTMLElement,
  ul: HTMLElement,
  badgeEl: HTMLElement,
  defaultBadge: string,
  makeLine: (text: string, i: number) => HTMLElement,
): TabParts {
  const tabs: HTMLButtonElement[] = [];
  let current = 0;
  const show = (i: number, focus: boolean): void => {
    if (i === current) return;
    current = i;
    glideHeight(
      stage,
      () => {
        tabs.forEach((t, k) => {
          t.setAttribute('aria-selected', String(k === i));
          t.tabIndex = k === i ? 0 : -1;
        });
        const v = views[i];
        if (!v) return;
        ul.replaceChildren(...v.lines.map(makeLine));
        badgeEl.textContent = v.badge ?? defaultBadge;
      },
      ctx.tier,
    );
    if (focus) tabs[i]?.focus();
  };
  views.forEach((v, i) => {
    const b = el(
      'button',
      {
        type: 'button',
        role: 'tab',
        class: c('tab'),
        'aria-selected': String(i === 0),
        tabindex: i === 0 ? 0 : -1,
      },
      v.label,
    );
    b.addEventListener('click', () => show(i, false), { signal: ctx.signal });
    b.addEventListener(
      'keydown',
      (e) => {
        const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        show((i + step + views.length) % views.length, true);
      },
      { signal: ctx.signal },
    );
    tabs.push(b);
  });
  const first = views[0];
  if (first?.badge !== undefined) badgeEl.textContent = first.badge;
  return { bar: el('div', { class: c('tabs'), role: 'tablist' }, ...tabs) };
}

/** Tap-to-inspect rows: each button toggles its authored `reveal` text underneath. */
export function buildActions(
  actions: readonly HudAction[],
  ctx: EngineRuntimeContext,
  stage: HTMLElement,
): HTMLElement {
  const rows = actions.map((a) => {
    const out = el('p', { class: c('reveal') }, a.reveal);
    out.hidden = true;
    const b = el(
      'button',
      { type: 'button', class: c('action'), 'aria-expanded': 'false' },
      a.label,
    );
    b.addEventListener(
      'click',
      () =>
        glideHeight(
          stage,
          () => {
            out.hidden = !out.hidden;
            b.setAttribute('aria-expanded', String(!out.hidden));
          },
          ctx.tier,
        ),
      { signal: ctx.signal },
    );
    return el('div', { class: c('act') }, b, out);
  });
  return el('div', { class: c('actions') }, ...rows);
}
