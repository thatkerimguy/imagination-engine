// Pure multi-page Cue Picker navigation (OVERHAUL-06): Hub → Collection sub-page, the catalog
// query each route needs, its single-row sub-filter, and the DNA-matched default genre tab.
// No React here; CatalogSheet owns a `CatalogRoute` in state and renders from these helpers.
import { dnaCategoryOf, isDnaArchetypeId } from '@kn/core/dna/archetypes';
import type { CatalogQuery } from '../db/port.ts';
import type { StringKey } from '../i18n/strings-en.ts';
import { CATALOG_LIMIT } from './catalog-model.ts';
import {
  EFFECT_FAMILY_IDS,
  familyById,
  familyOfEngine,
  type EffectFamilyId,
} from './effect-families.ts';

export type GenreCategory = 'speculative' | 'grounded';
export type CategoryFilter = 'all' | GenreCategory;

export type CatalogRoute =
  | { page: 'hub' }
  | { page: 'genre'; genre: string; familyFilter?: EffectFamilyId }
  | { page: 'family'; familyId: EffectFamilyId; categoryFilter?: CategoryFilter }
  | { page: 'favorites' }
  | { page: 'recent' }
  | { page: 'saved' }
  | { page: 'all' };

export type CatalogPage = CatalogRoute['page'];

export const HUB: CatalogRoute = { page: 'hub' };

/** The 4 + 4 bundled genres, in hub order (2×2 grid per segment). */
export const GENRES_BY_CATEGORY: Readonly<Record<GenreCategory, readonly string[]>> = {
  speculative: ['litrpg', 'scifi', 'fantasy', 'horror'],
  grounded: ['mystery', 'historical', 'literary', 'romance'],
};

/** Category of a genre id; unknown genres (future packs) count as Speculative. */
export const categoryOfGenre = (genre: string): GenreCategory =>
  GENRES_BY_CATEGORY.grounded.includes(genre) ? 'grounded' : 'speculative';

/** Core archetypes that read as grounded / documentary rather than speculative. */
const GROUNDED_CORE: ReadonlySet<string> = new Set([
  'classified-dossier',
  'editorial-minimal',
]);

/**
 * Default hub segment from the book's `visualDna` (an archetype id or a custom object): genre
 * archetypes → Speculative, grounded archetypes → Grounded, core ones by feel; custom → Speculative.
 */
export function defaultCategory(visualDna: unknown): GenreCategory {
  if (!isDnaArchetypeId(visualDna)) return 'speculative';
  const cat = dnaCategoryOf(visualDna);
  if (cat === 'grounded') return 'grounded';
  if (cat === 'genre') return 'speculative';
  return GROUNDED_CORE.has(visualDna) ? 'grounded' : 'speculative';
}

export const canGoBack = (route: CatalogRoute): boolean => route.page !== 'hub';

/** The Saved tab: favorites first, then recent cues that are not favorites (no duplicates). */
export const savedIds = (favorites: readonly string[], recent: readonly string[]): string[] => [
  ...favorites,
  ...recent.filter((id) => !favorites.includes(id)),
];

/** Hub tabs of the Cue Picker. */
export type HubTab = 'genres' | 'effects' | 'saved';
export const HUB_TABS: readonly HubTab[] = ['genres', 'effects', 'saved'];

/** Curated 6 essential blueprints surfaced in the Start Here shelf for first-time authors. */
export const START_HERE_IDS = [
  'cyberbrain-link',
  'police-dossier',
  'system-notification',
  'dice-throw-3d',
  'wax-seal-letter',
  'editors-footnote',
] as const;

/** Every sub-page is one level deep, so Back always lands on the hub. */
export const backRoute = (): CatalogRoute => HUB;

/** Header title: an active query searches the whole catalog, so it never wears a sub-page name. */
export function headerTitleKey(route: CatalogRoute, query: string): StringKey {
  if (query.trim().length > 0) return 'catalog.searchAllTitle';
  switch (route.page) {
    case 'genre':
      return `catalog.genreTitle.${route.genre}` as StringKey;
    case 'family':
      return familyById(route.familyId).labelKey;
    case 'favorites':
      return 'catalog.hub.favorites';
    case 'recent':
      return 'catalog.hub.recent';
    case 'saved':
      return 'picker.tab.saved';
    case 'all':
      return 'catalog.hub.all';
    default:
      return 'catalog.title';
  }
}

/** Back (arrow or hardware): clear an active search first and stay on the sub-page. */
export function backAction(route: CatalogRoute, query: string): 'clear-search' | 'hub' | 'close' {
  if (query.trim().length > 0) return 'clear-search';
  return canGoBack(route) ? 'hub' : 'close';
}

/** Same route with its sub-filter changed (no-op on routes without one). */
export function withSubFilter(route: CatalogRoute, value: string): CatalogRoute {
  if (route.page === 'genre') {
    return value === 'all'
      ? { page: 'genre', genre: route.genre }
      : { ...route, familyFilter: value as EffectFamilyId };
  }
  if (route.page === 'family') return { ...route, categoryFilter: value as CategoryFilter };
  return route;
}

/** Current sub-filter value ('all' when none / not applicable). */
export function subFilterOf(route: CatalogRoute): string {
  if (route.page === 'genre') return route.familyFilter ?? 'all';
  if (route.page === 'family') return route.categoryFilter ?? 'all';
  return 'all';
}

/** Only Genre and Family pages get the single compact sub-filter row. */
export const hasSubFilter = (route: CatalogRoute): boolean =>
  route.page === 'genre' || route.page === 'family';

/**
 * The SQL-side query for a route (text search is CatalogSearchView's job). Family / category
 * narrowing spans several engines or genres, so it runs in `filterForRoute` on the rows.
 * `null` = nothing to fetch (empty Favorites / Recent).
 */
export function routeQuery(
  route: CatalogRoute,
  favorites: readonly string[],
  recent: readonly string[],
): CatalogQuery | null {
  const q: CatalogQuery = { limit: CATALOG_LIMIT };
  switch (route.page) {
    case 'genre':
      return { ...q, genre: route.genre };
    case 'favorites':
      return favorites.length ? { ...q, ids: favorites } : null;
    case 'recent':
      return recent.length ? { ...q, ids: recent } : null;
    case 'saved': {
      const ids = savedIds(favorites, recent);
      return ids.length ? { ...q, ids } : null;
    }
    case 'hub':
      return null;
    default:
      return q;
  }
}

interface RowLike {
  engine: string;
  genre: string;
}

/** Client-side narrowing for a route's family / category / sub-filter. */
export function filterForRoute<T extends { row: RowLike }>(
  route: CatalogRoute,
  items: readonly T[],
): T[] {
  if (route.page === 'family') {
    const engines = familyById(route.familyId).engines as readonly string[];
    const cat = route.categoryFilter ?? 'all';
    return items.filter(
      (e) =>
        engines.includes(e.row.engine) && (cat === 'all' || categoryOfGenre(e.row.genre) === cat),
    );
  }
  if (route.page === 'genre' && route.familyFilter) {
    const fam = route.familyFilter;
    return items.filter((e) => familyOfEngine(e.row.engine) === fam);
  }
  return [...items];
}

/** Recent keeps most-recent-first order (SQL returns rows in catalog order). */
export function orderByIds<T extends { row: { id: string } }>(
  items: readonly T[],
  ids: readonly string[],
): T[] {
  const rank = new Map(ids.map((id, i) => [id, i]));
  return [...items].sort((a, b) => (rank.get(a.row.id) ?? 1e9) - (rank.get(b.row.id) ?? 1e9));
}

/** Families present in a genre's rows, in hub order: the Genre page's sub-filter options. */
export function familiesInRows(items: readonly { row: RowLike }[]): EffectFamilyId[] {
  const present = new Set(items.map((e) => familyOfEngine(e.row.engine)));
  return EFFECT_FAMILY_IDS.filter((f) => present.has(f));
}

// Last route of this app session, so closing the picker for the cue form (Page 2) and reopening
// Insert Cue lands on the same sub-page instead of the hub.
let lastRoute: CatalogRoute = HUB;
export const recallRoute = (): CatalogRoute => lastRoute;
export const rememberRoute = (route: CatalogRoute): void => {
  lastRoute = route;
};
