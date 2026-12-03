// Cue Picker body switch. The Hub stays mounted (display: 'none', like RootTabsPager) while a
// sub-page or search is showing, so Back is an un-hide with zero unmount/remount or layout thrash.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { Txt } from '../ui/Txt.tsx';
import { space } from '../ui/tokens.ts';
import { defaultCategory, type CatalogRoute } from './catalog-nav.ts';
import { CatalogHub } from './CatalogHub.tsx';
import { CatalogListPage, type CatalogListPageProps } from './CatalogListPage.tsx';
import { CatalogSearchView } from './CatalogSearchView.tsx';
import type { CatalogState } from './use-catalog.ts';

export interface CatalogBodyProps {
  cat: CatalogState;
  route: CatalogRoute;
  searching: boolean;
  visualDna: Parameters<typeof defaultCategory>[0];
  onGo(route: CatalogRoute): void;
  onCount(n: number): void;
  /** Ref-stable list props (dna, look, insert, favorite, preview). */
  list: Omit<CatalogListPageProps, 'route' | 'cat' | 'onRoute' | 'onCount'>;
}

export function CatalogBody(p: CatalogBodyProps): ReactNode {
  const { t } = useI18n();
  const { cat, route, searching, list } = p;
  if (!cat.ready) {
    return (
      <Txt color="inkSecondary" style={styles.pad}>
        {t('catalog.loading')}
      </Txt>
    );
  }
  const hubShown = route.page === 'hub' && !searching;
  return (
    <>
      <View style={hubShown ? styles.flex : styles.hidden}>
        <CatalogHub
          cat={cat}
          initialCategory={defaultCategory(p.visualDna)}
          onGo={p.onGo}
          list={list}
        />
      </View>
      {searching ? (
        <CatalogSearchView results={cat.searchResults} favorites={cat.favorites} {...list} />
      ) : route.page !== 'hub' ? (
        <CatalogListPage route={route} cat={cat} onRoute={p.onGo} onCount={p.onCount} {...list} />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hidden: { display: 'none' },
  pad: { paddingHorizontal: space.lg, gap: space.xs },
});
