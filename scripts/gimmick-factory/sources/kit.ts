// Shared builders for Gimmick Factory pack sources (pure data helpers, no runtime code).
// Each pack folder `sources/<packId>/index.ts` exports `NEW_BLUEPRINTS: GimmickBlueprint[]`
// (only the newly authored ones). The factory adds the pack's starters from taxonomy.json and
// stamps `genre` with the pack genre, so sources set `genre` to the pack genre as well.
import type {
  BlueprintExports,
  BlueprintFieldSpec,
  BlueprintVisual,
  GimmickBlueprint,
} from '../../../packages/core/src/gimmicks/types.ts';

export type { BlueprintExports, BlueprintFieldSpec, BlueprintVisual, GimmickBlueprint };

export const opts = (...values: string[]): { value: string; label: string }[] =>
  values.map((value) => ({
    value,
    label: (value[0]!.toUpperCase() + value.slice(1)).replaceAll('-', ' '),
  }));

export const text = (key: string, label: string, optional = false): BlueprintFieldSpec => ({
  key,
  label,
  type: 'text',
  ...(optional ? { optional: true } : {}),
});

export const multi = (key: string, label: string): BlueprintFieldSpec => ({
  key,
  label,
  type: 'multiline',
});

export const list = (
  key: string,
  label: string,
  itemLabel: string,
  maxItems = 12,
): BlueprintFieldSpec => ({ key, label, type: 'list', itemLabel, minItems: 1, maxItems });

export const select = (
  key: string,
  label: string,
  values: string[],
  optional = false,
): BlueprintFieldSpec => ({
  key,
  label,
  type: 'select',
  options: opts(...values),
  ...(optional ? { optional: true } : {}),
});

export const sound: BlueprintFieldSpec = {
  key: 'sound',
  label: 'Play sound',
  type: 'boolean',
  optional: true,
};

export const base = { version: 1, tier: 'free' as const };

/** Visual recipe with calm defaults; override what the design needs. */
export const look = (layout: string, over: Partial<BlueprintVisual> = {}): BlueprintVisual => ({
  layout,
  ornament: 'inherit',
  accentRole: 'primary',
  borderStyle: 'hairline',
  motionPreset: 'fade',
  ...over,
});

/** Optional tactile-reveal seal style (the Reader engine picks the cover art from this). */
export const SEAL_FIELD: BlueprintFieldSpec = {
  key: 'seal',
  label: 'Seal style',
  type: 'select',
  optional: true,
  options: [
    { value: 'wax', label: 'Wax seal' },
    { value: 'manila-string', label: 'Manila string' },
    { value: 'pressed-vellum', label: 'Pressed vellum' },
    { value: 'linen-flap', label: 'Linen flap' },
  ],
};
