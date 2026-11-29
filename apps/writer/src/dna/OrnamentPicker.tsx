// OVERHAUL-05 grouped ornament picker: the 24 grammars as Core / Genre / Grounded tabs of 8 chips,
// opening on the active ornament's tab, so Fine Tuning never scrolls through 12 raw chip rows.
import type { DnaCategory, OrnamentGrammar } from '@kn/core/dna';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { StringKey } from '../i18n/i18n.ts';
import { tapFeedback } from '../ui/haptics.ts';
import { Press } from '../ui/Press.tsx';
import { useTheme } from '../ui/theme.tsx';
import { Txt } from '../ui/Txt.tsx';
import { radius, space, TOUCH } from '../ui/tokens.ts';
import { Choice } from './dna-controls.tsx';
import { ORNAMENT_GROUPS, ornamentCategoryOf } from './dna-categories.ts';

const TABS: readonly DnaCategory[] = ['core', 'genre', 'grounded'];

export function OrnamentPicker(p: {
  value: OrnamentGrammar;
  onPick(grammar: OrnamentGrammar): void;
}): ReactNode {
  const { t } = useI18n();
  const { colors } = useTheme();
  const [tab, setTab] = useState<DnaCategory>(() => ornamentCategoryOf(p.value));
  return (
    <View style={{ gap: space.sm }} testID="dna-ornament-picker">
      <View style={styles.bar} accessibilityRole="tablist">
        {TABS.map((id) => {
          const active = id === tab;
          const holdsValue = ornamentCategoryOf(p.value) === id;
          const label = t(`dna.cat.${id}` as StringKey);
          return (
            <Press
              key={id}
              wash={null}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: active }}
              testID={`dna-orn-tab-${id}`}
              onPress={() => {
                tapFeedback();
                setTab(id);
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
                {holdsValue && !active ? `${label} ·` : label}
              </Txt>
            </Press>
          );
        })}
      </View>
      <Choice
        id="grammar"
        label="dna.grammar"
        prefix="dna.grammar"
        values={ORNAMENT_GROUPS[tab]}
        value={p.value}
        onPick={p.onPick}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', gap: space.xs },
  tab: {
    flex: 1,
    minHeight: Math.max(48, TOUCH),
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: space.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
