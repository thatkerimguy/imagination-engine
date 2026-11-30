import { describe, expect, it } from 'vitest';
import { latestChapter, recentItems } from './recent-items.ts';

describe('recentItems', () => {
  it('carries the doc story kind and sorts newest first', () => {
    const out = recentItems({
      chapters: [
        { novelId: 'n', seasonId: 's', id: 'c1', title: 'One', book: 'Tide', updatedAt: 100 },
      ],
      docs: [
        { id: 'd1', title: 'Mara', folderId: null, updatedAt: 300, kind: 'character' },
        { id: 'd2', title: 'Port', folderId: 'f', updatedAt: 200, kind: 'location' },
        { id: 'd3', title: 'Plain', folderId: null, updatedAt: 50 },
      ],
      meta: new Map(),
    });
    expect(out.map((r) => r.id)).toEqual(['d1', 'd2', 'c1', 'd3']);
    expect(out.map((r) => r.docKind)).toEqual(['character', 'location', undefined, 'note']);
  });
});

describe('latestChapter', () => {
  const ch = (id: string, updatedAt: number) => ({
    novelId: 'n',
    seasonId: 's',
    id,
    title: id,
    book: 'Tide',
    updatedAt,
  });
  it('returns null without chapters', () => {
    expect(latestChapter([])).toBeNull();
  });
  it('picks the most recently edited chapter and keeps the earlier one on a tie', () => {
    expect(latestChapter([ch('a', 10), ch('b', 30), ch('c', 20)])?.id).toBe('b');
    expect(latestChapter([ch('a', 5), ch('b', 5)])?.id).toBe('a');
  });
  it('carries the route ids and book title', () => {
    expect(latestChapter([ch('a', 1)])).toMatchObject({
      novelId: 'n',
      seasonId: 's',
      book: 'Tide',
    });
  });
});
