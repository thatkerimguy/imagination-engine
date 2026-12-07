// Cue Picker home: a 3-tab segmented body (Genres | Effects | Saved). Genres lists the 8 genres
// under a Speculative | Grounded switch, Effects lists the 6 effect families, Saved lists
// favorites + recent. Every row opens a collection page (or, for Saved, shows the cues inline).
import { useMemo, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { StringKey } from '../i18n/i18n.ts';
import { SegmentControl, type SegmentOption } from '../ui/SegmentControl.tsx';
import { SectionLabel } from '../ui/Page.tsx';
import { space } from '../ui/tokens.ts';
import {
  GENRES_BY_CATEGORY,
  HUB_TABS,
  type CatalogRoute,
  type GenreCategory,
  type HubTab,
} from './catalog-nav.ts';
import { CatalogListPage, type CatalogListPageProps } from './CatalogListPage.tsx';
import { HubRow } from './CatalogHubParts.tsx';
import { StartHereShelf } from './StartHereShelf.tsx';
import { EFFECT_FAMILIES, familyCounts } from './effect-families.ts';
import type { CatalogState } from './use-catalog.ts';

export interface CatalogHubProps {
  cat: CatalogState;
  initialCategory: GenreCategory;
  onGo(route: CatalogRoute): void;
  /** Props the Saved tab's inline list needs (cards, insert, favorite, preview). */
  list: Omit<CatalogListPageProps, 'route' | 'cat' | 'onRoute' | 'onCount'>;
}

export function CatalogHub(p: CatalogHubProps): ReactNode {
  const { t } = useI18n();
  const { cat } = p;
  const [tab, setTab] = useState<HubTab>('genres');
  const tabs: SegmentOption<HubTab>[] = HUB_TABS.map((v) => ({
    value: v,
    label: t(`picker.tab.${v}` as StringKey),
    testID: `catalog-tab-${v}`,
  }));
  return (
    <View style={styles.flex} testID="catalog-hub">
      <View style={styles.tabs}>
        <SegmentControl<HubTab>
          options={tabs}
          value={tab}
          onChange={setTab}
          accessibilityLabel={t('picker.tabsA11y')}
          testID="catalog-tabs"
        />
      </View>
      {tab === 'genres' ? <GenresTab {...p} /> : null}
      {tab === 'effects' ? <EffectsTab {...p} /> : null}
      {tab === 'saved' ? (
        <CatalogListPage
          {...p.list}
          route={{ page: 'saved' }}
          cat={cat}
          onRoute={p.onGo}
          onCount={noop}
        />
      ) : null}
    </View>
  );
}

const noop = (): void => undefined;

function GenresTab(p: CatalogHubProps): ReactNode {
  const { t, tn } = useI18n();
  const counts = useMemo(
    () => new Map(p.cat.facets.map((f) => [f.genre, f.count])),
    [p.cat.facets],
  );
  const categories: readonly GenreCategory[] =
    p.initialCategory === 'grounded' ? ['grounded', 'speculative'] : ['speculative', 'grounded'];
  return (
    <ScrollView
      contentContainerStyle={styles.body}
      keyboardShouldPersistTaps="handled"
      testID="catalog-section-genres"
    >
      <StartHereShelf
        cat={p.cat}
        dna={p.list.dna}
        look={p.list.look}
        onInsert={p.list.onInsert}
        onPreview={p.list.onPreview}
      />
      {categories.map((cat) => (
        <View key={cat} style={styles.catGroup}>
          <SectionLabel>
            {t(cat === 'speculative' ? 'catalog.hub.speculative' : 'catalog.hub.grounded', {
              n: GENRES_BY_CATEGORY[cat].length,
            })}
          </SectionLabel>
          {GENRES_BY_CATEGORY[cat].map((g) => {
            const label = t(`catalog.genreTitle.${g}` as StringKey);
            const n = counts.get(g) ?? 0;
            return (
              <HubRow
                key={g}
                testID={`catalog-genre-card-${g}`}
                a11y={t('catalog.hub.cardA11y', { label, n })}
                title={label}
                subtitle={tn('catalog.items', n)}
                onPress={() => p.onGo({ page: 'genre', genre: g })}
              />
            );
          })}
        </View>
      ))}
    </ScrollView>
  );
}

function EffectsTab(p: CatalogHubProps): ReactNode {
  const { t } = useI18n();
  const fam = useMemo(() => familyCounts(p.cat.rows), [p.cat.rows]);
  return (
    <ScrollView
      contentContainerStyle={styles.body}
      keyboardShouldPersistTaps="handled"
      testID="catalog-section-families"
    >
      {EFFECT_FAMILIES.map((f) => (
        <HubRow
          key={f.id}
          testID={`catalog-family-card-${f.id}`}
          a11y={t('catalog.hub.cardA11y', { label: t(f.labelKey), n: fam[f.id] })}
          title={t(f.labelKey)}
          subtitle={t(f.subtitleKey)}
          count={fam[f.id]}
          icon={f.icon}
          onPress={() => p.onGo({ page: 'family', familyId: f.id })}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  tabs: { paddingHorizontal: space.lg, paddingTop: space.xs, paddingBottom: space.xs },
  body: { paddingHorizontal: space.lg, paddingBottom: space.xl, gap: space.xxs },
  catGroup: { gap: space.xxs },
});
