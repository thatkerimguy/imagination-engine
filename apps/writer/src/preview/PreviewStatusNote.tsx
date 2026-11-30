// Live Preview status line under the tier bar: connection dot + what is shown. OVERHAUL-07B: no
// self-describing "Live · Built-in offline reader" label; the reader is named only when it is a
// custom (developer) one, since that is the only case worth acting on.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { Txt } from '../ui/Txt.tsx';
import { useTheme } from '../ui/theme.tsx';
import { OsReducedPill } from './OsReducedPill.tsx';

export function PreviewStatusNote(p: {
  status: 'connecting' | 'live' | 'unreachable' | 'rejected';
  offline: boolean;
  fromLiveDraft: boolean;
  reducedMotion: boolean;
}): ReactNode {
  const { colors } = useTheme();
  const { t } = useI18n();
  const what = t(p.fromLiveDraft ? 'preview.draft' : 'preview.saved');
  return (
    <View style={styles.note}>
      <View
        style={[
          styles.dot,
          { backgroundColor: p.status === 'live' ? colors.success : colors.inkMuted },
        ]}
      />
      <Txt variant="caption" color="inkMuted" testID="preview-mode-note">
        {p.status === 'live'
          ? p.offline
            ? what
            : `${what} · ${t('preview.custom')}`
          : t(p.status === 'connecting' ? 'preview.connecting' : 'preview.notConnected')}
      </Txt>
      {p.reducedMotion ? <OsReducedPill /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  note: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
