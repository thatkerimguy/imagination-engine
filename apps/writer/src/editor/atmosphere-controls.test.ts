import { describe, expect, it } from 'vitest';
import { atmosphereSummary, patchAtmosphere } from '../gimmicks/atmosphere-presets.ts';

describe('AtmosphereControls helpers', () => {
  it('sets and clears individual atmosphere axes cleanly', () => {
    const a = patchAtmosphere(undefined, 'audioPreset', 'rain-on-tin');
    expect(a).toEqual({ audioPreset: 'rain-on-tin' });
    const b = patchAtmosphere(a, 'particlePreset', 'ember-storm');
    expect(b).toEqual({ audioPreset: 'rain-on-tin', particlePreset: 'ember-storm' });
    const c = patchAtmosphere(b, 'audioPreset', 'none');
    expect(c).toEqual({ particlePreset: 'ember-storm' });
    expect(patchAtmosphere(c, 'particlePreset', 'none')).toBeUndefined();
  });

  it('summarizes active presets and stays empty when off', () => {
    expect(atmosphereSummary(undefined)).toBe('');
    expect(atmosphereSummary({})).toBe('');
    expect(
      atmosphereSummary({ audioPreset: 'rain-on-tin', lightingPreset: 'sepia-memory' }),
    ).toBe('Sound: Rain on Tin · Lighting: Sepia Memory');
  });
});
