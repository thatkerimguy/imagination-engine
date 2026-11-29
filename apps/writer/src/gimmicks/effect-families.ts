// The 6 author-facing Effect Families of the Cue Picker hub (OVERHAUL-06). Every one of the 14
// engines belongs to exactly one family, so "Browse by effect" never hides a blueprint.
import { ENGINE_IDS, type EngineId } from '@kn/core/gimmicks';
import type { StringKey } from '../i18n/i18n.ts';

export type EffectFamilyId =
  'panels' | 'documents' | 'messages' | 'prose' | 'atmosphere' | 'audio3d';

export type EffectFamilyIcon =
  'layout' | 'file-text' | 'message-square' | 'type' | 'activity' | 'volume-2';

export interface EffectFamilySpec {
  id: EffectFamilyId;
  labelKey: StringKey;
  subtitleKey: StringKey;
  icon: EffectFamilyIcon;
  engines: readonly EngineId[];
}

export const EFFECT_FAMILIES: readonly EffectFamilySpec[] = [
  {
    id: 'panels',
    labelKey: 'catalog.family.panels',
    subtitleKey: 'catalog.family.panelsSub',
    icon: 'layout',
    engines: ['frame-hud'],
  },
  {
    id: 'documents',
    labelKey: 'catalog.family.documents',
    subtitleKey: 'catalog.family.documentsSub',
    icon: 'file-text',
    engines: ['artifact-doc', 'tactile-reveal'],
  },
  {
    id: 'messages',
    labelKey: 'catalog.family.messages',
    subtitleKey: 'catalog.family.messagesSub',
    icon: 'message-square',
    engines: ['chat-thread'],
  },
  {
    id: 'prose',
    labelKey: 'catalog.family.prose',
    subtitleKey: 'catalog.family.proseSub',
    icon: 'type',
    engines: ['text-alchemy', 'kinetic-prose', 'margin-note', 'spatial-layout'],
  },
  {
    id: 'atmosphere',
    labelKey: 'catalog.family.atmosphere',
    subtitleKey: 'catalog.family.atmosphereSub',
    icon: 'activity',
    engines: ['telemetry-meter', 'particle-field', 'screen-fx'],
  },
  {
    id: 'audio3d',
    labelKey: 'catalog.family.audio3d',
    subtitleKey: 'catalog.family.audio3dSub',
    icon: 'volume-2',
    engines: ['audio-bed', 'audio-stinger', 'bespoke-3d'],
  },
];

export const EFFECT_FAMILY_IDS: readonly EffectFamilyId[] = EFFECT_FAMILIES.map((f) => f.id);

export const isEffectFamilyId = (v: unknown): v is EffectFamilyId =>
  typeof v === 'string' && (EFFECT_FAMILY_IDS as readonly string[]).includes(v);

export function familyById(id: EffectFamilyId): EffectFamilySpec {
  return EFFECT_FAMILIES.find((f) => f.id === id) ?? EFFECT_FAMILIES[0]!;
}

const BY_ENGINE: ReadonlyMap<string, EffectFamilyId> = new Map(
  EFFECT_FAMILIES.flatMap((f) => f.engines.map((e) => [e, f.id] as const)),
);

/** Family of an engine id; unknown engines (future packs) fall into Living Prose. */
export const familyOfEngine = (engine: string): EffectFamilyId => BY_ENGINE.get(engine) ?? 'prose';

/** Engines that no family claims (must stay empty; asserted by catalog-nav.test.ts). */
export const unmappedEngines = (): EngineId[] => ENGINE_IDS.filter((e) => !BY_ENGINE.has(e));

/** Blueprint count per family for anything with an `engine` field (zero-filled, hub order). */
export function familyCounts(items: readonly { engine: string }[]): Record<EffectFamilyId, number> {
  const out = Object.fromEntries(EFFECT_FAMILY_IDS.map((id) => [id, 0])) as Record<
    EffectFamilyId,
    number
  >;
  for (const it of items) out[familyOfEngine(it.engine)] += 1;
  return out;
}
