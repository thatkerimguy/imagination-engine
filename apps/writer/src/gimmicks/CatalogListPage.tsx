// Cue Picker Page 1: a collection (genre, effect family, Favorites, Recent or All) with at most
// one compact sub-filter row above a virtualized list of blueprint cards.
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { CatalogEntry } from '../db/catalog-repo.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { StringKey } from '../i18n/i18n.ts';
import { SegmentControl, type SegmentOption } from '../ui/SegmentControl.tsx';
import { Txt } from '../ui/Txt.tsx';
import { space } from '../ui/tokens.ts';
import {
  familiesInRows,
  filterForRoute,
  hasSubFilter,
  orderByIds,
  savedIds,
  routeQuery,
  subFilterOf,
  withSubFilter,
  type CatalogRoute,
} from './catalog-nav.ts';
import { CatalogFamilyPills } from './CatalogFamilyPills.tsx';
import { CatalogRows, type CatalogRowsProps } from './CatalogRows.tsx';
import type { CatalogState } from './use-catalog.ts';

export interface CatalogListPageProps extends Omit<
  CatalogRowsProps,
  'items' | 'testID' | 'accessibilityLabel' | 'favorites'
> {
  route: CatalogRoute;
  cat: CatalogState;
  onRoute(route: CatalogRoute): void;
  onCount(n: number): void;
}

function emptyKeys(page: CatalogRoute['page']): [StringKey, StringKey] {
  if (page === 'favorites') return ['catalog.emptyFavs', 'catalog.emptyFavsHint'];
  if (page === 'recent') return ['catalog.emptyRecent', 'catalog.emptyRecentHint'];
  if (page === 'saved') return ['picker.emptySaved', 'picker.emptySavedHint'];
  return ['catalog.emptyFamily', 'catalog.emptyFamilyHint'];
}

export function CatalogListPage(p: CatalogListPageProps): ReactNode {
  const { t, tn } = useI18n();
  const { route, cat, onCount } = p;
  const { query, rev } = cat;
  const [rows, setRows] = useState<CatalogEntry[] | null>(null);
  const q = useMemo(
    () => routeQuery(route, cat.favoriteIds, cat.recentIds),
    // The genre sub-filter narrows client-side, so only the SQL-relevant fields refetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [route.page, route.page === 'genre' ? route.genre : '', cat.favoriteIds, cat.recentIds],
  );
  useEffect(() => {
    let live = true;
    void query(q).then((r) => live && setRows(r));
    return () => {
      live = false;
    };
  }, [query, q, rev]);
  const base = useMemo(() => {
    if (!rows) return [];
    if (route.page === 'recent') return orderByIds(rows, cat.recentIds);
    if (route.page === 'saved') return orderByIds(rows, savedIds(cat.favoriteIds, cat.recentIds));
    return rows;
  }, [route.page, rows, cat.recentIds, cat.favoriteIds]);
  const shown = useMemo(() => filterForRoute(route, base), [route, base]);
  useEffect(() => onCount(shown.length), [shown.length, onCount]);

  const families = route.page === 'genre' ? familiesInRows(base) : [];
  const segs: SegmentOption<string>[] = (['all', 'speculative', 'grounded'] as const).map((v) => ({
    value: v,
    label: t(`catalog.sub.${v}` as StringKey),
    testID: `catalog-subfilter-${v}`,
  }));
  const [emptyTitle, emptyHint] = emptyKeys(route.page);
  return (
    <View style={styles.page} testID={`catalog-page-${route.page}`}>
      {hasSubFilter(route) && route.page === 'genre' && families.length > 1 ? (
        <CatalogFamilyPills
          families={families}
          value={subFilterOf(route)}
          onChange={(v) => p.onRoute(withSubFilter(route, v))}
        />
      ) : null}
      {route.page === 'family' ? (
        <View style={styles.filter}>
          <SegmentControl
            compact
            options={segs}
            value={subFilterOf(route)}
            onChange={(v) => p.onRoute(withSubFilter(route, v))}
            accessibilityLabel={t('catalog.sub.all')}
            testID="catalog-subfilter"
          />
        </View>
      ) : null}
      {rows === null ? (
        <Txt color="inkSecondary" style={styles.filter}>
          {t('catalog.loading')}
        </Txt>
      ) : shown.length === 0 ? (
        <View style={styles.empty} testID="catalog-empty">
          <Txt variant="bodyStrong">{t(emptyTitle)}</Txt>
          <Txt variant="meta" color="inkSecondary">
            {t(emptyHint)}
          </Txt>
        </View>
      ) : (
        <CatalogRows
          items={shown}
          dna={p.dna}
          look={p.look}
          favorites={cat.favorites}
          onInsert={p.onInsert}
          onToggleFavorite={p.onToggleFavorite}
          onPreview={p.onPreview}
          testID="catalog-list"
          accessibilityLabel={tn('catalog.items', shown.length)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  filter: { paddingHorizontal: space.lg, paddingVertical: space.xs },
  empty: { paddingHorizontal: space.lg, paddingVertical: space.xl, gap: space.xs },
});
