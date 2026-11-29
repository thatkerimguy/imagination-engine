// Pure catalog browser model: the search query and shared limits of the Cue Picker.
import type { CatalogQuery } from '../db/port.ts';

export const CATALOG_LIMIT = 1500;

/** The FTS query for typed search text; `null` while the text is blank. */
export function searchQuery(text: string): CatalogQuery | null {
  const trimmed = text.trim();
  return trimmed ? { limit: CATALOG_LIMIT, text: trimmed } : null;
}

/** "mind-games" → "Mind-games": label for a genre with no translation. */
export const genreFallbackLabel = (id: string): string => id.charAt(0).toUpperCase() + id.slice(1);
