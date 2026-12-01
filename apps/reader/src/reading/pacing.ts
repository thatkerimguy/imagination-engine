// The hybrid pacing engine: a freely scrollable stream, gated at beat-stop blocks by a quiet
// tap-to-continue cue so dramatic beats (a throw, a breach) land before the prose moves on.
import type { Block, CueBlock } from '@kn/core/guard';
import type { QualityTier } from '@kn/core/renderer';
import { h } from '../dom.ts';
import type { BlockHost } from '../runtime/block-host.ts';
import { segmentEnds, segmentOf } from './segments.ts';

/** Longest one gated cue beat may hold the trigger queue (and its gate cue) before moving on. */
const BEAT_CAP_MS = 12000;

export interface PacerOptions {
  blocks: readonly Block[];
  elements: readonly HTMLElement[];
  tier: QualityTier;
  createHost(block: CueBlock, el: HTMLElement, tier: QualityTier): BlockHost;
  /** True for tap-to-reveal / interactive cues that must never stall passive scroll cues below. */
  isInteractive?(block: CueBlock): boolean;
  /** Resume here: earlier segments are revealed and earlier spectacles shown in calm form. */
  restoreIndex: number | null;
  onPosition(blockId: string): void;
  onFinished(): void;
  onLastSegment(): void;
}

export class Pacer {
  private readonly ends: number[];
  private revealed = -1;
  private readonly hosts = new Map<number, BlockHost>();
  private readonly triggered = new Set<number>();
  private cue: HTMLElement | null = null;
  private readonly observers: IntersectionObserver[] = [];
  private readonly abort = new AbortController();
  private queue: Promise<void> = Promise.resolve();

  constructor(private readonly o: PacerOptions) {
    this.ends = segmentEnds(o.blocks);
    o.elements.forEach((el) => (el.hidden = true));
    const io = (
      cb: (i: number, el: HTMLElement) => void,
      init: IntersectionObserverInit,
    ): IntersectionObserver => {
      const obs = new IntersectionObserver((entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          obs.unobserve(e.target);
          const el = e.target as HTMLElement;
          cb(o.elements.indexOf(el), el);
        }
      }, init);
      this.observers.push(obs);
      return obs;
    };
    this.reveal = io((_, el) => el.classList.add('is-in'), { threshold: 0.12 });
    this.near = io((i) => void this.hostFor(i, o.tier)?.mount(), { rootMargin: '80% 0px 80% 0px' });
    this.visible = io((i) => this.fire(i), { rootMargin: '0px 0px -22% 0px', threshold: 0.2 });
  }

  private readonly reveal: IntersectionObserver;
  private readonly near: IntersectionObserver;
  private readonly visible: IntersectionObserver;

  async start(): Promise<void> {
    const { restoreIndex, blocks } = this.o;
    const target = restoreIndex === null ? 0 : segmentOf(this.ends, restoreIndex);
    for (let s = 0; s <= target; s++) this.revealSegment(s, false);
    if (restoreIndex !== null) {
      const el = this.o.elements[restoreIndex];
      el?.scrollIntoView({ block: 'start' });
      // Calm replays of what the reader already saw, so ambience and context are restored.
      const seen = blocks
        .slice(0, restoreIndex)
        .flatMap((b, i) => (b.kind === 'cue' ? [i] : []));
      seen.forEach((i) => this.triggered.add(i));
      for (let i = 0; i < restoreIndex; i++) this.o.elements[i]!.classList.add('is-in');
      // Create the replay hosts now, before the near-observer can mount them at full tier, and
      // run the replays on the beat queue so later beats (a dice throw just below the resume
      // point) wait for them instead of playing over them.
      const replays = seen.map((i) => this.hostFor(i, 'reduced'));
      this.queue = this.queue.then(async () => {
        for (const host of replays) {
          if (this.abort.signal.aborted) return;
          await host?.trigger();
        }
        // Lazy replays above the resume point grow after the first scroll: re-anchor once.
        if (!this.abort.signal.aborted) el?.scrollIntoView({ block: 'start' });
      });
    }
    addEventListener('scroll', this.onScroll, { passive: true, signal: this.abort.signal });
    addEventListener('keydown', this.onKey, { signal: this.abort.signal });
  }

  /** Enter / → continue at a beat-stop, unless a dialog is open or a control has focus. */
  private readonly onKey = (e: KeyboardEvent): void => {
    if (e.key !== 'Enter' && e.key !== 'ArrowRight') return;
    if (!this.cue || document.querySelector('.kn-sheet, .kn-curtain')) return;
    const target = e.target instanceof Element ? e.target : null;
    if (target?.closest('button, a, input, select, textarea, [contenteditable]')) return;
    e.preventDefault();
    this.cue.click();
  };

  private revealSegment(s: number, scroll: boolean): void {
    if (s <= this.revealed || s >= this.ends.length) return;
    const from = this.ends[s - 1] === undefined ? 0 : this.ends[s - 1]! + 1;
    for (let i = from; i <= this.ends[s]!; i++) {
      const el = this.o.elements[i]!;
      el.hidden = false;
      if (this.o.tier === 'reduced') el.classList.add('is-in');
      else this.reveal.observe(el);
      if (this.o.blocks[i]!.kind === 'cue') {
        this.near.observe(el);
        this.visible.observe(el);
      }
    }
    this.revealed = s;
    if (scroll) {
      this.o.elements[from]?.scrollIntoView({
        behavior: this.o.tier === 'reduced' ? 'auto' : 'smooth',
        block: 'center',
      });
    }
    const gate = this.ends[s]!;
    if (s === this.ends.length - 1) return this.o.onLastSegment();
    if (this.o.blocks[gate]!.kind !== 'cue') this.showCue(gate);
  }

  /**
   * Passive scroll cues (HUDs, audio, particles, lighting) fire immediately without stalling
   * behind untapped interactive tap-to-reveal cards above. Beat-stop gates still wait on their
   * own cue (capped at BEAT_CAP_MS) before showing the continue button.
   */
  private fire(j: number): void {
    for (let i = 0; i <= j; i++) {
      const block = this.o.blocks[i];
      if (block?.kind !== 'cue' || this.o.elements[i]!.hidden || this.triggered.has(i)) continue;
      this.triggered.add(i);
      const isGate = this.ends[this.revealed] === i && this.revealed < this.ends.length - 1;
      const interactive = this.o.isInteractive?.(block) ?? false;
      if (isGate) {
        this.enqueue(i);
      } else if (interactive) {
        // Arm tap-to-reveal independently so leaving it untapped never stalls passive cues below.
        void this.hostFor(i, this.o.tier)?.trigger();
      } else {
        // Passive scroll cue: trigger immediately on intersection without waiting on interactive gates.
        void this.hostFor(i, this.o.tier)?.trigger();
      }
    }
  }

  private enqueue(i: number): void {
    const isGate = this.ends[this.revealed] === i && this.revealed < this.ends.length - 1;
    this.queue = this.queue.then(async () => {
      if (this.abort.signal.aborted) return;
      const done = this.hostFor(i, this.o.tier)?.trigger() ?? Promise.resolve();
      let timer = 0;
      const cap = new Promise<void>((r) => (timer = window.setTimeout(r, BEAT_CAP_MS)));
      await Promise.race([done, cap]);
      clearTimeout(timer);
      if (isGate) this.showCue(i);
    });
  }

  private hostFor(i: number, tier: QualityTier): BlockHost | null {
    const block = this.o.blocks[i];
    if (block?.kind !== 'cue') return null;
    let host = this.hosts.get(i);
    if (!host) {
      host = this.o.createHost(block, this.o.elements[i]!, tier);
      this.hosts.set(i, host);
    }
    return host;
  }

  private showCue(gate: number): void {
    if (this.abort.signal.aborted || this.cue || this.ends[this.revealed] !== gate) return;
    const cue = h(
      'button',
      { class: 'kn-continue', type: 'button', 'aria-label': 'Continue reading' },
      h('span', {}, 'Tap to continue'),
      h('span', { class: 'kn-continue-chevron', 'aria-hidden': 'true' }, '⌄'),
    );
    cue.addEventListener('click', () => {
      cue.remove();
      this.cue = null;
      this.revealSegment(this.revealed + 1, true);
    });
    this.o.elements[gate]!.after(cue);
    this.cue = cue;
  }

  private scrollQueued = false;
  private readonly onScroll = (): void => {
    if (this.scrollQueued) return;
    this.scrollQueued = true;
    setTimeout(() => {
      this.scrollQueued = false;
      const line = innerHeight * 0.25;
      const el = this.o.elements.find((e) => !e.hidden && e.getBoundingClientRect().bottom > line);
      if (el?.dataset.block) this.o.onPosition(el.dataset.block);
      const atEnd =
        this.revealed === this.ends.length - 1 &&
        innerHeight + scrollY >= document.body.scrollHeight - 40;
      if (atEnd) this.o.onFinished();
    }, 400);
  };

  dispose(): void {
    this.abort.abort();
    this.observers.forEach((o) => o.disconnect());
    this.hosts.forEach((host) => host.dispose());
    this.hosts.clear();
    this.cue?.remove();
  }
}
