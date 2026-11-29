// OVERHAUL-07A: Android-safe vibration, kept free of react-native imports so it unit-tests in Node.
// On Android 13-15 expo-haptics calls View.performHapticFeedback(), which the OS silently drops
// whenever system "Touch feedback" is off, even though VIBRATE is granted. Vibration.vibrate()
// goes through VibratorManager / VibrationEffect instead, so the Settings test and success cues
// always reach the motor (Do Not Disturb / vibration intensity 0 can still mute it at OS level).

export type VibrationOutcome = 'vibrated' | 'unsupported';

export interface VibrationDeps {
  os: string;
  /** react-native Vibration.vibrate: a duration in ms or a [wait, buzz, wait, buzz...] pattern. */
  vibrate(pattern: number | number[]): void;
  /** iOS: the expo-haptics light → medium → success sequence. */
  hapticSequence(): Promise<void>;
}

/** Distinct two-pulse pattern: wait 0, buzz 45 ms, pause 70 ms, buzz 65 ms. */
export const TEST_PATTERN: readonly number[] = [0, 45, 70, 65];
/** A single short success pulse on Android. */
export const SUCCESS_MS = 30;

export async function runTestVibration(deps: VibrationDeps): Promise<VibrationOutcome> {
  if (deps.os === 'web') return 'unsupported';
  try {
    if (deps.os === 'android') deps.vibrate([...TEST_PATTERN]);
    else await deps.hapticSequence();
    return 'vibrated';
  } catch {
    return 'unsupported';
  }
}

/** How long the inline "Vibration sent" confirmation stays under the Settings row. */
export const TEST_NOTE_MS = 3500;
