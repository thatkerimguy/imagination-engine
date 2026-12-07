// Curated "Start Here" (6 essentials) horizontal shelf at the top of the Story Effects picker.
import type { BookVisualDna, ResolvedVisualDna } from '@kn/core/dna';
import type { GimmickBlueprint } from '@kn/core/gimmicks';
import { useEffect, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import type { CatalogEntry } from '../db/catalog-repo.ts';
import { radiusDp } from '../dna/dna-look.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { StringKey } from '../i18n/i18n.ts';
import { Glyph } from '../ui/Glyph.tsx';
import { SectionLabel } from '../ui/Page.tsx';
import { Press } from '../ui/Press.tsx';
import { Txt } from '../ui/Txt.tsx';
import { hitSlopFor } from '../ui/a11y.ts';
import { useTheme } from '../ui/theme.tsx';
import { radius, space } from '../ui/tokens.ts';
import { BlueprintSilhouette } from './BlueprintSilhouette.tsx';
import { orderByIds, START_HERE_IDS } from './catalog-nav.ts';
import type { CatalogState } from './use-catalog.ts';

export interface StartHereShelfProps {
  cat: CatalogState;
  dna: BookVisualDna;
  look: ResolvedVisualDna;
  onInsert(bp: GimmickBlueprint): void;
  onPreview(bp: GimmickBlueprint): void;
}

export function StartHereShelf(p: StartHereShelfProps): ReactNode {
  const { t } = useI18n();
  const { colors } = useTheme();
  const { query, rev } = p.cat;
  const [items, setItems] = useState<CatalogEntry[]>([]);

  useEffect(() => {
    let live = true;
    void query({ ids: [...START_HERE_IDS], limit: START_HERE_IDS.length }).then((rows) => {
      if (live) setItems(orderByIds(rows, START_HERE_IDS));
    });
    return () => {
      live = false;
    };
  }, [query, rev]);

  if (items.length === 0) return null;
  const corner = radiusDp(p.dna.ornament.radius, 0.8);
  return (
    <View style={styles.section} testID="catalog-start-here">
      <SectionLabel>{t('picker.startHere')}</SectionLabel>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.row}
      >
        {items.map((entry) => {
          const bp = entry.blueprint;
          if (!bp) return null;
          return (
            <View
              key={bp.id}
              style={[
                styles.card,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.hairline },
              ]}
            >
              <Press
                accessibilityRole="button"
                accessibilityLabel={t('catalog.insertA11y', {
                  name: bp.name,
                  tagline: bp.tagline,
                })}
                testID={`start-here-${bp.id}`}
                onPress={() => p.onInsert(bp)}
                style={styles.cardMain}
              >
                <View style={styles.top}>
                  <BlueprintSilhouette engine={bp.engine} look={p.look} size={42} corner={corner} />
                  <Press
                    accessibilityRole="button"
                    accessibilityLabel={t('picker.previewA11y', { name: bp.name })}
                    testID={`start-here-preview-${bp.id}`}
                    hitSlop={hitSlopFor(28, 28)}
                    onPress={() => p.onPreview(bp)}
                    style={styles.eye}
                  >
                    <Glyph name="eye" size={16} color="inkSecondary" />
                  </Press>
                </View>
                <Txt variant="label" numberOfLines={1}>
                  {bp.name}
                </Txt>
                <View style={styles.foot}>
                  <Txt variant="caption" color="inkMuted" numberOfLines={1} style={styles.grow}>
                    {t(`engine.${bp.engine}` as StringKey)}
                  </Txt>
                  <Glyph name="plus" size={13} color="accent" />
                </View>
              </Press>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.xs, paddingBottom: space.sm },
  row: { gap: space.xs, paddingRight: space.xs },
  card: {
    width: 148,
    borderWidth: 1,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  cardMain: { padding: space.sm, gap: 4 },
  top: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  grow: { flex: 1 },
  eye: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
});
