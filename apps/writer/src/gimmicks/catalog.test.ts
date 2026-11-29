import { STARTER_BLUEPRINT_LIST, starterBlueprint } from '@kn/engines/blueprints';
import { describe, expect, it, vi } from 'vitest';
import { CatalogRepository } from '../db/catalog-repo.ts';
import { createMemoryDatabase } from '../db/memory-driver.ts';
import { searchQuery } from './catalog-model.ts';
import { ensureCatalogSeeded, seedCatalog, SEED_KEY } from './catalog-seed.ts';
import { seedStamp } from './catalog-seed-install.ts';
import { buildCueBlock, cueFieldProps, cueSummary, isV2Cue, starterCueBlueprint } from './cue.ts';

describe('catalog seed', () => {
  it('seeds the 100 bundled signed blueprints once, reseeds when the stamp changes', async () => {
    const db = createMemoryDatabase();
    expect(await seedCatalog(db)).toBe(true);
    expect(await seedCatalog(db)).toBe(false);
    const repo = new CatalogRepository(db);
    expect(await repo.search({ limit: 1500 })).toHaveLength(100);
    const first = STARTER_BLUEPRINT_LIST[0]!;
    const hit = await repo.search({ text: first.name.slice(0, 4) });
    expect(hit.some((e) => e.row.id === first.id)).toBe(true);
    await db.setSetting(SEED_KEY, 'stale');
    expect(await seedCatalog(db)).toBe(true);
    expect(await db.getSetting(SEED_KEY)).toBe(JSON.stringify(seedStamp()));
  });

  it('keeps favorites across a reseed', async () => {
    const db = createMemoryDatabase();
    await seedCatalog(db);
    const repo = new CatalogRepository(db);
    const id = STARTER_BLUEPRINT_LIST[0]!.id;
    await repo.toggleFavorite(id);
    await db.setSetting(SEED_KEY, 'stale');
    await seedCatalog(db);
    expect(await repo.favorites()).toEqual([id]);
  });
});

describe('catalog pre-warm (OVERHAUL-06A)', () => {
  it('shares one in-flight seed across concurrent callers and installs each pack once', async () => {
    const db = createMemoryDatabase();
    const spy = vi.spyOn(CatalogRepository.prototype, 'installSignedPack');
    try {
      const a = ensureCatalogSeeded(db);
      const b = ensureCatalogSeeded(db);
      expect(b).toBe(a);
      await Promise.all([a, b, ensureCatalogSeeded(db)]);
      expect(spy).toHaveBeenCalledTimes(8);
      expect(new Set(spy.mock.calls.map(([raw]) => (raw as { packId: string }).packId)).size).toBe(
        8,
      );
      expect(await new CatalogRepository(db).search({ limit: 1500 })).toHaveLength(100);
    } finally {
      spy.mockRestore();
    }
  });
});

describe('catalog model', () => {
  it('builds the search query only for non-blank text', () => {
    expect(searchQuery('  ')).toBeNull();
    expect(searchQuery(' hud ')).toEqual({ limit: 1500, text: 'hud' });
  });
});

describe('cue helpers', () => {
  const bp = STARTER_BLUEPRINT_LIST[0]!;
  it('builds the shared v2 cue block shape', () => {
    const b = buildCueBlock(bp);
    expect(b).toMatchObject({ kind: 'module', moduleId: bp.engine, moduleVersion: bp.version });
    expect(b.props.blueprintId).toBe(bp.id);
    expect(isV2Cue(b.props)).toBe(true);
    expect(isV2Cue({ foo: 1 })).toBe(false);
    expect(cueFieldProps(b.props)).toEqual(bp.defaultProps);
    expect(starterCueBlueprint(b.props)).toBe(starterBlueprint(bp.id));
  });
  it('summarises with defaults, even for broken props', () => {
    expect(cueSummary(bp, buildCueBlock(bp).props).length).toBeGreaterThan(0);
    expect(cueSummary(bp, { blueprintId: bp.id, junk: 1 }).length).toBeGreaterThan(0);
  });
});
