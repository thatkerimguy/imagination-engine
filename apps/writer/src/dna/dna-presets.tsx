// Category tab bar and preset cards of the Visual DNA Studio (22 presets, 6 / 8 / 8).
import {
  DNA_ARCHETYPES,
  resolveVisualDna,
  type DnaArchetypeId,
  type DnaCategory,
} from '@kn/core/dna';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { StringKey } from '../i18n/i18n.ts';
import { Glyph } from '../ui/Glyph.tsx';
import { tapFeedback } from '../ui/haptics.ts';
import { Press } from '../ui/Press.tsx';
import { Txt } from '../ui/Txt.tsx';
import { radius, space, TOUCH } from '../ui/tokens.ts';
import { useTheme } from '../ui/theme.tsx';
import { categoryTabs } from './dna-categories.ts';
import { fontFamilyFor } from './dna-fonts.ts';

const MIN = Math.max(48, TOUCH);

export function CategoryBar(p: { value: DnaCategory; onPick(c: DnaCategory): void }): ReactNode {
  const { t } = useI18n();
  const { colors } = useTheme();
  return (
    <View style={styles.bar} accessibilityRole="tablist">
      {categoryTabs().map(({ id, count }) => {
        const active = id === p.value;
        const label = t(`dna.cat.${id}` as StringKey);
        return (
          <Press
            key={id}
            wash={null}
            accessibilityRole="tab"
            accessibilityLabel={`${label}, ${count}`}
            accessibilityState={{ selected: active }}
            testID={`dna-cat-${id}`}
            onPress={() => {
              tapFeedback();
              p.onPick(id);
            }}
            style={[
              styles.tab,
              {
                borderColor: active ? colors.accent : colors.hairline,
                backgroundColor: active ? colors.accentSoft : 'transparent',
              },
            ]}
          >
            <Txt variant="label" color={active ? 'accent' : 'ink'} numberOfLines={1}>
              {`${label} (${count})`}
            </Txt>
          </Press>
        );
      })}
    </View>
  );
}

export function PresetCard(p: {
  id: DnaArchetypeId;
  selected: boolean;
  locked?: boolean;
  onPick(): void;
}): ReactNode {
  const { t } = useI18n();
  const { colors, dark } = useTheme();
  const dna = DNA_ARCHETYPES[p.id];
  const c = resolveVisualDna(dna, dark ? 'dark' : 'light').colors;
  const name = t(`dna.arch.${p.id}` as StringKey);
  const sub = t(`dna.sub.${p.id}` as StringKey);
  return (
    <Press
      accessibilityRole="radio"
      accessibilityLabel={`${name}. ${sub}${p.locked ? `, ${t('billing.lockedBadge')}` : ''}`}
      accessibilityState={{ selected: p.selected, checked: p.selected }}
      testID={`dna-archetype-${p.id}`}
      onPress={p.onPick}
      wash={null}
      style={[
        styles.preset,
        {
          borderColor: p.selected ? colors.accent : colors.hairline,
          borderWidth: p.selected ? 2 : 1,
          backgroundColor: c['--dna-bg'],
        },
      ]}
    >
      <View style={styles.swatchRow}>
        {(['--dna-accent', '--dna-accent-2', '--dna-ink'] as const).map((k) => (
          <View
            key={k}
            style={[styles.swatch, { backgroundColor: c[k], borderColor: c['--dna-border'] }]}
          />
        ))}
        {p.locked ? (
          <View style={styles.lock} testID={`dna-lock-${p.id}`}>
            <Glyph name="lock" size={13} color={c['--dna-ink'] as `#${string}`} />
          </View>
        ) : null}
      </View>
      <Txt
        color={c['--dna-ink'] as `#${string}`}
        numberOfLines={2}
        style={{ fontFamily: fontFamilyFor(dna.typography.display), fontSize: 14, lineHeight: 18 }}
      >
        {name}
      </Txt>
      <Txt
        variant="meta"
        color={c['--dna-ink'] as `#${string}`}
        numberOfLines={3}
        style={{ opacity: 0.72 }}
        testID={`dna-sub-${p.id}`}
      >
        {sub}
      </Txt>
    </Press>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', gap: space.xs },
  tab: {
    flex: 1,
    minHeight: MIN,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: space.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  preset: {
    width: '48%',
    flexGrow: 1,
    minHeight: MIN + 40,
    padding: space.xs,
    gap: 6,
    borderRadius: radius.md,
  },
  swatchRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  lock: { marginLeft: 'auto', opacity: 0.75 },
  swatch: { width: 18, height: 18, borderRadius: 9, borderWidth: 1 },
});
