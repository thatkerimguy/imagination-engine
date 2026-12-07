// Formatting & Shortcuts: markup reference and shortcuts sheet.
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type TextStyle } from 'react-native';
import { ActionButton } from '../ui/ActionButton.tsx';
import { CardGroup } from '../ui/CardGroup.tsx';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { SectionLabel } from '../ui/Page.tsx';
import { Txt } from '../ui/Txt.tsx';
import { space, withAlpha } from '../ui/tokens.ts';
import { useTheme } from '../ui/theme.tsx';
import { MARKUP_NOTE_KEY, MARKUP_ROWS } from './help-content.ts';

export function FormattingSection(p: { onOpenShortcuts(): void }): ReactNode {
  const { t } = useI18n();
  const { colors } = useTheme();
  const previewStyle = (key: string): TextStyle | undefined => {
    if (key.endsWith('.bold')) return { fontWeight: '700', color: colors.ink };
    if (key.endsWith('.italic')) return { fontStyle: 'italic', color: colors.ink };
    if (key.endsWith('.underline')) return { textDecorationLine: 'underline', color: colors.ink };
    if (key.endsWith('.strike')) return { textDecorationLine: 'line-through', color: colors.ink };
    if (key.endsWith('.highlight'))
      return { backgroundColor: withAlpha(colors.warm, 0.32), color: colors.ink, paddingHorizontal: 4 };
    return undefined;
  };
  return (
    <View style={styles.section}>
      <SectionLabel>{t('help.formatting')}</SectionLabel>
      <CardGroup>
        {MARKUP_ROWS.map((r) => (
          <View key={r.syntax} style={styles.row}>
            <Txt variant="meta" style={styles.code}>
              {r.syntax}
            </Txt>
            <Txt variant="meta" color="inkSecondary" style={previewStyle(r.resultKey)}>
              {t(r.resultKey)}
            </Txt>
          </View>
        ))}
      </CardGroup>
      <Txt variant="meta" color="inkMuted">
        {t(MARKUP_NOTE_KEY)}
      </Txt>
      <View style={styles.actions}>
        <ActionButton
          variant="secondary"
          icon={Platform.OS === 'ios' ? 'command' : 'sliders'}
          label={t('help.body.shortcuts')}
          onPress={p.onOpenShortcuts}
          testID="help-open-shortcuts"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.xs },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  code: { fontFamily: 'monospace' },
  actions: { gap: space.xs },
});
