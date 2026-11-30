// Presentational rows of the Cue Picker tabs: one compact, labeled, hairline-separated row.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Glyph, type GlyphName } from '../ui/Glyph.tsx';
import { Press } from '../ui/Press.tsx';
import { Txt } from '../ui/Txt.tsx';
import { MIN_TOUCH } from '../ui/a11y.ts';
import { radius, space } from '../ui/tokens.ts';
import { useTheme } from '../ui/theme.tsx';

export function HubRow(p: {
  testID: string;
  a11y: string;
  title: string;
  subtitle?: string;
  count?: number;
  icon?: GlyphName;
  onPress(): void;
}): ReactNode {
  const { colors } = useTheme();
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={p.a11y}
      testID={p.testID}
      onPress={p.onPress}
      style={[styles.row, { borderColor: colors.hairline }]}
    >
      {p.icon ? (
        <View style={[styles.icon, { backgroundColor: colors.accentSoft }]}>
          <Glyph name={p.icon} size={18} color="accent" />
        </View>
      ) : null}
      <View style={styles.text}>
        <Txt variant="bodyStrong" numberOfLines={1}>
          {p.title}
        </Txt>
        {p.subtitle ? (
          <Txt variant="meta" color="inkSecondary" numberOfLines={1}>
            {p.subtitle}
          </Txt>
        ) : null}
      </View>
      {p.count !== undefined ? (
        <Txt variant="meta" color="inkSecondary">
          {p.count}
        </Txt>
      ) : null}
      <Glyph name="chevron-right" size={16} />
    </Press>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: MIN_TOUCH + 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderBottomWidth: 1,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, minWidth: 0 },
});
