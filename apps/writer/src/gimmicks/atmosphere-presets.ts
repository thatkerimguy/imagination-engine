// Layer 2 Scene Atmosphere preset options for the Writer (pure data, zero engine imports).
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
