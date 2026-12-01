// Quiet, dismissible inline banner shown on Library once total manuscript word count exceeds
// 1,000 words and no automatic SAF backup folder is configured.
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import {
  loadBackupSettings,
  saveBackupSettings,
  shouldShowBackupPrompt,
} from '../backup/backup-settings.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { routes } from '../routes.ts';
import { useRepoQuery, useRepository } from '../store/context.tsx';
import { Glyph } from '../ui/Glyph.tsx';
import { IconBtn } from '../ui/IconBtn.tsx';
import { Press } from '../ui/Press.tsx';
import { makeStyles } from '../ui/theme.tsx';
import { radius, space } from '../ui/tokens.ts';
import { Txt } from '../ui/Txt.tsx';

const useStyles = makeStyles((t) => ({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingLeft: space.md,
    paddingRight: space.xs,
    paddingVertical: space.xs,
    borderRadius: radius.md,
    borderWidth: 1,
    backgroundColor: t.colors.surface,
    borderColor: t.colors.hairline,
  },
  body: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.xs,
  },
  text: { flex: 1 },
}));

export function BackupPromptBanner({ totalWords }: { totalWords: number }): ReactNode {
  const s = useStyles();
  const repo = useRepository();
  const { t } = useI18n();
  const [dismissed, setDismissed] = useState(false);
  const { data: settings } = useRepoQuery('backup-prompt', loadBackupSettings);

  if (dismissed || !settings || !shouldShowBackupPrompt(totalWords, settings)) return null;

  const dismiss = (): void => {
    setDismissed(true);
    void saveBackupSettings(repo, { backupPromptDismissedAt: Date.now() }).then(() =>
      repo.notifyChanged(),
    );
  };

  return (
    <View style={s.banner} testID="library-backup-prompt">
      <Press
        onPress={() => router.push(routes.settingsBackup)}
        accessibilityRole="button"
        accessibilityLabel={t('library.backupPrompt')}
        style={s.body}
        testID="library-backup-prompt-action"
      >
        <Glyph name="hard-drive" size={18} color="accent" />
        <Txt variant="meta" style={s.text}>
          {t('library.backupPrompt')}
        </Txt>
        <Glyph name="chevron-right" size={16} color="inkMuted" />
      </Press>
      <IconBtn
        icon="x"
        size={16}
        box={34}
        accessibilityLabel={t('library.backupPromptDismiss')}
        onPress={dismiss}
        testID="library-backup-prompt-dismiss"
      />
    </View>
  );
}
