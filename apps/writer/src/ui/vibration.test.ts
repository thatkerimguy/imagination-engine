import { describe, expect, it, vi } from 'vitest';
import { runTestVibration, TEST_PATTERN, type VibrationDeps } from './vibration.ts';

const deps = (os: string) => {
  const vibrate = vi.fn<(pattern: number | number[]) => void>();
  const hapticSequence = vi.fn<() => Promise<void>>(() => Promise.resolve());
  return { os, vibrate, hapticSequence } satisfies VibrationDeps;
};

describe('runTestVibration (OVERHAUL-07A)', () => {
  it('Android bypasses performHapticFeedback and drives the vibrator with the two-pulse pattern', async () => {
    const d = deps('android');
    expect(await runTestVibration(d)).toBe('vibrated');
    expect(d.vibrate).toHaveBeenCalledWith([0, 45, 70, 65]);
    expect(d.hapticSequence).not.toHaveBeenCalled();
    expect(TEST_PATTERN).toEqual([0, 45, 70, 65]);
  });

  it('iOS keeps the expo-haptics sequence', async () => {
    const d = deps('ios');
    expect(await runTestVibration(d)).toBe('vibrated');
    expect(d.hapticSequence).toHaveBeenCalledOnce();
    expect(d.vibrate).not.toHaveBeenCalled();
  });

  it('web reports unsupported and touches nothing', async () => {
    const d = deps('web');
    expect(await runTestVibration(d)).toBe('unsupported');
    expect(d.vibrate).not.toHaveBeenCalled();
    expect(d.hapticSequence).not.toHaveBeenCalled();
  });

  it('a throwing native call is reported as unsupported, never a crash', async () => {
    const d = deps('android');
    d.vibrate.mockImplementation(() => {
      throw new Error('no vibrator');
    });
    expect(await runTestVibration(d)).toBe('unsupported');
  });
});
