// Genre chip row and Recent strip of the Catalog browser.
import type { GimmickBlueprint } from '@kn/core/gimmicks';
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { StringKey } from '../i18n/i18n.ts';
import { Press } from '../ui/Press.tsx';
import { Txt } from '../ui/Txt.tsx';
import { radius, space } from '../ui/tokens.ts';
import { useTheme } from '../ui/theme.tsx';
import { FAVORITES, genreFallbackLabel, splitGenreChips, type GenreChip } from './catalog-model.ts';

const GENRE_KEYS = new Set([
  'litrpg',
  'cyberpunk',
  'thriller',
  'fantasy',
  'mystery',
  'sci-fi',
  'scifi',
  'horror',
  'historical',
  'literary',
  'romance',
  'core',
]);

export function GenreChips({
  chips,
  active,
  onPick,
}: {
  chips: GenreChip[];
  active: string;
  onPick(id: string): void;
}): ReactNode {
  const { t } = useI18n();
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const chipLabel = (id: string): string =>
    id === 'all' || id === FAVORITES || GENRE_KEYS.has(id)
      ? t(`catalog.genre.${id}` as StringKey)
      : genreFallbackLabel(id);
  const { row, overflow } = splitGenreChips(chips, active);
  const chip = (c: GenreChip): ReactNode => {
    const on = c.id === active;
    return (
      <Press
        key={c.id}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        accessibilityLabel={t('catalog.chipA11y', { label: chipLabel(c.id), n: c.count ?? 0 })}
        testID={`catalog-chip-${c.id}`}
        wash={null}
        hitSlop={6}
        onPress={() => {
          setOpen(false);
          onPick(c.id);
        }}
        style={[
          styles.chip,
          {
            backgroundColor: on ? colors.accentSoft : 'transparent',
            borderColor: on ? colors.accent : colors.hairline,
          },
        ]}
      >
        <Txt variant="label" color={on ? 'accent' : 'inkSecondary'} numberOfLines={1}>
          {chipLabel(c.id)}
          {c.count !== null ? ` ${c.count}` : ''}
        </Txt>
      </Press>
    );
  };
  return (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipScroll}
        contentContainerStyle={styles.chips}
        keyboardShouldPersistTaps="handled"
      >
        {row.map(chip)}
        {overflow.length > 0 ? (
          <Press
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            accessibilityLabel={t('catalog.moreA11y', { n: overflow.length })}
            testID="catalog-chip-more"
            wash={null}
            onPress={() => setOpen((v) => !v)}
            style={[
              styles.more,
              {
                borderColor: open ? colors.accent : colors.hairline,
                backgroundColor: open ? colors.accentSoft : 'transparent',
              },
            ]}
          >
            <Txt variant="label" color={open ? 'accent' : 'ink'} numberOfLines={1}>
              {open ? t('catalog.less') : t('catalog.more', { n: overflow.length })}
            </Txt>
          </Press>
        ) : null}
      </ScrollView>
      {open && overflow.length > 0 ? (
        <View style={styles.wrap} testID="catalog-more-genres">
          {overflow.map(chip)}
        </View>
      ) : null}
    </View>
  );
}

export function RecentStrip({
  items,
  onPick,
}: {
  items: GimmickBlueprint[];
  onPick(bp: GimmickBlueprint): void;
}): ReactNode {
  const { t } = useI18n();
  const { colors } = useTheme();
  return (
    <View style={styles.pad}>
      <Txt variant="overline" color="inkSecondary">
        {t('catalog.recent')}
      </Txt>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        keyboardShouldPersistTaps="handled"
        testID="catalog-recent"
      >
        {items.map((bp) => (
          <Press
            key={bp.id}
            accessibilityRole="button"
            accessibilityLabel={t('catalog.insertA11y', {
              name: bp.name,
              tagline: bp.tagline,
            })}
            testID={`catalog-recent-${bp.id}`}
            onPress={() => onPick(bp)}
            style={[styles.chip, { borderColor: colors.hairline }]}
          >
            <Txt variant="label" numberOfLines={1}>
              {bp.name}
            </Txt>
          </Press>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: space.lg, gap: space.xs },
  chipScroll: { flexGrow: 0, minHeight: 52 },
  chips: {
    paddingHorizontal: space.lg,
    gap: space.xs,
    alignItems: 'center',
    paddingVertical: space.xs,
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.xs,
    paddingHorizontal: space.lg,
    paddingBottom: space.xs,
  },
  more: {
    minHeight: 48,
    minWidth: 48,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: space.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  chip: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: space.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
});
