// Pure helpers for the categorized preset picker (no React Native, unit-testable in node).
import {
  DNA_CATEGORIES,
  DNA_CATEGORY_IDS,
  ORNAMENT_GRAMMARS,
  dnaCategoryOf,
  type BookVisualDna,
  type DnaArchetypeId,
  type DnaCategory,
  type OrnamentGrammar,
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

/** OVERHAUL-05: the 24 ornament grammars in 3 Studio tabs of 8 (core, genre, grounded). */
export const ORNAMENT_GROUPS: Readonly<Record<DnaCategory, readonly OrnamentGrammar[]>> = {
  core: ORNAMENT_GRAMMARS.slice(0, 8),
  genre: ORNAMENT_GRAMMARS.slice(8, 16),
  grounded: ORNAMENT_GRAMMARS.slice(16, 24),
};

/** The tab that holds `grammar` (the picker opens on the active ornament's group). */
export const ornamentCategoryOf = (grammar: OrnamentGrammar): DnaCategory =>
  DNA_CATEGORIES.find((c) => ORNAMENT_GROUPS[c].includes(grammar)) ?? 'core';
