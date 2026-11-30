// Subtle tactile feedback. Haptics are a nicety: unsupported platforms (web) silently skip.
// The on/off preference lives in WriterPrefs; a module flag keeps the callers synchronous.
import * as Haptics from 'expo-haptics';
import { NativeModules, Platform, Vibration } from 'react-native';
import {
  parseVibrationStatus,
  runTestVibration,
  SUCCESS_MS,
  type VibrationOutcome,
  type VibrationStatus,
} from './vibration.ts';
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

interface KnVibrationNative {
  pulseTest(): Promise<string>;
  getVibrationStatus(): Promise<unknown>;
}

/** OVERHAUL-07B native module (apps/writer/plugins/android-vibration.js); undefined elsewhere. */
const knVibration = (): KnVibrationNative | undefined =>
  Platform.OS === 'android'
    ? (NativeModules.KnVibration as KnVibrationNative | undefined)
    : undefined;

/**
 * The Settings "Test vibration" button: runs regardless of the enabled flag. Android prefers
 * KnVibration.pulseTest() (USAGE_MEDIA waveform), then Vibration.vibrate; iOS plays expo-haptics.
 */
export function triggerTestVibration(): Promise<VibrationOutcome> {
  const native = knVibration();
  return runTestVibration({
    os: Platform.OS,
    vibrate: (p) => Vibration.vibrate(p),
    hapticSequence: iosTestSequence,
    ...(native ? { nativePulse: () => native.pulseTest() } : {}),
  });
}

/** Real hardware / OS state for Settings (Android with the native module only, else null). */
export async function readVibrationStatus(): Promise<VibrationStatus | null> {
  const native = knVibration();
  if (!native) return null;
  return parseVibrationStatus(await native.getVibrationStatus().catch(() => null));
}
