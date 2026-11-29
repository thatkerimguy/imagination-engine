// Pure catalog browser model: genre chips, facet ordering and the query a chip + text produce.
import type { CatalogFacet, CatalogQuery } from '../db/port.ts';

export const FAVORITES = 'favorites';
export const ALL = 'all';
/** Chips shown first, in this order; other genres present in the data follow. */
export const GENRE_ORDER = [
  'litrpg',
  'scifi',
  'fantasy',
  'horror',
  'mystery',
  'historical',
  'literary',
  'romance',
] as const;

export interface GenreChip {
  /** `all`, `favorites` or a genre id. */
  id: string;
  /** null for Favorites / extra chips whose count is not a facet. */
  count: number | null;
}

/** Fixed chips first (All, Favorites, known genres even at 0), then unknown genres A-Z. */
export function genreChips(
  facets: readonly CatalogFacet[],
  total: number,
  favoriteCount: number,
): GenreChip[] {
  const counts = new Map(facets.map((f) => [f.genre, f.count]));
  const known: GenreChip[] = GENRE_ORDER.map((g) => ({ id: g, count: counts.get(g) ?? 0 }));
  const extra = facets
    .filter((f) => !(GENRE_ORDER as readonly string[]).includes(f.genre))
    .sort((a, b) => a.genre.localeCompare(b.genre))
    .map((f) => ({ id: f.genre, count: f.count }));
  return [{ id: ALL, count: total }, { id: FAVORITES, count: favoriteCount }, ...known, ...extra];
}

/** Genre chips shown inline before the More pill (All + Favorites always lead the row). */
export const PRIMARY_GENRES = 6;

export interface ChipRows {
  /** All, Favorites, the first PRIMARY_GENRES genres (+ the active genre if it sits beyond). */
  row: GenreChip[];
  /** Genres behind the More pill (empty when everything fits). */
  overflow: GenreChip[];
}

/** Splits the chip list for the 360 dp Cue Picker: a short row plus a More overflow sheet. */
export function splitGenreChips(chips: readonly GenreChip[], active: string): ChipRows {
  const fixed = chips.filter((c) => c.id === ALL || c.id === FAVORITES);
  const genres = chips.filter((c) => c.id !== ALL && c.id !== FAVORITES && c.count !== 0);
  if (genres.length <= PRIMARY_GENRES + 1) return { row: [...fixed, ...genres], overflow: [] };
  const head = genres.slice(0, PRIMARY_GENRES);
  const rest = genres.slice(PRIMARY_GENRES);
  const pinned = rest.find((c) => c.id === active);
  return {
    row: [...fixed, ...head, ...(pinned ? [pinned] : [])],
    overflow: rest.filter((c) => c !== pinned),
  };
}

export const CATALOG_LIMIT = 1500;

/** The catalog query for a chip and search text; `null` means "nothing to show" (no favorites). */
export function catalogQuery(
  text: string,
  chip: string,
  favorites: readonly string[],
): CatalogQuery | null {
  const q: CatalogQuery = { limit: CATALOG_LIMIT };
  const trimmed = text.trim();
  if (trimmed) q.text = trimmed;
  if (chip === FAVORITES) {
    if (favorites.length === 0) return null;
    q.ids = favorites;
  } else if (chip !== ALL) q.genre = chip;
  return q;
}

/** "mind-games" → "Mind-games": label for a genre with no translation. */
export const genreFallbackLabel = (id: string): string => id.charAt(0).toUpperCase() + id.slice(1);
