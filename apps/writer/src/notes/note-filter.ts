// Pure filter behind the Notes pills: All | Characters | Locations | Lore | Folders.
import type { StoryKind } from './kind-meta.ts';

export type KindFilterValue = 'all' | 'folder' | Exclude<StoryKind, 'note'>;

export const FILTER_VALUES: readonly KindFilterValue[] = [
  'all',
  'character',
  'location',
  'lore',
  'folder',
];

export type BookFilterValue = 'all' | 'general' | (string & {});

interface Filterable {
  kind: 'folder' | 'doc';
  storyKind?: StoryKind | undefined;
  bookId?: string | undefined;
}

export function filterNotes<T extends Filterable>(
  items: readonly T[],
  filter: KindFilterValue,
  bookFilter: BookFilterValue = 'all',
): T[] {
  const byBook =
    bookFilter === 'all'
      ? items
      : items.filter((i) => {
          if (i.kind === 'folder') return true;
          return bookFilter === 'general' ? !i.bookId : i.bookId === bookFilter;
        });
  if (filter === 'all') return [...byBook];
  if (filter === 'folder') return byBook.filter((i) => i.kind === 'folder');
  return byBook.filter((i) => i.kind === 'doc' && i.storyKind === filter);
}
