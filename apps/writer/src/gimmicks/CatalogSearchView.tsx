// Cue Picker search body: instant debounced FTS results over the whole catalog, same cards as a
// collection page. Clearing the search returns to the page underneath (the route is untouched).
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { Txt } from '../ui/Txt.tsx';
import { space } from '../ui/tokens.ts';
import { CatalogRows, type CatalogRowsProps } from './CatalogRows.tsx';
import type { CatalogEntry } from '../db/catalog-repo.ts';

export interface CatalogSearchViewProps extends Omit<
  CatalogRowsProps,
  'items' | 'testID' | 'accessibilityLabel'
> {
  results: CatalogEntry[];
}

export function CatalogSearchView({ results, ...rest }: CatalogSearchViewProps): ReactNode {
  const { t, tn } = useI18n();
  if (results.length === 0) {
    return (
      <View style={styles.empty} testID="catalog-empty">
        <Txt variant="bodyStrong">{t('catalog.empty')}</Txt>
        <Txt variant="meta" color="inkSecondary">
          {t('catalog.emptyHint')}
        </Txt>
      </View>
    );
  }
  return (
    <CatalogRows
      {...rest}
      items={results}
      testID="catalog-search-results"
      accessibilityLabel={tn('catalog.searchResults', results.length)}
    />
  );
}

const styles = StyleSheet.create({
  empty: { paddingHorizontal: space.lg, paddingVertical: space.xl, gap: space.xs },
});
