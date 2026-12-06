import { DNA_CATEGORY_IDS } from '@kn/core/dna';
import { describe, expect, it } from 'vitest';
import type { ExportFormat } from '../export/book-model.ts';
import { START_HERE_IDS } from '../gimmicks/catalog-nav.ts';
import {
  FALLBACK_STUDIO_PRICE,
  FREE_BLUEPRINT_IDS,
  FREE_DNA_IDS,
  FREE_EXPORT_FORMATS,
  STUDIO_UNLOCK_SKU,
  isAtmosphereChangeUnlocked,
  isAtmosphereUnlocked,
  isBlueprintUnlocked,
  isDnaTuningUnlocked,
  isDnaUnlocked,
  isExportUnlocked,
} from './entitlement.ts';

const PRO_FORMATS: readonly ExportFormat[] = ['docx', 'epub', 'pdf', 'html', 'royalroad', 'print'];

describe('entitlement constants', () => {
  it('pins the SKU and fallback price', () => {
    expect(STUDIO_UNLOCK_SKU).toBe('studio_unlock');
    expect(FALLBACK_STUDIO_PRICE).toBe('$14.99');
  });
  it('frees exactly the 4 core DNA presets', () => {
    expect(FREE_DNA_IDS).toEqual([
      'editorial-minimal',
      'noir-rain',
      'holographic-system',
      'classified-dossier',
    ]);
    expect([...FREE_DNA_IDS]).toEqual([...DNA_CATEGORY_IDS.core]);
  });
  it('frees exactly the Start Here blueprints', () => {
    expect([...FREE_BLUEPRINT_IDS]).toEqual([...START_HERE_IDS]);
  });
  it('frees txt, md and knbook exports only', () => {
    expect(FREE_EXPORT_FORMATS).toEqual(['txt', 'md', 'knbook']);
  });
});

describe('free tier', () => {
  it('gates DNA presets and tuning', () => {
    for (const id of FREE_DNA_IDS) expect(isDnaUnlocked(id, false)).toBe(true);
    expect(isDnaUnlocked('xianxia-jade', false)).toBe(false);
    expect(isDnaTuningUnlocked(false)).toBe(false);
  });
  it('gates blueprints', () => {
    for (const id of FREE_BLUEPRINT_IDS) expect(isBlueprintUnlocked(id, false)).toBe(true);
    expect(isBlueprintUnlocked('tarot-spread', false)).toBe(false);
  });
  it('keeps knbook/txt/md free and gates Pro exports', () => {
    for (const f of ['knbook', 'txt', 'md'] as const) expect(isExportUnlocked(f, false)).toBe(true);
    for (const f of PRO_FORMATS) expect(isExportUnlocked(f, false)).toBe(false);
  });
  it('gates atmospheres but always allows clearing to none', () => {
    expect(isAtmosphereUnlocked(false)).toBe(false);
    expect(isAtmosphereChangeUnlocked('rain', false)).toBe(false);
    expect(isAtmosphereChangeUnlocked('none', false)).toBe(true);
  });
});

describe('unlocked tier', () => {
  it('opens every gate', () => {
    expect(isDnaUnlocked('xianxia-jade', true)).toBe(true);
    expect(isDnaTuningUnlocked(true)).toBe(true);
    expect(isBlueprintUnlocked('tarot-spread', true)).toBe(true);
    for (const f of PRO_FORMATS) expect(isExportUnlocked(f, true)).toBe(true);
    expect(isAtmosphereUnlocked(true)).toBe(true);
    expect(isAtmosphereChangeUnlocked('rain', true)).toBe(true);
    expect(isAtmosphereChangeUnlocked('none', true)).toBe(true);
  });
});
