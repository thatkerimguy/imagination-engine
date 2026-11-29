// Static Help & Legal sections: backup/publishing cards, What's New, legal summaries.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { CardGroup } from '../ui/CardGroup.tsx';
import { Glyph } from '../ui/Glyph.tsx';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { SectionLabel } from '../ui/Page.tsx';
import { Txt } from '../ui/Txt.tsx';
import { space } from '../ui/tokens.ts';
import { BACKUP_CARDS, WHATS_NEW_KEYS } from './help-content.ts';

export function BackupSection(): ReactNode {
  const { t } = useI18n();
  return (
    <View style={styles.section}>
      <SectionLabel>{t('help.backup')}</SectionLabel>
      <CardGroup>
        {BACKUP_CARDS.map((c) => (
          <View key={c.titleKey} style={styles.row}>
            <Glyph name={c.icon} size={20} color="accent" />
            <View style={styles.text}>
              <Txt variant="bodyStrong">{t(c.titleKey)}</Txt>
              <Txt variant="meta" color="inkSecondary">
                {t(c.bodyKey)}
              </Txt>
            </View>
          </View>
        ))}
      </CardGroup>
    </View>
  );
}

export function WhatsNewSection(): ReactNode {
  const { t } = useI18n();
  return (
    <View style={styles.section}>
      <SectionLabel>{t('help.whatsNew')}</SectionLabel>
      {WHATS_NEW_KEYS.map((key) => (
        <Txt key={key} variant="meta" color="inkSecondary">
          {`• ${t(key)}`}
        </Txt>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.xs },
  row: { flexDirection: 'row', gap: space.sm, padding: space.md },
  text: { flex: 1, gap: 2 },
});
