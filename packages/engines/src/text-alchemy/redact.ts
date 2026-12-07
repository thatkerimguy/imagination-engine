// redact: peelable ink bars inside an archival exhibit frame, with a live "n / N revealed" counter
// and a Re-redact control. Bars keep `color: transparent !important` until aria-pressed="true".
// Bars are `span[role=button]`, not `<button>`: a button always lays out as inline-block, so a
// multi-word phrase became one giant block. A true inline span wraps with the prose (05A).
import { actionButton, el } from '../shared/dom-safe.ts';
import { rt } from '../shared/i18n-reader.ts';
import { isStill } from '../shared/kit.ts';
import type { AlchemyEnv, ModeRun } from './modes.ts';

const c = (part: string): string => `kn-e-text-alchemy__${part}`;

export function redact(e: AlchemyEnv): ModeRun {
  const para = el('p', { class: c('text') });
  const bars: Array<{ bar: HTMLElement; phrase: string }> = [];
  const still = isStill(e.ctx);
  const count = el('span', { class: c('count'), 'aria-live': 'polite' });
  let resetBtn: HTMLButtonElement | null = null;
  const paint = (): void => {
    const n = bars.filter((b) => b.bar.getAttribute('aria-pressed') === 'true').length;
    count.textContent = `${n} / ${bars.length} revealed`;
    if (resetBtn) resetBtn.hidden = n === 0;
  };
  const open = (bar: HTMLElement, phrase: string, instant: boolean): void => {
    if (instant) return bar.replaceWith(el('span', { class: c('rev') }, phrase));
    bar.setAttribute('data-revealed', '');
    bar.setAttribute('aria-pressed', 'true');
    bar.setAttribute('aria-label', `Revealed: ${phrase}`);
    paint();
  };
  e.initial.split(/\[\[(.+?)\]\]/g).forEach((part, i) => {
    if (i % 2 === 0) return void (part && para.append(part));
    if (still) return void para.append(el('span', { class: c('rev') }, part));
    const bar = inlineBar(part, () => open(bar, part, false), e.ctx.signal);
    bars.push({ bar, phrase: part });
    para.append(bar);
  });
  const reset = (): void => {
    for (const b of bars) {
      b.bar.removeAttribute('data-revealed');
      b.bar.setAttribute('aria-pressed', 'false');
      b.bar.setAttribute('aria-label', rt('revealRedacted'));
    }
    paint();
  };
  e.body.append(para);
  if (!still && bars.length) {
    resetBtn = actionButton('Re-redact', reset, e.ctx.signal, { class: c('btn') }, 'Re-redact');
    paint();
    e.body.append(el('div', { class: c('exhibit') }, count, resetBtn));
  }
  if (e.hint) e.body.append(el('p', { class: c('hint') }, e.hint));
  return {
    trigger: () => Promise.resolve(),
    sync: () => {
      if (!isStill(e.ctx)) return;
      bars.splice(0).forEach((b) => open(b.bar, b.phrase, true));
      e.body.querySelector(`.${c('exhibit')}`)?.remove();
    },
  };
}

/** Keyboard-operable inline toggle: Enter / Space / click activate, exactly like a button. */
function inlineBar(phrase: string, onActivate: () => void, signal: AbortSignal): HTMLElement {
  const bar = el(
    'span',
    {
      class: c('bar'),
      role: 'button',
      tabindex: 0,
      'aria-pressed': 'false',
      'aria-label': rt('revealRedacted'),
    },
    phrase,
  );
  bar.addEventListener('click', onActivate, { signal });
  bar.addEventListener(
    'keydown',
    (ev) => {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      ev.preventDefault();
      onActivate();
    },
    { signal },
  );
  return bar;
}
