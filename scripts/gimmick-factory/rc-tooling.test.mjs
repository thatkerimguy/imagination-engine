// OVERHAUL-06 RC tooling guards: the key ceremony never writes inside the repo, and the R2 plan
// uploads manifest.json last with the right cache headers. No network, no keys written.
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ROOT } from './load-sources.mjs';
import { checkOutPath, isInside } from './provision-prod-key.mjs';
import { MANIFEST_CACHE, PACK_CACHE, uploadPlan } from './upload-r2.mjs';

describe('provision-prod-key path guard', () => {
  it('treats the root and anything beneath it as inside', () => {
    expect(isInside(ROOT, ROOT)).toBe(true);
    expect(isInside(ROOT, join(ROOT, 'a', 'b.knkey'))).toBe(true);
    expect(isInside(ROOT, resolve(ROOT, '..', 'vault', 'k.knkey'))).toBe(false);
  });

  it('refuses a missing path, a path in the repo, and an existing file', () => {
    expect(checkOutPath(undefined, [ROOT])).toMatch(/--out/);
    expect(checkOutPath(join(ROOT, 'scripts', 'k.knkey'), [ROOT])).toMatch(/Refusing to write/);
    expect(checkOutPath(join(ROOT, '..', 'package.json'), [])).toBeNull();
    expect(checkOutPath(join(ROOT, 'package.json'), [])).toMatch(/overwrite/);
  });
});

describe('upload-r2 plan', () => {
  it('lists 8 immutable packs then a short-TTL manifest, with sha256 + sizes', () => {
    const plan = uploadPlan('packs/v2/');
    expect(plan).toHaveLength(9);
    expect(plan.at(-1)).toMatchObject({
      key: 'packs/v2/manifest.json',
      cacheControl: MANIFEST_CACHE,
    });
    for (const p of plan.slice(0, 8)) {
      expect(p.key).toMatch(/^packs\/v2\/pack-[a-z-]+\.knpack\.json$/);
      expect(p.cacheControl).toBe(PACK_CACHE);
      expect(p.sha256).toMatch(/^[0-9a-f]{64}$/);
      expect(p.bytes).toBeGreaterThan(1000);
    }
  });
});
