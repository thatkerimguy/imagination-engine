// Static Help & Legal sections: What's New reference notes (backup actions live in Settings).
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { SectionLabel } from '../ui/Page.tsx';
import { Txt } from '../ui/Txt.tsx';
import { space } from '../ui/tokens.ts';
import { WHATS_NEW_KEYS } from './help-content.ts';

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
});
