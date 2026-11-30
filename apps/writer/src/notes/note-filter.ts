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

interface Filterable {
  kind: 'folder' | 'doc';
  storyKind?: StoryKind | undefined;
}

export function filterNotes<T extends Filterable>(
  items: readonly T[],
  filter: KindFilterValue,
): T[] {
  if (filter === 'all') return [...items];
  if (filter === 'folder') return items.filter((i) => i.kind === 'folder');
  return items.filter((i) => i.kind === 'doc' && i.storyKind === filter);
}
