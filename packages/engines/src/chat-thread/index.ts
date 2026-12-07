// chat-thread: a message thread that lands one line per beat with smooth per-line height glide.
// Reduced / Calm shows every line at once; high adds a frame-rate-independent delta-time decrypt
// (cyber-link / intercom) or typing dots (sms) between messages.
import { propNumber, propRecords, propText, type GimmickEngine } from '@kn/core/gimmicks';
import { cls, el, injectEngineStyle } from '../shared/dom-safe.ts';
import { isStill, mountFrame, variantOf } from '../shared/kit.ts';
import { glideHeight } from '../shared/stage-glide.ts';
import { signalBars } from './signal.ts';
import { CSS } from './styles.ts';

const LAYOUTS = ['cyber-link', 'sms', 'telepathy', 'intercom'] as const;
// Channel meta labels. Rendered ONLY when the blueprint/props name one: no sci-fi fallback (05A).
const ENC: Record<string, string> = {
  'aes-q': 'AES-Q ENCRYPTED',
  open: 'OPEN CHANNEL',
  spoofed: 'SIGNAL SPOOFED',
  jade: 'JADE TRANSMISSION',
  none: '',
};
const GLYPHS = '#%&@$*+=?<>/';
/** Base decrypt cadence (ms per character); invariant across 60 Hz and 120 Hz displays. */
export const DECRYPT_MS_PER_CHAR = 18;
const ARCH = {
  'cyber-link': 'diegetic',
  intercom: 'diegetic',
  sms: 'stage',
  telepathy: 'frameless',
} as const;
const c = (part: string): string => cls('chat-thread', part);

const maskTail = (chars: readonly string[], revealed: number): string =>
  chars
    .map((ch, i) =>
      i < revealed || /\s/.test(ch) ? ch : GLYPHS[(i * 5 + revealed * 3) % GLYPHS.length]!,
    )
    .join('');

export const chatThreadEngine: GimmickEngine = {
  id: 'chat-thread',
  mount(host, blueprint, props, ctx) {
    injectEngineStyle('chat-thread', CSS);
    const layout = variantOf(blueprint, props, 'layout', LAYOUTS);
    const channel = propText(props, 'channel');
    const enc = propText(props, 'encryption').trim();
    const metaText = (ENC[enc] ?? enc).trim();
    const gap = Math.max(0.4, propNumber(props, 'lineDelay', 1.2)) * 1000;
    const { root, body } = mountFrame(host, blueprint, ctx, {
      layout,
      archetype: ARCH[layout],
      label: channel,
    });
    if (enc) root.dataset.enc = enc;
    const messages = propRecords(props, 'messages').map((m) => ({
      sender: String(m.sender ?? ''),
      text: String(m.text ?? ''),
      side: String(m.side ?? 'left'),
      time: String(m.time ?? ''),
    }));
    const items = messages.map((m, idx) => {
      const prev = idx > 0 ? messages[idx - 1] : null;
      const sameSender = !!prev && prev.side === m.side && prev.sender === m.sender;
      const meta = el(
        'div',
        { class: c('meta') },
        el('span', { class: c('sender') }, m.sender),
        m.time ? el('time', { class: c('time') }, m.time) : null,
      );
      const text = el('span', { class: c('text') }, m.text);
      const li = el(
        'li',
        {
          class: c('line'),
          'data-side': m.side,
          'data-pending': '',
          'data-cont': sameSender ? 'true' : undefined,
        },
        meta,
        text,
      );
      return { li, text, full: m.text, side: m.side };
    });
    const list = el('ul', { class: c('lines'), role: 'log', 'aria-label': channel || undefined });
    list.append(...items.map((i) => i.li));
    body.append(
      el(
        'div',
        { class: c('hdr') },
        layout === 'sms' ? signalBars() : null,
        el('span', { class: c('chan') }, channel),
        metaText ? el('span', { class: c('enc') }, metaText) : null,
      ),
      list,
    );

    let settle: (() => void) | null = null;
    let run: Promise<void> | null = null;
    let cancels: Array<() => void> = [];
    let typing: HTMLElement | null = null;
    const clear = (): void => {
      cancels.forEach((f) => f());
      cancels = [];
      typing?.remove();
      typing = null;
    };
    const finish = (): void => {
      clear();
      for (const it of items) {
        it.li.removeAttribute('data-pending');
        it.text.textContent = it.full;
      }
      root.dataset.state = 'done';
      const s = settle;
      settle = null;
      s?.();
    };
    const chime = (): void => {
      if (isStill(ctx) || props.sound === false || !blueprint.sound) return;
      const { patch, gain, pitchShift } = blueprint.sound;
      ctx.audio.stinger(patch, { gain, pitchShift });
    };
    const reveal = (i: number, oldTyping: HTMLElement | null): number => {
      const it = items[i]!;
      glideHeight(
        root,
        () => {
          oldTyping?.remove();
          it.li.removeAttribute('data-pending');
        },
        ctx.tier,
      );
      chime();
      if ((layout !== 'cyber-link' && layout !== 'intercom') || ctx.tier !== 'high') return 0;
      const chars = [...it.full];
      if (chars.length === 0) return 0;
      const maxDur = Math.min(540, Math.round(gap * 0.45));
      const rate = Math.max(
        4,
        Math.min(DECRYPT_MS_PER_CHAR / Math.max(0.5, ctx.dna.motion.tempo), maxDur / chars.length),
      );
      const totalMs = Math.max(80, Math.ceil(chars.length * rate));
      let revealed = 0;
      let acc = 0;
      let prev = -1;
      let stopRaf: () => void = () => undefined;
      let done = false;
      it.text.textContent = maskTail(chars, 0);
      const settleLine = (): void => {
        if (done) return;
        done = true;
        stopRaf();
        it.text.textContent = it.full;
      };
      const tickRaf = (now: number): void => {
        if (done) return;
        if (prev < 0) {
          prev = now;
        } else {
          acc += Math.max(0, Math.min(100, now - prev));
          prev = now;
          const adv = Math.floor(acc / rate);
          if (adv > 0) {
            acc -= adv * rate;
            revealed = Math.min(chars.length, revealed + adv);
            it.text.textContent = revealed >= chars.length ? it.full : maskTail(chars, revealed);
          }
        }
        if (revealed < chars.length) stopRaf = ctx.raf(tickRaf);
        else done = true;
      };
      stopRaf = ctx.raf(tickRaf);
      const stopGuard = ctx.timeout(settleLine, totalMs);
      cancels.push(() => {
        done = true;
        stopRaf();
        stopGuard();
      });
      return totalMs;
    };
    let currentIdx = -1;
    const step = (i: number): void => {
      currentIdx = i;
      const old = typing;
      typing = null;
      const land = reveal(i, old);
      if (i + 1 >= items.length) {
        if (land) cancels.push(ctx.timeout(finish, land));
        else finish();
        return;
      }
      const dots =
        layout === 'sms' && ctx.tier === 'high' && (items[i + 1]?.side ?? 'left') === 'left'
          ? Math.min(700, gap * 0.6)
          : 0;
      if (dots) {
        cancels.push(
          ctx.timeout(() => {
            typing = el('li', { class: c('typing'), 'aria-hidden': 'true' }, el('i'), el('i'), el('i'));
            glideHeight(root, () => typing && list.append(typing), ctx.tier);
          }, gap - dots),
        );
      }
      cancels.push(ctx.timeout(() => step(i + 1), gap));
    };

    root.addEventListener('click', (e) => {
      if (root.dataset.state !== 'playing') return;
      if (e.target instanceof Element && e.target.closest('button, a')) return;
      clear();
      if (currentIdx + 1 < items.length) step(currentIdx + 1);
      else finish();
    }, { signal: ctx.signal });

    if (isStill(ctx)) finish();
    ctx.onTierChange(() => isStill(ctx) && finish());
    ctx.onPause(() => (root.dataset.paused = 'true'));
    ctx.onResume(() => delete root.dataset.paused);
    return {
      trigger() {
        if (isStill(ctx) || root.dataset.state === 'done' || items.length === 0) {
          finish();
          return Promise.resolve();
        }
        if (run) return run;
        root.dataset.state = 'playing';
        run = new Promise<void>((resolve) => {
          settle = resolve;
          step(0);
        });
        return run;
      },
      destroy() {
        clear();
        settle?.();
        settle = null;
        root.remove();
      },
    };
  },
};

export default chatThreadEngine;
