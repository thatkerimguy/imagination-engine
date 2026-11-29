// Offline open-source and font notices (short summaries + names / copyright lines).
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { Sheet } from '../ui/Sheet.tsx';
import { Txt } from '../ui/Txt.tsx';
import { space } from '../ui/tokens.ts';
import { LICENSES, MIT_KEY, OFL_KEY } from './help-content.ts';

export function LicensesSheet(p: { visible: boolean; onClose(): void }): ReactNode {
  const { t } = useI18n();
  return (
    <Sheet
      visible={p.visible}
      title={t('help.body.licensesTitle')}
      onClose={p.onClose}
      testID="licenses-sheet"
    >
      <Txt variant="meta" color="inkSecondary">
        {t(OFL_KEY)}
      </Txt>
      <Txt variant="meta" color="inkSecondary">
        {t(MIT_KEY)}
      </Txt>
      <View style={styles.list}>
        {LICENSES.map((l) => (
          <View key={l.name} style={styles.item}>
            <Txt variant="bodyStrong">{l.nameKey ? t(l.nameKey) : l.name}</Txt>
            <Txt
              variant="meta"
              color="inkSecondary"
            >{`${l.license} · ${l.noticeKey ? t(l.noticeKey) : l.notice}`}</Txt>
          </View>
        ))}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.sm },
  item: { gap: 2 },
});
