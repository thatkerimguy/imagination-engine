// @vitest-environment happy-dom
// OVERHAUL-07C-1 Reader loop fixes: silent chapters skip curtain, once-per-session audio unlock,
// single-part TOC flattening, and passive scroll cues never stalling behind interactive cards.
import type { ChapterDocument, CueBlock, NovelManifest, SeasonManifest } from '@kn/core/guard';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Pacer } from './reading/pacing.ts';
import type { BlockHost } from './runtime/block-host.ts';
import { createAudioBus } from './runtime/audio-bus.ts';
import { chapterHasAudio, isInteractiveCue, mountChapter } from './views/reading.ts';
import { seasonsView } from './views/toc.ts';
import type { ViewContext } from './views/shared.ts';

vi.mock('./data.ts', async (orig) => {
  const actual = (await orig()) as Record<string, unknown>;
  return {
    ...actual,
    loadNovel: vi.fn(),
    loadSeason: vi.fn(),
    loadChapter: vi.fn(),
  };
});

import { loadChapter, loadNovel, loadSeason } from './data.ts';

const ID1 = '01M7WD7TG0SRH8FFJAF28FHTHC';
const ID2 = '01M7WD7TG1R63M5MJ69NG6995F';
const ID3 = '01M7WD7TG2E6A9YY5JE036YWV9';

const NOVEL: NovelManifest = {
  schemaVersion: 1,
  id: 'n1',
  title: 'Glass Harbour',
  author: 'A',
  sectionLabel: 'Part',
  theme: {},
  seasons: ['s01'],
};
const SEASON: SeasonManifest = { id: 's01', title: 'Part 1', chapters: ['ch01'] };

type IOCb = (entries: Partial<IntersectionObserverEntry>[]) => void;
const ioCallbacks: IOCb[] = [];

beforeEach(() => {
  ioCallbacks.length = 0;
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb: IOCb) {
        ioCallbacks.push(cb);
      }
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    },
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

function makeCtx(): { ctx: ViewContext; bars: Array<{ title: string; back: unknown }> } {
  const main = document.createElement('main');
  document.body.append(main);
  const bars: Array<{ title: string; back: unknown }> = [];
  const ctx: ViewContext = {
    main,
    audio: createAudioBus(),
    link: (_route, ...children) => {
      const a = document.createElement('a');
      a.append(...children.filter((c): c is Node | string => c !== null));
      return a;
    },
    setBar(title, back) {
      bars.push({ title, back });
    },
  };
  return { ctx, bars };
}

describe('Reader curtain rules', () => {
  it('detects audio chapters vs silent chapters', () => {
    const silent: ChapterDocument = {
      id: 'ch01',
      seasonId: 's01',
      title: 'Quiet',
      status: 'published',
      blocks: [
        { id: ID1, kind: 'prose', text: 'Only prose.' },
        { id: ID2, kind: 'cue', blueprintId: 'system-notification', version: 1, props: {} },
      ],
      blueprints: { 'system-notification': { engine: 'frame-hud' } },
    };
    const loud: ChapterDocument = {
      ...silent,
      blocks: [
        { id: ID1, kind: 'cue', blueprintId: 'rain-on-tin', version: 1, props: { scene: 'rain-tin' } },
      ],
      blueprints: { 'rain-on-tin': { engine: 'audio-bed' } },
    };
    expect(chapterHasAudio(silent)).toBe(false);
    expect(chapterHasAudio(loud)).toBe(true);
  });

  it('skips the curtain completely on silent chapters and unlocks at most once per session', async () => {
    const { ctx } = makeCtx();
    const silent: ChapterDocument = {
      id: 'ch01',
      seasonId: 's01',
      title: 'Silent Chapter',
      status: 'published',
      blocks: [{ id: ID1, kind: 'prose', text: 'Immediate prose.' }],
    };
    const cleanup1 = mountChapter(
      ctx,
      { novel: NOVEL, season: SEASON, chapter: silent },
      { startBlockId: null, footerLink: document.createElement('a') },
    );
    await new Promise((r) => setTimeout(r, 20));
    expect(document.querySelector('.kn-curtain')).toBeNull();
    cleanup1();

    // Audio chapter prompts once, then once unlocked never prompts again on a second audio chapter.
    const loud: ChapterDocument = {
      id: 'ch02',
      seasonId: 's01',
      title: 'Rain Chapter',
      status: 'published',
      blocks: [{ id: ID2, kind: 'cue', blueprintId: 'rain-on-tin', version: 1, props: { scene: 'rain-tin' } }],
      blueprints: { 'rain-on-tin': { engine: 'audio-bed' } },
    };
    const cleanup2 = mountChapter(
      ctx,
      { novel: NOVEL, season: SEASON, chapter: loud },
      { startBlockId: null, footerLink: document.createElement('a') },
    );
    await new Promise((r) => setTimeout(r, 30));
    const btn = document.querySelector<HTMLButtonElement>('.kn-curtain-btn');
    expect(btn).not.toBeNull();
    btn!.click();
    cleanup2();
    expect(ctx.audio.unlocked).toBe(true);

    const cleanup3 = mountChapter(
      ctx,
      { novel: NOVEL, season: SEASON, chapter: loud },
      { startBlockId: null, footerLink: document.createElement('a') },
    );
    await new Promise((r) => setTimeout(r, 20));
    expect(document.querySelector('.kn-curtain')).toBeNull();
    cleanup3();
  });
});

describe('Single-part TOC flattening', () => {
  it('jumps straight to chapters with back -> shelf when novel.seasons.length === 1', async () => {
    vi.mocked(loadNovel).mockResolvedValue(NOVEL);
    vi.mocked(loadSeason).mockResolvedValue(SEASON);
    vi.mocked(loadChapter).mockResolvedValue({
      id: 'ch01',
      seasonId: 's01',
      title: 'Opening',
      status: 'published',
      blocks: [],
    });
    const { ctx, bars } = makeCtx();
    await seasonsView(ctx, NOVEL.id);
    expect(ctx.main.textContent).toContain('Opening');
    expect(bars.at(-1)).toEqual({ title: 'Glass Harbour', back: { view: 'shelf' } });
  });
});

describe('Pacer interactive vs passive separation', () => {
  it('fires passive cues below an untapped interactive card without stalling', async () => {
    const seal: CueBlock = {
      id: ID1,
      kind: 'cue',
      blueprintId: 'wax-seal-letter',
      version: 1,
      props: {},
    };
    const hud: CueBlock = {
      id: ID3,
      kind: 'cue',
      blueprintId: 'system-notification',
      version: 1,
      props: {},
    };
    const blocks = [seal, { id: ID2, kind: 'prose' as const, text: 'Between.' }, hud];
    const elements = blocks.map(() => document.createElement('div'));
    const triggered: string[] = [];
    const blueprints = {
      'wax-seal-letter': { engine: 'tactile-reveal' },
      'system-notification': { engine: 'frame-hud' },
    };
    expect(isInteractiveCue(seal, blueprints)).toBe(true);
    expect(isInteractiveCue(hud, blueprints)).toBe(false);

    const pacer = new Pacer({
      blocks,
      elements,
      tier: 'high',
      restoreIndex: null,
      isInteractive: (b) => isInteractiveCue(b, blueprints),
      createHost: (block): BlockHost => ({
        mount: async () => true,
        trigger: () => {
          triggered.push(block.blueprintId);
          // Interactive seal never resolves (user did not tap it).
          return block.blueprintId === 'wax-seal-letter' ? new Promise(() => {}) : Promise.resolve();
        },
        dispose: () => {},
      }),
      onPosition: () => {},
      onFinished: () => {},
      onLastSegment: () => {},
    });
    await pacer.start();
    // Third IO registered in Pacer constructor is `visible`.
    ioCallbacks[2]!([{ isIntersecting: true, target: elements[2]! }]);
    await Promise.resolve();
    expect(triggered).toEqual(['wax-seal-letter', 'system-notification']);
    pacer.dispose();
  });
});
