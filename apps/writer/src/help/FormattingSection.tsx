// Formatting & Shortcuts: markup reference, shortcuts sheet, replay welcome tour.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { ActionButton } from '../ui/ActionButton.tsx';
import { CardGroup } from '../ui/CardGroup.tsx';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { SectionLabel } from '../ui/Page.tsx';
import { Txt } from '../ui/Txt.tsx';
import { space } from '../ui/tokens.ts';
import { MARKUP_NOTE_KEY, MARKUP_ROWS } from './help-content.ts';

export function FormattingSection(p: { onOpenShortcuts(): void; onReplayTour(): void }): ReactNode {
  const { t } = useI18n();
  return (
    <View style={styles.section}>
      <SectionLabel>{t('help.formatting')}</SectionLabel>
      <CardGroup>
        {MARKUP_ROWS.map((r) => (
          <View key={r.syntax} style={styles.row}>
            <Txt variant="meta" style={styles.code}>
              {r.syntax}
            </Txt>
            <Txt variant="meta" color="inkSecondary">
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
          icon="command"
          label={t('help.body.shortcuts')}
          onPress={p.onOpenShortcuts}
          testID="help-open-shortcuts"
        />
        <ActionButton
          variant="secondary"
          icon="refresh-cw"
          label={t('help.body.replayTour')}
          onPress={p.onReplayTour}
          testID="help-replay-tour"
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
