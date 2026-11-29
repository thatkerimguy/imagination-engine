// Subtle tactile feedback. Haptics are a nicety: unsupported platforms (web) silently skip.
// The on/off preference lives in WriterPrefs; a module flag keeps the callers synchronous.
import * as Haptics from 'expo-haptics';
import { Platform, Vibration } from 'react-native';
import { runTestVibration, SUCCESS_MS, type VibrationOutcome } from './vibration.ts';
import { loadWriterPrefs } from '../store/writer-prefs.ts';
import type { NovelRepository } from '../store/repository.ts';

let enabled = true;

export function setHapticsEnabled(on: boolean): void {
  enabled = on;
}

/** Load the saved preference into the module flag. Call once at app start. */
export async function syncHapticsPref(repo: NovelRepository): Promise<void> {
  const prefs = await loadWriterPrefs(repo);
  enabled = prefs.hapticsEnabled;
}

export function tapFeedback(): void {
  if (!enabled || Platform.OS === 'web') return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
}

export function toggleFeedback(on: boolean): void {
  if (!enabled || Platform.OS === 'web') return;
  const style = on ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light;
  Haptics.impactAsync(style).catch(() => undefined);
}

/**
 * A single success buzz (e.g. after a publish lands). Android uses the vibrator directly: a
 * performHapticFeedback() success is dropped whenever system Touch feedback is off (OVERHAUL-07A).
 */
export function successFeedback(): void {
  if (!enabled || Platform.OS === 'web') return;
  if (Platform.OS === 'android') {
    Vibration.vibrate(SUCCESS_MS);
    return;
  }
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
}

const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

async function iosTestSequence(): Promise<void> {
  await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  await wait(120);
  await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  await wait(120);
  await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
}

/**
 * The Settings "Test vibration" button: runs regardless of the enabled flag. Android drives
 * VibratorManager via Vibration.vibrate (two pulses); iOS plays the expo-haptics sequence.
 */
export function triggerTestVibration(): Promise<VibrationOutcome> {
  return runTestVibration({
    os: Platform.OS,
    vibrate: (p) => Vibration.vibrate(p),
    hapticSequence: iosTestSequence,
  });
}
