// redact: peelable ink bars inside an archival exhibit frame, with a live "n / N revealed" counter
// and a Re-redact control. Bars keep `color: transparent !important` until aria-pressed="true".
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
  const paint = (): void => {
    const n = bars.filter((b) => b.bar.getAttribute('aria-pressed') === 'true').length;
    count.textContent = `${n} / ${bars.length} revealed`;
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
    const bar = actionButton(
      rt('revealRedacted'),
      () => open(bar, part, false),
      e.ctx.signal,
      { class: c('bar'), 'aria-pressed': 'false' },
      part,
    );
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
    paint();
    e.body.append(
      el(
        'div',
        { class: c('exhibit') },
        count,
        actionButton('Re-redact', reset, e.ctx.signal, { class: c('btn') }, 'Re-redact'),
      ),
    );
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
