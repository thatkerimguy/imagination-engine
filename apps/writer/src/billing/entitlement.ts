// OVERHAUL-08A: pure Studio Unlock entitlement rules (zero react-native imports, Vitest-safe).
// One non-consumable SKU unlocks everything; the free tier keeps a complete, honest writing loop.
import type { ExportFormat } from '../export/book-model.ts';

export const STUDIO_UNLOCK_SKU = 'studio_unlock';
export const FALLBACK_STUDIO_PRICE = '$14.99';

/** Mirrors DNA_CATEGORY_IDS.core in @kn/core/dna. */
export const FREE_DNA_IDS = [
  'editorial-minimal',
  'noir-rain',
  'holographic-system',
  'classified-dossier',
] as const;

/** Mirrors START_HERE_IDS in gimmicks/catalog-nav.ts. */
export const FREE_BLUEPRINT_IDS = [
  'cyberbrain-link',
  'police-dossier',
  'system-notification',
  'dice-throw-3d',
  'wax-seal-letter',
  'editors-footnote',
] as const;

export const FREE_EXPORT_FORMATS: readonly ExportFormat[] = ['txt', 'md', 'knbook'];

const includes = (list: readonly string[], id: string): boolean => list.includes(id);

export function isDnaUnlocked(id: string, unlocked: boolean): boolean {
  return unlocked || includes(FREE_DNA_IDS, id);
}

export function isDnaTuningUnlocked(unlocked: boolean): boolean {
  return unlocked;
}

export function isBlueprintUnlocked(id: string, unlocked: boolean): boolean {
  return unlocked || includes(FREE_BLUEPRINT_IDS, id);
}

export function isExportUnlocked(format: ExportFormat, unlocked: boolean): boolean {
  return unlocked || FREE_EXPORT_FORMATS.includes(format);
}

export function isAtmosphereUnlocked(unlocked: boolean): boolean {
  return unlocked;
}

/** Clearing an existing atmosphere ('none') is always free. */
export function isAtmosphereChangeUnlocked(nextPreset: string, unlocked: boolean): boolean {
  return unlocked || nextPreset === 'none';
}
