// OVERHAUL-07A: Settings "Test vibration". Android drives the vibrator directly (see
// ui/vibration.ts) and the row confirms inline, so a silent phone reads as "muted at OS level"
// (Do Not Disturb, vibration intensity, Battery Saver) rather than "the button is broken".
// OVERHAUL-07B: Android reads the real state from KnVibration (no motor / silent / Do Not
// Disturb) and names the exact reason instead of a generic hint.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { StringKey } from '../i18n/strings-en.ts';
import { readVibrationStatus, triggerTestVibration } from '../ui/haptics.ts';
import { ListRow } from '../ui/Page.tsx';
import { Txt } from '../ui/Txt.tsx';
import { useTheme } from '../ui/theme.tsx';
import { radius, space } from '../ui/tokens.ts';
import {
  TEST_NOTE_MS,
  vibrationHint,
  type VibrationHint,
  type VibrationOutcome,
} from '../ui/vibration.ts';

const HINT_KEY: Record<NonNullable<VibrationHint>, StringKey> = {
  noMotor: 'settings.vibrationNoMotor',
  silent: 'settings.vibrationSilent',
  dnd: 'settings.vibrationDnd',
};

/** Pure: which note follows a test pulse. A known muting reason wins over the generic note. */
export function testNoteKey(result: VibrationOutcome, hint: VibrationHint): StringKey {
  if (result === 'no-vibrator') return HINT_KEY.noMotor;
  if (hint) return HINT_KEY[hint];
  return result === 'vibrated' ? 'settings.testVibrationSent' : 'settings.testVibrationUnsupported';
}

export function TestVibrationRow(): ReactNode {
  const { t } = useI18n();
  const { colors } = useTheme();
  const [noteKey, setNoteKey] = useState<StringKey | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const run = async (): Promise<void> => {
    const [result, status] = await Promise.all([triggerTestVibration(), readVibrationStatus()]);
    const key = testNoteKey(result, vibrationHint(status));
    setNoteKey(key);
    AccessibilityInfo.announceForAccessibility(t(key));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setNoteKey(null), TEST_NOTE_MS);
  };
  return (
    <ListRow
      icon="zap"
      title={t('settings.testVibration')}
      subtitle={t(noteKey ?? 'settings.testVibrationSub')}
      subtitleLines={3}
      trailing={
        <View style={[styles.pill, { borderColor: colors.hairline, backgroundColor: colors.surfaceTint }]}>
          <Txt variant="caption" color="accent">
            {t('settings.testVibration')}
          </Txt>
        </View>
      }
      last
      testID="settings-haptics-test"
      onPress={() => void run()}
    />
  );
}

const styles = StyleSheet.create({
  pill: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: space.sm,
    paddingVertical: 4,
  },
});
