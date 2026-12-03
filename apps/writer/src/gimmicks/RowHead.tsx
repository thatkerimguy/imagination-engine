// Row header for list/records fields: `label | ↑ ↓ | ×`. 36dp boxes, 12dp gaps and gap-bounded
// horizontal hitSlop so the remove button can never take a tap meant for move-down.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { IconBtn } from '../ui/IconBtn.tsx';
import { inlineHitSlop } from '../ui/inline-slop.ts';
import { Txt } from '../ui/Txt.tsx';
import { useTheme } from '../ui/theme.tsx';

const BOX = 36;
const GAP = 12;
const SLOP = inlineHitSlop(BOX, GAP);

export function RowHead(p: {
  item: string;
  n: number;
  count: number;
  min: number;
  onMove(d: 1 | -1): void;
  onRemove(): void;
}): ReactNode {
  const { t } = useI18n();
  const { colors } = useTheme();
  const vars = { item: p.item, n: p.n + 1 };
  return (
    <View style={styles.head}>
      <Txt variant="overline" color="inkMuted" style={styles.grow} numberOfLines={1}>
        {`${p.item} ${p.n + 1}`}
      </Txt>
      <IconBtn
        icon="arrow-up"
        box={BOX}
        size={16}
        hitSlop={SLOP}
        accessibilityLabel={t('form.moveUp', vars)}
        disabled={p.n === 0}
        onPress={() => p.onMove(-1)}
      />
      <IconBtn
        icon="arrow-down"
        box={BOX}
        size={16}
        hitSlop={SLOP}
        accessibilityLabel={t('form.moveDown', vars)}
        disabled={p.n === p.count - 1}
        onPress={() => p.onMove(1)}
      />
      <View style={[styles.divider, { backgroundColor: colors.hairline }]} />
      <IconBtn
        icon="x"
        box={BOX}
        size={16}
        hitSlop={SLOP}
        accessibilityLabel={t('form.remove', vars)}
        disabled={p.count <= p.min}
        onPress={p.onRemove}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', minHeight: BOX, gap: GAP },
  grow: { flex: 1 },
  divider: { width: 1, height: 20 },
});
