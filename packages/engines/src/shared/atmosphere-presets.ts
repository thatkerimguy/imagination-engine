// Layer 2 Scene Atmosphere preset registry (OVERHAUL-07C-2): 18 curated presets across 3 orthogonal
// axes (7 audio, 6 particles, 5 lighting) plus 'none'. Pure data — zero DOM, WebAudio or 3D deps,
// safe to import from both Reader (lazy) and Writer (SceneBreakEditor).
import type { SceneId } from '../audio-bed/scenes.ts';
import type { Preset as ParticleSimPreset } from '../particle-field/sim.ts';

export type LightingEffect =
  | 'crt-scanlines'
  | 'frost-creep'
  | 'blood-pulse'
  | 'sepia-flash'
  | 'spotlight';

export interface AudioPresetSpec {
  readonly id: AudioPresetId;
  readonly label: string;
  readonly scene: SceneId;
  readonly volume: number;
  readonly fadeSeconds: number;
}

export interface ParticlePresetSpec {
  readonly id: ParticlePresetId;
  readonly label: string;
  readonly preset: ParticleSimPreset;
  readonly density: number;
  readonly wind: number;
  readonly speed: number;
  readonly colorRole: 'primary' | 'secondary' | 'warning' | 'neutral';
}

export interface LightingPresetSpec {
  readonly id: LightingPresetId;
  readonly label: string;
  readonly effect: LightingEffect;
  readonly intensity: number;
}

export const AUDIO_PRESET_IDS = [
  'rain-on-tin',
  'starship-bridge-hum',
  'quiet-library-rain',
  'harbor-wind',
  'barroom-hum',
  'lo-fi-vinyl',
  'dungeon-seep',
] as const;
export type AudioPresetId = (typeof AUDIO_PRESET_IDS)[number];

export const PARTICLE_PRESET_IDS = [
  'ember-storm',
  'spirit-lantern-motes',
  'ash-cinder-drift',
  'sea-mist-drift',
  'cherry-blossom-drift',
  'sun-dappled-leaves',
] as const;
export type ParticlePresetId = (typeof PARTICLE_PRESET_IDS)[number];

export const LIGHTING_PRESET_IDS = [
  'crt-scanline',
  'frost-creep',
  'cockpit-red-alert',
  'sepia-memory',
  'soft-spotlight',
] as const;
export type LightingPresetId = (typeof LIGHTING_PRESET_IDS)[number];

export const AUDIO_PRESETS: readonly AudioPresetSpec[] = [
  { id: 'rain-on-tin', label: 'Rain on Tin', scene: 'rain-tin', volume: 0.5, fadeSeconds: 3.5 },
  {
    id: 'starship-bridge-hum',
    label: 'Starship Bridge',
    scene: 'starship-bridge',
    volume: 0.45,
    fadeSeconds: 4,
  },
  {
    id: 'quiet-library-rain',
    label: 'Library Rain',
    scene: 'library-rain',
    volume: 0.35,
    fadeSeconds: 4,
  },
  { id: 'harbor-wind', label: 'Harbor Wind', scene: 'ocean-surf', volume: 0.45, fadeSeconds: 4 },
  { id: 'barroom-hum', label: 'Barroom Hum', scene: 'barroom-hum', volume: 0.45, fadeSeconds: 3 },
  { id: 'lo-fi-vinyl', label: 'Vinyl Crackle', scene: 'vinyl-crackle', volume: 0.4, fadeSeconds: 3 },
  { id: 'dungeon-seep', label: 'Dungeon Seep', scene: 'dungeon-seep', volume: 0.4, fadeSeconds: 4 },
];

export const PARTICLE_PRESETS: readonly ParticlePresetSpec[] = [
  {
    id: 'ember-storm',
    label: 'Ember Storm',
    preset: 'embers',
    density: 28,
    wind: 0.25,
    speed: 1,
    colorRole: 'warning',
  },
  {
    id: 'spirit-lantern-motes',
    label: 'Lantern Motes',
    preset: 'fireflies',
    density: 22,
    wind: 0.05,
    speed: 0.7,
    colorRole: 'primary',
  },
  {
    id: 'ash-cinder-drift',
    label: 'Ash Drift',
    preset: 'ash',
    density: 24,
    wind: -0.15,
    speed: 0.85,
    colorRole: 'neutral',
  },
  {
    id: 'sea-mist-drift',
    label: 'Sea Mist',
    preset: 'snow',
    density: 20,
    wind: 0.3,
    speed: 0.75,
    colorRole: 'secondary',
  },
  {
    id: 'cherry-blossom-drift',
    label: 'Blossom Drift',
    preset: 'blossoms',
    density: 22,
    wind: 0.25,
    speed: 0.85,
    colorRole: 'secondary',
  },
  {
    id: 'sun-dappled-leaves',
    label: 'Sun Motes',
    preset: 'fireflies',
    density: 18,
    wind: 0.1,
    speed: 0.6,
    colorRole: 'warning',
  },
];

export const LIGHTING_PRESETS: readonly LightingPresetSpec[] = [
  { id: 'crt-scanline', label: 'CRT Scanline', effect: 'crt-scanlines', intensity: 0.28 },
  { id: 'frost-creep', label: 'Frost Creep', effect: 'frost-creep', intensity: 0.32 },
  { id: 'cockpit-red-alert', label: 'Red Alert', effect: 'blood-pulse', intensity: 0.3 },
  { id: 'sepia-memory', label: 'Sepia Memory', effect: 'sepia-flash', intensity: 0.22 },
  { id: 'soft-spotlight', label: 'Soft Spotlight', effect: 'spotlight', intensity: 0.3 },
];

const AUDIO_BY_ID: ReadonlyMap<string, AudioPresetSpec> = new Map(
  AUDIO_PRESETS.map((p) => [p.id, p]),
);
const PARTICLE_BY_ID: ReadonlyMap<string, ParticlePresetSpec> = new Map(
  PARTICLE_PRESETS.map((p) => [p.id, p]),
);
const LIGHTING_BY_ID: ReadonlyMap<string, LightingPresetSpec> = new Map(
  LIGHTING_PRESETS.map((p) => [p.id, p]),
);

export const findAudioPreset = (id?: string): AudioPresetSpec | null =>
  id && id !== 'none' ? (AUDIO_BY_ID.get(id) ?? null) : null;

export const findParticlePreset = (id?: string): ParticlePresetSpec | null =>
  id && id !== 'none' ? (PARTICLE_BY_ID.get(id) ?? null) : null;

export const findLightingPreset = (id?: string): LightingPresetSpec | null =>
  id && id !== 'none' ? (LIGHTING_BY_ID.get(id) ?? null) : null;
