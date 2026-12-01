// Settings peer tab (root pager page 2): large serif display header (matching Library & Notes),
// no back arrow, bottom tab bar stays visible, and four hairline-separated section cards:
// Display · Writing & Haptics · Backups & Data · Diagnostics.
import { router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { ExternalFolderRow } from '../backup/ExternalFolderRow.tsx';
import {
  loadBackupSettings,
  saveBackupSettings,
  type BackupSettings,
} from '../backup/backup-settings.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { LanguageRow } from '../i18n/LanguageRow.tsx';
import { applyCrashReporting } from '../observability/reporter.ts';
import { routes } from '../routes.ts';
import { loadSettings, saveSettings } from '../settings/app-settings.ts';
import { TestVibrationRow } from '../settings/TestVibrationRow.tsx';
import { useRepoQuery, useRepository } from '../store/context.tsx';
import { loadDemoNovel } from '../store/demo.ts';
import { listTrashedItems } from '../store/trash.ts';
import { CardGroup } from '../ui/CardGroup.tsx';
import { useConfirm } from '../ui/ConfirmDialog.tsx';
import { setHapticsEnabled } from '../ui/haptics.ts';
import { ListRow, Page, SectionLabel } from '../ui/Page.tsx';
import { ScreenOptions } from '../ui/ScreenOptions.tsx';
import { useTheme, useWriterPrefs } from '../ui/theme.tsx';
import { Toggle } from '../ui/Toggle.tsx';
import { space } from '../ui/tokens.ts';
import { Txt } from '../ui/Txt.tsx';

export function SettingsView(): ReactNode {
  const repo = useRepository();
  const { t, tn } = useI18n();
  const confirm = useConfirm();
  const theme = useTheme();
  const [prefs, updatePrefs] = useWriterPrefs();
  const [crashOn, setCrashOn] = useState(false);
  const [backupBusy, setBackupBusy] = useState(false);
  const [backup, setBackup] = useState<BackupSettings | null>(null);
  const trashCount = useRepoQuery('trash-count', async (r) => (await listTrashedItems(r)).length);

  useEffect(() => {
    let live = true;
    void Promise.all([loadSettings(repo), loadBackupSettings(repo)]).then(([s, b]) => {
      if (!live) return;
      setCrashOn(s.crashReportingEnabled);
      setBackup(b);
    });
    return () => {
      live = false;
    };
  }, [repo]);

  const toggleHaptics = (on: boolean): void => {
    setHapticsEnabled(on);
    updatePrefs({ hapticsEnabled: on });
  };
  const toggleCrash = (on: boolean): void => {
    setCrashOn(on);
    void saveSettings(repo, { crashReportingEnabled: on }).then(() => applyCrashReporting(on));
  };
  const changeFolder = async (
    patch: Parameters<typeof saveBackupSettings>[1],
  ): Promise<void> => {
    setBackupBusy(true);
    try {
      setBackup(await saveBackupSettings(repo, patch));
      repo.notifyChanged();
    } finally {
      setBackupBusy(false);
    }
  };
  const resetDemo = async (): Promise<void> => {
    const ok = await confirm({
      title: t('settings.resetDemo'),
      message: t('settings.resetDemoMessage'),
      confirmLabel: t('common.reset'),
      destructive: true,
    });
    if (ok) await loadDemoNovel(repo);
  };

  return (
    <View style={{ flex: 1 }}>
      <Page testID="settings-root">
        <ScreenOptions options={{ title: '' }} />
        <Txt variant="display" accessibilityRole="header" style={{ paddingTop: space.xs }}>
          {t('tab.settings')}
        </Txt>

        <SectionLabel>{t('settings.section.display')}</SectionLabel>
        <CardGroup testID="card-appearance">
          <ListRow
            icon="type"
            title={t('settings.appearanceRow')}
            subtitle={t('settings.appearanceSub')}
            detail={theme.label}
            last
            testID="open-appearance"
            onPress={() => router.push(routes.appearance)}
          />
          <LanguageRow bare />
        </CardGroup>

        <SectionLabel>{t('settings.section.writing')}</SectionLabel>
        <CardGroup testID="card-haptics">
          <ListRow
            icon="smartphone"
            title={t('settings.haptics')}
            subtitle={t('settings.hapticsSub')}
            last
            testID="settings-haptics-row"
            trailing={
              <Toggle
                value={prefs.hapticsEnabled}
                onValueChange={toggleHaptics}
                accessibilityLabel={t('settings.haptics')}
                testID="settings-haptics"
              />
            }
          />
          <TestVibrationRow />
        </CardGroup>

        <SectionLabel>{t('settings.section.backups')}</SectionLabel>
        <CardGroup testID="card-data">
          <ExternalFolderRow settings={backup} busy={backupBusy} onChange={changeFolder} />
          <ListRow
            icon="download"
            title={t('settings.backupRow')}
            subtitle={t('settings.backupRowSub')}
            last
            testID="open-backup"
            onPress={() => router.push(routes.settingsBackup)}
          />
          <ListRow
            icon="trash-2"
            title={tn('settings.trashRow', trashCount.data ?? 0)}
            subtitle={t('settings.trashSub')}
            last
            testID="open-trash"
            onPress={() => router.push(routes.trash)}
          />
          <ListRow
            icon="globe"
            title={t('settings.publishingRow')}
            subtitle={t('settings.publishingRowSub')}
            last
            testID="open-publishing"
            onPress={() => router.push(routes.settingsPublishing)}
          />
        </CardGroup>

        <SectionLabel>{t('settings.section.diagnostics')}</SectionLabel>
        <CardGroup testID="card-privacy">
          <ListRow
            icon="activity"
            title={t('settings.doctor')}
            subtitle={t('settings.doctorSub')}
            last
            testID="open-doctor"
            onPress={() => router.push(routes.doctor)}
          />
          <ListRow
            icon="lock"
            title={t('settings.lock')}
            subtitle={t('settings.lockSub')}
            last
            testID="open-lock"
            onPress={() => router.push(routes.lock)}
          />
          <ListRow
            icon="shield"
            title={t('settings.crash')}
            subtitle={t('settings.crashSub')}
            subtitleLines={3}
            last
            testID="settings-crash-row"
            trailing={
              <Toggle
                value={crashOn}
                onValueChange={toggleCrash}
                accessibilityLabel={t('settings.crash')}
                testID="settings-crash-reports"
              />
            }
          />
          <ListRow
            icon="help-circle"
            title={t('settings.helpRow')}
            subtitle={t('settings.helpSub')}
            last
            testID="open-help"
            onPress={() => router.push(routes.help)}
          />
          <ListRow
            icon="rotate-ccw"
            title={t('settings.resetDemo')}
            subtitle={t('settings.resetDemoSub')}
            destructive
            last
            testID="reset-demo"
            onPress={() => void resetDemo()}
          />
        </CardGroup>
      </Page>
    </View>
  );
}
