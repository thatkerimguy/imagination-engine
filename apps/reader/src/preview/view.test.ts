// @vitest-environment happy-dom
// OVERHAUL-07C-2.1 §2.3: a writer `kn-preview-load` with `startBlockId` mounts from that block.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAudioBus } from '../runtime/audio-bus.ts';
import type { ViewContext } from '../views/shared.ts';
import { startPreview } from './view.ts';

const IDS = ['01M7WD7TG0SRH8FFJAF28FHTHC', '01M7WD7TG1R63M5MJ69NG6995F', '01M7WD7TG2E6A9YY5JE036YWV9'];

const load = (startBlockId?: string) => ({
  type: 'kn-preview-load',
  novel: {
    schemaVersion: 1,
    id: 'n1',
    title: 'Glass Harbour',
    author: 'A',
    sectionLabel: 'Part',
    theme: {},
    seasons: ['s01'],
  },
  season: { id: 's01', title: 'Part 1', chapters: ['ch01'] },
  chapter: {
    id: 'ch01',
    seasonId: 's01',
    title: 'Opening',
    status: 'draft',
    blocks: IDS.map((id, i) => ({ id, kind: 'prose', text: `Paragraph ${i}.` })),
  },
  ...(startBlockId ? { startBlockId } : {}),
});

beforeEach(() => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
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

describe('startPreview startBlockId', () => {
  it('mounts from the requested block, and from the top once the host drops it', async () => {
    const main = document.createElement('main');
    document.body.append(main);
    const ctx: ViewContext = {
      main,
      audio: createAudioBus(),
      link: () => document.createElement('a'),
      setBar: () => undefined,
    };
    const scrolled: Element[] = [];
    vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element) {
      scrolled.push(this);
    });
    startPreview(ctx);

    window.dispatchEvent(new MessageEvent('message', { data: load(IDS[2]) }));
    await new Promise((r) => setTimeout(r, 30));
    const blocks = main.querySelectorAll('.kn-chapter > :not(header):not(footer)');
    expect(blocks.length).toBe(3);
    expect(scrolled).toContain(blocks[2]);

    scrolled.length = 0;
    window.dispatchEvent(new MessageEvent('message', { data: load() }));
    await new Promise((r) => setTimeout(r, 30));
    expect(scrolled).toHaveLength(0);
  });
});
