// Presentational tiles and rows of the Cue Picker hub.
import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { Glyph } from '../ui/Glyph.tsx';
import { Press } from '../ui/Press.tsx';
import { Txt } from '../ui/Txt.tsx';
import { radius, space } from '../ui/tokens.ts';
import { useTheme } from '../ui/theme.tsx';

export function Tile(p: {
  testID: string;
  a11y: string;
  minHeight: number;
  /** Column layout (icon row, title, subtitle) instead of the default icon-left row. */
  stacked?: boolean;
  onPress(): void;
  children: ReactNode;
}): ReactNode {
  const { colors } = useTheme();
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={p.a11y}
      testID={p.testID}
      onPress={p.onPress}
      style={[
        styles.tile,
        p.stacked && styles.stacked,
        { minHeight: p.minHeight, backgroundColor: colors.surface, borderColor: colors.hairline },
      ]}
    >
      {p.children}
    </Press>
  );
}

export function NavRow(p: {
  testID: string;
  label: string;
  meta: string;
  last?: boolean;
  onPress(): void;
}): ReactNode {
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={`${p.label}, ${p.meta}`}
      testID={p.testID}
      onPress={p.onPress}
      style={styles.navRow}
    >
      <Txt variant="bodyStrong" numberOfLines={2} style={styles.grow}>
        {p.label}
        <Txt variant="body" color="inkSecondary">{` · ${p.meta}`}</Txt>
      </Txt>
      <Glyph name="chevron-right" />
    </Press>
  );
}

const styles = StyleSheet.create({
  tile: {
    flexBasis: '48%',
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  stacked: { flexDirection: 'column', alignItems: 'stretch', gap: 2, paddingVertical: space.sm },
  grow: { flex: 1, minWidth: 0 },
  navRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.md,
  },
});
