import { describe, expect, it } from 'vitest';
import { filterNotes } from './note-filter.ts';

const items = [
  { id: 'f', kind: 'folder' as const },
  { id: 'n', kind: 'doc' as const, storyKind: 'note' as const },
  { id: 'c', kind: 'doc' as const, storyKind: 'character' as const },
  { id: 'l', kind: 'doc' as const, storyKind: 'lore' as const },
];

describe('filterNotes', () => {
  it('all keeps everything', () => expect(filterNotes(items, 'all')).toHaveLength(4));
  it('folder shows only folders', () =>
    expect(filterNotes(items, 'folder').map((i) => i.id)).toEqual(['f']));
  it('a story kind shows only matching docs', () => {
    expect(filterNotes(items, 'character').map((i) => i.id)).toEqual(['c']);
    expect(filterNotes(items, 'location')).toEqual([]);
  });
});
