// OVERHAUL-07B: a clean install must paint Library without waiting for the 8-pack catalog seed.
// The demo import resolves its cues against the bundled starters only; packs seed after paint.
import { starterBlueprint } from '@kn/engines/blueprints';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMemoryDatabase } from '../db/memory-driver.ts';
import { cueBlueprintIds } from './blueprint-resolver.ts';
import { demoBundle, seedOnFirstLaunch } from './demo.ts';
import { NovelRepository } from './repository.ts';

const seed = vi.hoisted(() => ({ calls: 0 }));
vi.mock('../gimmicks/catalog-seed.ts', () => ({
  ensureCatalogSeeded: () => {
    seed.calls++;
    return new Promise<void>(() => undefined); // never settles: a wait here would hang the test
  },
}));

afterEach(() => {
  seed.calls = 0;
});

describe('first-launch seeding stays off the Library first-paint path', () => {
  it('every demo cue is a bundled starter', () => {
    const ids = cueBlueprintIds(
      demoBundle().seasons.flatMap((s) => s.chapters.flatMap((c) => c.blocks)),
    );
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) expect(starterBlueprint(id), id).toBeTruthy();
  });

  it('seeds the demo book without touching the pack seed', async () => {
    const repo = new NovelRepository(createMemoryDatabase());
    expect(await seedOnFirstLaunch(repo)).toBe(true);
    expect(await repo.listNovels()).toHaveLength(1);
    expect(seed.calls).toBe(0);
  });

  it('a normal bundle import with pack-only cues still waits for the seed', async () => {
    const repo = new NovelRepository(createMemoryDatabase());
    const bundle = demoBundle();
    const block = bundle.seasons[0]!.chapters[0]!.blocks.find((b) => b.kind === 'module');
    if (!block || block.kind !== 'module') throw new Error('demo has no cue');
    block.props = { ...block.props, blueprintId: 'pack-only-cue' };
    void repo.importBundle(bundle);
    await vi.waitFor(() => expect(seed.calls).toBe(1));
  });
});
