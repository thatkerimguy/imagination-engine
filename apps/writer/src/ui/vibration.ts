// OVERHAUL-07A: Android-safe vibration, kept free of react-native imports so it unit-tests in Node.
// On Android 13-15 expo-haptics calls View.performHapticFeedback(), which the OS silently drops
// whenever system "Touch feedback" is off, even though VIBRATE is granted. Vibration.vibrate()
// goes through VibratorManager / VibrationEffect instead, so the Settings test and success cues
// always reach the motor (Do Not Disturb / vibration intensity 0 can still mute it at OS level).

export type VibrationOutcome = 'vibrated' | 'unsupported' | 'no-vibrator';

/** KnVibration.getVibrationStatus() (OVERHAUL-07B native module, Android only). */
export interface VibrationStatus {
  hasVibrator: boolean;
  ringerMode: 'normal' | 'vibrate' | 'silent' | 'unknown';
  hapticEnabled: boolean;
  dnd: boolean;
}

/** Why a pulse may not be felt, in priority order; null when nothing on the phone mutes it. */
export type VibrationHint = 'noMotor' | 'silent' | 'dnd' | null;

export interface VibrationDeps {
  os: string;
  /** react-native Vibration.vibrate: a duration in ms or a [wait, buzz, wait, buzz...] pattern. */
  vibrate(pattern: number | number[]): void;
  /** iOS: the expo-haptics light → medium → success sequence. */
  hapticSequence(): Promise<void>;
  /**
   * Android KnVibration.pulseTest() (VibrationAttributes USAGE_MEDIA, full amplitude). Absent on
   * builds without the native module, where Vibration.vibrate() is the fallback.
   */
  nativePulse?: () => Promise<string>;
}

/** Distinct two-pulse pattern: wait 0, buzz 45 ms, pause 70 ms, buzz 65 ms. */
export const TEST_PATTERN: readonly number[] = [0, 45, 70, 65];
/** A single short success pulse on Android. */
export const SUCCESS_MS = 30;

export async function runTestVibration(deps: VibrationDeps): Promise<VibrationOutcome> {
  if (deps.os === 'web') return 'unsupported';
  try {
    if (deps.os !== 'android') {
      await deps.hapticSequence();
      return 'vibrated';
    }
    if (deps.nativePulse) {
      const r = await deps.nativePulse().catch(() => 'failed');
      if (r === 'vibrated' || r === 'no-vibrator') return r;
    }
    deps.vibrate([...TEST_PATTERN]);
    return 'vibrated';
  } catch {
    return 'unsupported';
  }
}

/** Turns the native status into the one hint Settings shows next to a sent pulse. */
export function vibrationHint(s: VibrationStatus | null): VibrationHint {
  if (!s) return null;
  if (!s.hasVibrator) return 'noMotor';
  if (s.ringerMode === 'silent') return 'silent';
  return s.dnd ? 'dnd' : null;
}

/** Narrows an untrusted native map; null for anything malformed. */
export function parseVibrationStatus(raw: unknown): VibrationStatus | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.hasVibrator !== 'boolean') return null;
  const modes = ['normal', 'vibrate', 'silent'] as const;
  const ringer = modes.find((m) => m === r.ringerMode) ?? 'unknown';
  return {
    hasVibrator: r.hasVibrator,
    ringerMode: ringer,
    hapticEnabled: r.hapticEnabled !== false,
    dnd: r.dnd === true,
  };
}

/** How long the inline "Vibration sent" confirmation stays under the Settings row. */
export const TEST_NOTE_MS = 3500;
