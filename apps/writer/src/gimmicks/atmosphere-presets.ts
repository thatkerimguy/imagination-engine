// Layer 2 Scene Atmosphere preset options and pure helpers for the Writer (zero engine/RN imports).
import type { AtmosphereMeta } from '@kn/core';

export interface AtmospherePresetOption {
  readonly id: string;
  readonly label: string;
}

export const AUDIO_PRESET_OPTIONS: readonly AtmospherePresetOption[] = [
  { id: 'none', label: 'None' },
  { id: 'rain-on-tin', label: 'Rain on Tin' },
  { id: 'starship-bridge-hum', label: 'Starship Bridge' },
  { id: 'quiet-library-rain', label: 'Library Rain' },
  { id: 'harbor-wind', label: 'Harbor Wind' },
  { id: 'barroom-hum', label: 'Barroom Hum' },
  { id: 'lo-fi-vinyl', label: 'Vinyl Crackle' },
  { id: 'dungeon-seep', label: 'Dungeon Seep' },
];

export const PARTICLE_PRESET_OPTIONS: readonly AtmospherePresetOption[] = [
  { id: 'none', label: 'None' },
  { id: 'ember-storm', label: 'Ember Storm' },
  { id: 'spirit-lantern-motes', label: 'Lantern Motes' },
  { id: 'ash-cinder-drift', label: 'Ash Drift' },
  { id: 'sea-mist-drift', label: 'Sea Mist' },
  { id: 'cherry-blossom-drift', label: 'Blossom Drift' },
  { id: 'sun-dappled-leaves', label: 'Sun Motes' },
];

export const LIGHTING_PRESET_OPTIONS: readonly AtmospherePresetOption[] = [
  { id: 'none', label: 'None' },
  { id: 'crt-scanline', label: 'CRT Scanline' },
  { id: 'frost-creep', label: 'Frost Creep' },
  { id: 'cockpit-red-alert', label: 'Red Alert' },
  { id: 'sepia-memory', label: 'Sepia Memory' },
  { id: 'soft-spotlight', label: 'Soft Spotlight' },
];

const OPTION_MAPS: Readonly<Record<keyof AtmosphereMeta, readonly AtmospherePresetOption[]>> = {
  audioPreset: AUDIO_PRESET_OPTIONS,
  particlePreset: PARTICLE_PRESET_OPTIONS,
  lightingPreset: LIGHTING_PRESET_OPTIONS,
};

const AXIS_LABELS: Readonly<Record<keyof AtmosphereMeta, string>> = {
  audioPreset: 'Sound',
  particlePreset: 'Particles',
  lightingPreset: 'Lighting',
};

export const atmosphereOptionLabel = (
  key: keyof AtmosphereMeta,
  id: string | undefined,
): string => OPTION_MAPS[key].find((o) => o.id === id)?.label ?? 'None';

/** Returns updated AtmosphereMeta (strips 'none' entries; returns undefined when all axes are off). */
export function patchAtmosphere(
  current: AtmosphereMeta | undefined,
  key: keyof AtmosphereMeta,
  presetId: string,
): AtmosphereMeta | undefined {
  const entries = Object.entries(current ?? {}).filter(([k]) => k !== key);
  if (presetId && presetId !== 'none') entries.push([key, presetId]);
  return entries.length > 0 ? (Object.fromEntries(entries) as AtmosphereMeta) : undefined;
}

/** Compact one-line summary of active presets (empty string when all three axes are off). */
export function atmosphereSummary(atmo: AtmosphereMeta | undefined): string {
  if (!atmo) return '';
  const keys: readonly (keyof AtmosphereMeta)[] = ['audioPreset', 'particlePreset', 'lightingPreset'];
  const parts: string[] = [];
  for (const key of keys) {
    const val = atmo[key];
    if (val && val !== 'none') parts.push(`${AXIS_LABELS[key]}: ${atmosphereOptionLabel(key, val)}`);
  }
  return parts.join(' · ');
}
