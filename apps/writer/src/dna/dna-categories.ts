// Pure helpers for the categorized preset picker (no React Native, unit-testable in node).
import {
  DNA_CATEGORIES,
  DNA_CATEGORY_IDS,
  dnaCategoryOf,
  type BookVisualDna,
  type DnaArchetypeId,
  type DnaCategory,
} from '@kn/core/dna';
import { matchingArchetype } from './dna-store.ts';

export interface CategoryTab {
  id: DnaCategory;
  count: number;
}

export const categoryTabs = (): CategoryTab[] =>
  DNA_CATEGORIES.map((id) => ({ id, count: DNA_CATEGORY_IDS[id].length }));

/** Category shown first: the matched preset's category, 'core' for a custom (tuned) DNA. */
export function initialCategory(dna: BookVisualDna): DnaCategory {
  const id = matchingArchetype(dna);
  return id ? dnaCategoryOf(id) : 'core';
}

export const presetsIn = (c: DnaCategory): readonly DnaArchetypeId[] => DNA_CATEGORY_IDS[c];
