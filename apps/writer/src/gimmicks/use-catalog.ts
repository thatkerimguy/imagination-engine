// Catalog browser state: seeds the catalog, debounced FTS search, genre facets, Favorites, Recent.
import type { GimmickBlueprint } from '@kn/core/gimmicks';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CatalogRepository, type CatalogEntry } from '../db/catalog-repo.ts';
import type { CatalogFacet, CatalogQuery } from '../db/port.ts';
import { useRepository } from '../store/context.tsx';
import { CATALOG_LIMIT, searchQuery } from './catalog-model.ts';
import { ensureCatalogSeeded } from './catalog-seed.ts';

export const SEARCH_DEBOUNCE_MS = 120;

/** Engine + genre of every catalog row: the hub's family counts come from one cheap query. */
export interface RowFacet {
  engine: string;
  genre: string;
}

export interface CatalogState {
  ready: boolean;
  text: string;
  setText(t: string): void;
  /** Instant FTS hits for the debounced text (empty while the text is blank). */
  searchResults: CatalogEntry[];
  facets: CatalogFacet[];
  rows: RowFacet[];
  total: number;
  favoriteIds: string[];
  recentIds: string[];
  /** Verified installed packs (hub row meta). */
  verifiedPacks: number;
  favorites: ReadonlySet<string>;
  /** Bumps after a pack install / removal so pages refetch. */
  rev: number;
  toggleFavorite(id: string): void;
  pushRecent(id: string): void;
  /** Runs a route query; `null` resolves to no rows. */
  query(q: CatalogQuery | null): Promise<CatalogEntry[]>;
  /** Re-reads facets + results after a pack install / removal. */
  reload(): void;
}

export function useCatalog(enabled: boolean): CatalogState {
  const db = useRepository().db;
  const catalog = useMemo(() => new CatalogRepository(db), [db]);
  const [ready, setReady] = useState(false);
  const [text, setText] = useState('');
  const [debounced, setDebounced] = useState('');
  const [facets, setFacets] = useState<CatalogFacet[]>([]);
  const [rows, setRows] = useState<RowFacet[]>([]);
  const [favs, setFavs] = useState<string[]>([]);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [verifiedPacks, setVerifiedPacks] = useState(0);
  const [searchResults, setResults] = useState<CatalogEntry[]>([]);
  const ticket = useRef(0);
  const [rev, setRev] = useState(0);

  const refreshMeta = useCallback(async () => {
    const [f, fav, rec, all, packs] = await Promise.all([
      catalog.genreCounts(),
      catalog.favorites(),
      catalog.recent(),
      catalog.search({ limit: CATALOG_LIMIT }),
      catalog.listInstalledPacks(),
    ]);
    setFacets(f);
    setFavs(fav);
    setRecentIds(rec);
    setRows(all.map((e) => ({ engine: e.row.engine, genre: e.row.genre })));
    setVerifiedPacks(packs.filter((p) => p.verified).length);
  }, [catalog]);

  useEffect(() => {
    if (!enabled) return;
    let live = true;
    ensureCatalogSeeded(db)
      .then(refreshMeta)
      .catch((e: unknown) => console.warn('[writer] catalog seed failed', e))
      .finally(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, [enabled, db, refreshMeta]);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(text), text ? SEARCH_DEBOUNCE_MS : 0);
    return () => clearTimeout(id);
  }, [text]);

  useEffect(() => {
    if (!ready || !enabled) return;
    const mine = ++ticket.current;
    const q = searchQuery(debounced);
    const run = q ? catalog.search(q) : Promise.resolve<CatalogEntry[]>([]);
    run.then(
      (r) => mine === ticket.current && setResults(r.filter((e) => e.blueprint)),
      () => undefined,
    );
  }, [ready, enabled, catalog, debounced, rev]);

  const toggleFavorite = useCallback(
    (id: string) => void catalog.toggleFavorite(id).then(() => catalog.favorites().then(setFavs)),
    [catalog],
  );
  const pushRecent = useCallback((id: string) => void catalog.pushRecent(id), [catalog]);
  const reload = useCallback(() => {
    setRev((r) => r + 1);
    void refreshMeta();
  }, [refreshMeta]);
  const query = useCallback(
    async (q: CatalogQuery | null) =>
      q ? (await catalog.search(q)).filter((e) => e.blueprint) : [],
    [catalog],
  );
  const favorites = useMemo(() => new Set(favs), [favs]);
  return {
    ready,
    text,
    setText,
    searchResults,
    facets,
    rows,
    total: rows.length,
    favoriteIds: favs,
    recentIds,
    verifiedPacks,
    favorites,
    rev,
    toggleFavorite,
    pushRecent,
    query,
    reload,
  };
}

/** Resolves a cue's blueprint: starter data synchronously, the catalog when it is not a starter. */
export function useBlueprint(
  id: string | null,
  starter: GimmickBlueprint | null,
): GimmickBlueprint | null {
  const db = useRepository().db;
  const [found, setFound] = useState<GimmickBlueprint | null>(starter);
  useEffect(() => {
    if (!id) return;
    if (starter) return setFound(starter);
    let live = true;
    void new CatalogRepository(db).get(id).then((b) => live && setFound(b));
    return () => {
      live = false;
    };
  }, [id, starter, db]);
  return found;
}
