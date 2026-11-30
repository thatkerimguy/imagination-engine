// Folio floating action button: one pill (accent, Feather plus + short label) pinned to the
// bottom-right of its parent. Used for `+ New book` and `+ New note`.
import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { Glyph } from '../ui/Glyph.tsx';
import { Press } from '../ui/Press.tsx';
import { Txt } from '../ui/Txt.tsx';
import { lift, radius, space, TOUCH } from '../ui/tokens.ts';
import { useTheme } from '../ui/theme.tsx';

export function Fab({
  label,
  onPress,
  testID,
}: {
  label: string;
  onPress(): void;
  testID?: string;
}): ReactNode {
  const { colors, dark } = useTheme();
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      testID={testID}
      style={[styles.fab, lift(dark, 2), { backgroundColor: colors.accent }]}
    >
      <Glyph name="plus" size={18} color="onAccent" />
      <Txt variant="bodyStrong" color="onAccent">
        {label}
      </Txt>
    </Press>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: space.gutter,
    bottom: space.lg,
    minHeight: TOUCH + 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
  },
});
