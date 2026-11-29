// Gimmick cue pill: v2 cues render CuePill; anything else is a tiny read-only legacy card with a
// Delete action (v1 module blocks are no longer editable).
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { CuePill } from '../gimmicks/CuePill.tsx';
import { isV2Cue } from '../gimmicks/cue.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { MIN_TOUCH } from '../ui/a11y.ts';
import { ActionButton } from '../ui/ActionButton.tsx';
import { Txt } from '../ui/Txt.tsx';
import { radius } from '../ui/tokens.ts';
import { useTheme } from '../ui/theme.tsx';
import type { ModuleBlockT } from './block-types.ts';

export function GimmickPill(p: {
  block: ModuleBlockT;
  onOpen(): void;
  onDelete(id: string): void;
}): ReactNode {
  return isV2Cue(p.block.props) ? (
    <CuePill block={p.block} onOpen={p.onOpen} />
  ) : (
    <LegacyPill block={p.block} onDelete={p.onDelete} />
  );
}

function LegacyPill(p: { block: ModuleBlockT; onDelete(id: string): void }): ReactNode {
  const { colors } = useTheme();
  const { t } = useI18n();
  return (
    <View
      style={[styles.strip, { backgroundColor: colors.surface }]}
      testID={`pill-${p.block.id}`}
    >
      <Txt variant="meta" color="inkSecondary" style={styles.text}>
        {t('legacy.cue')}
      </Txt>
      <ActionButton
        label={t('legacy.delete')}
        variant="danger"
        icon="trash-2"
        compact
        onPress={() => p.onDelete(p.block.id)}
        testID={`pill-delete-${p.block.id}`}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: radius.sm,
    minHeight: MIN_TOUCH,
  },
  text: { flex: 1 },
});
