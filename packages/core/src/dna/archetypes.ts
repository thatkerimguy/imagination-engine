// Unified Book Visual DNA registry: 12 calibrated starter archetypes in 3 Studio categories (Core 4 ·
// Genre 4 · Grounded 4). Imported by the Writer and the lazy reader sandbox only; the reader's
// chapter path resolves archetype-id shorthands through its own lazy chunk (dna-apply.ts).
import { CORE_DNA, CORE_IDS, CORE_NAMES } from './archetypes-core.ts';
import { GROUNDED_DNA, GROUNDED_IDS, GROUNDED_NAMES } from './archetypes-grounded.ts';
import { GENRE_DNA, GENRE_IDS, GENRE_NAMES } from './archetypes-speculative.ts';
import type { BookVisualDna, DnaCategory } from './types.ts';

export const DNA_ARCHETYPE_IDS = [...CORE_IDS, ...GENRE_IDS, ...GROUNDED_IDS] as const;

export type DnaArchetypeId = (typeof DNA_ARCHETYPE_IDS)[number];

export const DNA_ARCHETYPE_NAMES: Record<DnaArchetypeId, string> = {
  ...CORE_NAMES,
  ...GENRE_NAMES,
  ...GROUNDED_NAMES,
};

export const DNA_ARCHETYPES: Record<DnaArchetypeId, BookVisualDna> = {
  ...CORE_DNA,
  ...GENRE_DNA,
  ...GROUNDED_DNA,
};

/** Alias used by the OVERHAUL-04B brief. */
export const BOOK_DNA_ARCHETYPES = DNA_ARCHETYPES;

export const DNA_CATEGORY_IDS: Record<DnaCategory, readonly DnaArchetypeId[]> = {
  core: CORE_IDS,
  genre: GENRE_IDS,
  grounded: GROUNDED_IDS,
};

export const isDnaArchetypeId = (v: unknown): v is DnaArchetypeId =>
  typeof v === 'string' && (DNA_ARCHETYPE_IDS as readonly string[]).includes(v);

/** Studio category of an archetype id. */
export function dnaCategoryOf(id: DnaArchetypeId): DnaCategory {
  if ((GENRE_IDS as readonly string[]).includes(id)) return 'genre';
  if ((GROUNDED_IDS as readonly string[]).includes(id)) return 'grounded';
  return 'core';
}
