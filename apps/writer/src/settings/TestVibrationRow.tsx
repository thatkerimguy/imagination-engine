// OVERHAUL-07A: Settings "Test vibration". Android drives the vibrator directly (see
// ui/vibration.ts) and the row confirms inline, so a silent phone reads as "muted at OS level"
// (Do Not Disturb, vibration intensity, Battery Saver) rather than "the button is broken".
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { triggerTestVibration } from '../ui/haptics.ts';
import { ListRow } from '../ui/Page.tsx';
import { TEST_NOTE_MS, type VibrationOutcome } from '../ui/vibration.ts';

export function TestVibrationRow(): ReactNode {
  const { t } = useI18n();
  const [outcome, setOutcome] = useState<VibrationOutcome | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const note =
    outcome === 'vibrated'
      ? t('settings.testVibrationSent')
      : outcome === 'unsupported'
        ? t('settings.testVibrationUnsupported')
        : undefined;
  const run = async (): Promise<void> => {
    const result = await triggerTestVibration();
    setOutcome(result);
    AccessibilityInfo.announceForAccessibility(
      t(result === 'vibrated' ? 'settings.testVibrationSent' : 'settings.testVibrationUnsupported'),
    );
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setOutcome(null), TEST_NOTE_MS);
  };
  return (
    <ListRow
      icon="zap"
      title={t('settings.testVibration')}
      subtitle={note}
      subtitleLines={3}
      last
      testID="settings-haptics-test"
      onPress={() => void run()}
    />
  );
}
