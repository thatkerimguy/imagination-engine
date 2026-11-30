import { describe, expect, it, vi } from 'vitest';
import {
  parseVibrationStatus,
  runTestVibration,
  TEST_PATTERN,
  vibrationHint,
  type VibrationDeps,
} from './vibration.ts';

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

describe('KnVibration native module path (OVERHAUL-07B)', () => {
  it('Android prefers the native USAGE_MEDIA pulse and skips Vibration.vibrate', async () => {
    const d = { ...deps('android'), nativePulse: vi.fn(() => Promise.resolve('vibrated')) };
    expect(await runTestVibration(d)).toBe('vibrated');
    expect(d.nativePulse).toHaveBeenCalledOnce();
    expect(d.vibrate).not.toHaveBeenCalled();
  });

  it('reports a phone with no motor instead of claiming a pulse was sent', async () => {
    const d = { ...deps('android'), nativePulse: () => Promise.resolve('no-vibrator') };
    expect(await runTestVibration(d)).toBe('no-vibrator');
    expect(d.vibrate).not.toHaveBeenCalled();
  });

  it('falls back to Vibration.vibrate when the native call fails', async () => {
    const d = { ...deps('android'), nativePulse: () => Promise.reject(new Error('x')) };
    expect(await runTestVibration(d)).toBe('vibrated');
    expect(d.vibrate).toHaveBeenCalledWith([...TEST_PATTERN]);
  });

  it('parses status defensively and picks one hint in priority order', () => {
    expect(parseVibrationStatus(null)).toBeNull();
    expect(parseVibrationStatus({ ringerMode: 'silent' })).toBeNull();
    const s = parseVibrationStatus({
      hasVibrator: true,
      ringerMode: 'odd',
      hapticEnabled: false,
      dnd: 1,
    });
    expect(s).toEqual({
      hasVibrator: true,
      ringerMode: 'unknown',
      hapticEnabled: false,
      dnd: false,
    });
    const base = {
      hasVibrator: true,
      ringerMode: 'normal',
      hapticEnabled: true,
      dnd: false,
    } as const;
    expect(vibrationHint(base)).toBeNull();
    expect(vibrationHint({ ...base, dnd: true })).toBe('dnd');
    expect(vibrationHint({ ...base, ringerMode: 'silent', dnd: true })).toBe('silent');
    expect(vibrationHint({ ...base, hasVibrator: false, ringerMode: 'silent' })).toBe('noMotor');
    expect(vibrationHint(null)).toBeNull();
  });
});
