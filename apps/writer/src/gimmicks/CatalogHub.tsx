// Cue Picker Page 0: quick Favorites / Recent tiles, Browse by genre (Speculative | Grounded
// segments + a 2x2 grid), Browse by effect (6 family cards) and the All / Packs rows.
// No chip strips and no horizontal scrolling.
import { useMemo, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { StringKey } from '../i18n/i18n.ts';
import { CardGroup } from '../ui/CardGroup.tsx';
import { Glyph, type GlyphName } from '../ui/Glyph.tsx';
import { SegmentControl, type SegmentOption } from '../ui/SegmentControl.tsx';
import { Txt } from '../ui/Txt.tsx';
import { radius, space } from '../ui/tokens.ts';
import { useTheme } from '../ui/theme.tsx';
import { GENRES_BY_CATEGORY, type CatalogRoute, type GenreCategory } from './catalog-nav.ts';
import { EFFECT_FAMILIES, familyCounts } from './effect-families.ts';
import { NavRow, Tile } from './CatalogHubParts.tsx';
import type { CatalogState } from './use-catalog.ts';

export interface CatalogHubProps {
  cat: CatalogState;
  initialCategory: GenreCategory;
  onGo(route: CatalogRoute): void;
  onOpenPacks(): void;
}

export function CatalogHub(p: CatalogHubProps): ReactNode {
  const { t, tn } = useI18n();
  const { colors } = useTheme();
  const { cat } = p;
  const [category, setCategory] = useState<GenreCategory>(p.initialCategory);
  const counts = useMemo(() => new Map(cat.facets.map((f) => [f.genre, f.count])), [cat.facets]);
  const fam = useMemo(() => familyCounts(cat.rows), [cat.rows]);
  const genres = GENRES_BY_CATEGORY[category];
  const quick: { id: string; icon: GlyphName; label: StringKey; n: number; route: CatalogRoute }[] =
    [
      {
        id: 'favorites',
        icon: 'star',
        label: 'catalog.hub.favorites',
        n: cat.favoriteIds.length,
        route: { page: 'favorites' },
      },
      {
        id: 'recent',
        icon: 'clock',
        label: 'catalog.hub.recent',
        n: cat.recentIds.length,
        route: { page: 'recent' },
      },
    ];
  const segOptions: SegmentOption<GenreCategory>[] = (['speculative', 'grounded'] as const).map(
    (c) => ({
      value: c,
      label: t(c === 'speculative' ? 'catalog.hub.speculative' : 'catalog.hub.grounded', {
        n: GENRES_BY_CATEGORY[c].length,
      }),
      testID: `catalog-hub-category-${c}`,
    }),
  );
  const header = (key: StringKey): ReactNode => (
    <Txt variant="label" color="inkSecondary" accessibilityRole="header" style={styles.section}>
      {t(key)}
    </Txt>
  );
  return (
    <ScrollView
      contentContainerStyle={styles.body}
      keyboardShouldPersistTaps="handled"
      testID="catalog-hub"
    >
      <View style={styles.grid}>
        {quick.map((q) => (
          <Tile
            key={q.id}
            testID={`catalog-hub-${q.id}`}
            a11y={t('catalog.hub.cardA11y', { label: t(q.label), n: q.n })}
            minHeight={56}
            onPress={() => p.onGo(q.route)}
          >
            <Glyph name={q.icon} color="accent" />
            <Txt variant="bodyStrong" numberOfLines={2} style={styles.grow}>
              {t(q.label)}
            </Txt>
            <Txt variant="meta" color="inkSecondary">
              {q.n}
            </Txt>
          </Tile>
        ))}
      </View>
      <View testID="catalog-section-genres" style={styles.group}>
        {header('catalog.hub.genres')}
        <SegmentControl<GenreCategory>
          options={segOptions}
          value={category}
          onChange={setCategory}
          accessibilityLabel={t('catalog.hub.genres')}
          testID="catalog-hub-category"
        />
        <View style={styles.grid}>
          {genres.map((g) => {
            const label = t(`catalog.genreTitle.${g}` as StringKey);
            const n = counts.get(g) ?? 0;
            return (
              <Tile
                key={g}
                testID={`catalog-genre-card-${g}`}
                a11y={t('catalog.hub.cardA11y', { label, n })}
                minHeight={68}
                onPress={() => p.onGo({ page: 'genre', genre: g })}
              >
                <View style={[styles.dot, { backgroundColor: colors.accent }]} />
                <View style={styles.grow}>
                  <Txt variant="bodyStrong" numberOfLines={2}>
                    {label}
                  </Txt>
                  <Txt variant="meta" color="inkSecondary">
                    {tn('catalog.items', n)}
                  </Txt>
                </View>
                <Glyph name="chevron-right" size={16} />
              </Tile>
            );
          })}
        </View>
      </View>
      <View testID="catalog-section-families" style={styles.group}>
        {header('catalog.hub.families')}
        <View style={styles.grid}>
          {EFFECT_FAMILIES.map((f) => (
            <Tile
              key={f.id}
              testID={`catalog-family-card-${f.id}`}
              a11y={t('catalog.hub.cardA11y', { label: t(f.labelKey), n: fam[f.id] })}
              minHeight={72}
              stacked
              onPress={() => p.onGo({ page: 'family', familyId: f.id })}
            >
              <View style={styles.famTop}>
                <Glyph name={f.icon} color="accent" />
                <Txt variant="meta" color="inkSecondary">
                  {fam[f.id]}
                </Txt>
              </View>
              <Txt variant="bodyStrong" numberOfLines={2}>
                {t(f.labelKey)}
              </Txt>
              <Txt variant="meta" color="inkSecondary" numberOfLines={1}>
                {t(f.subtitleKey)}
              </Txt>
            </Tile>
          ))}
        </View>
      </View>
      <CardGroup>
        <NavRow
          testID="catalog-hub-all"
          label={t('catalog.hub.all')}
          meta={String(cat.total)}
          onPress={() => p.onGo({ page: 'all' })}
        />
        <NavRow
          testID="catalog-hub-packs"
          label={t('catalog.hub.packs')}
          meta={t('catalog.hub.packsMeta', { n: cat.verifiedPacks })}
          onPress={p.onOpenPacks}
        />
      </CardGroup>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: space.lg,
    paddingTop: space.sm,
    paddingBottom: space.xl,
    gap: space.md,
  },
  group: { gap: space.xs },
  section: { paddingHorizontal: space.xxs },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  grow: { flex: 1, minWidth: 0 },
  famTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dot: { width: 10, height: 10, borderRadius: radius.pill },
});
