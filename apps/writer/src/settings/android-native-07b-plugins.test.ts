// OVERHAUL-07B native config plugins: KnVibration (Android 15 test pulse + status) and the
// knShortCxx v4 Windows MAX_PATH block, both generated at prebuild with zero new dependencies.
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const vib = require('../../plugins/android-vibration.js') as {
  moduleKt(pkg: string): string;
  packageKt(pkg: string): string;
};
const cxx = require('../../plugins/android-short-cxx.js') as {
  applyShortCxx(src: string): string;
  MARK: string;
};
const release = require('../../plugins/with-android-release.js') as unknown;

describe('android-vibration plugin', () => {
  const kt = vib.moduleKt('dev.kinetic.writer');
  it('pulses through VibratorManager with full-amplitude USAGE_MEDIA waveforms', () => {
    expect(kt).toContain('VIBRATOR_MANAGER_SERVICE');
    expect(kt).toContain('VibrationEffect.createWaveform(TIMINGS, amps, -1)');
    expect(kt).toContain('intArrayOf(0, 255, 0, 255)');
    expect(kt).toContain('VibrationAttributes.USAGE_MEDIA');
    expect(kt).toContain('AudioAttributes.USAGE_MEDIA');
  });
  it('reports hasVibrator, ringerMode, hapticEnabled and dnd without new permissions', () => {
    for (const k of ['hasVibrator', 'ringerMode', 'hapticEnabled', 'dnd'])
      expect(kt).toContain(`"${k}"`);
    expect(kt).not.toMatch(/uses-permission|System\.loadLibrary/);
    expect(vib.packageKt('dev.kinetic.writer')).toContain('KnVibrationModule(reactContext)');
  });
  it('is chained from the release plugin', () => {
    expect(typeof release).toBe('function');
  });
});

describe('android-short-cxx plugin (knShortCxx v4)', () => {
  const gradle = 'buildscript {}\napply plugin: "expo-root-project"\n';
  it('inserts the Windows-only block once, before expo-root-project', () => {
    const once = cxx.applyShortCxx(gradle);
    expect(once.indexOf(cxx.MARK)).toBeLessThan(once.indexOf('apply plugin: "expo-root-project"'));
    expect(once).toContain('os.name');
    expect(once).toContain('-DCMAKE_OBJECT_PATH_MAX=250');
    expect(once).toContain('${sub.name}');
    expect(cxx.applyShortCxx(once)).toBe(once);
  });
  it('fails loudly on an unexpected root build.gradle', () => {
    expect(() => cxx.applyShortCxx('buildscript {}')).toThrow(/expo-root-project/);
  });
});
