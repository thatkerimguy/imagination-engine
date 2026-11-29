import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { initialMounted, withMounted } from './pager-mount.ts';

describe('pager mount set', () => {
  it('starts with only the initial tab and adds tabs on first visit', () => {
    const m = initialMounted(0);
    expect([...m]).toEqual([0]);
    expect([...withMounted(m, 1)].sort()).toEqual([0, 1]);
    expect([...withMounted(m, 0, 2)].sort()).toEqual([0, 2]);
  });
  it('returns the same set when nothing new mounts', () => {
    const m = withMounted(initialMounted(1), 0);
    expect(withMounted(m, 0, 1)).toBe(m);
  });
});

describe('boot graph (OVERHAUL-07A)', () => {
  const src = (rel: string): string => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
  const valueImport = /^(?:import|export)\s+(?!type\b)[^;]*?from\s+['"]([^'"]+)['"]/gms;
  const staticValueImports = (text: string): string[] =>
    [...text.matchAll(valueImport)].map((m) => m[1]!);

  it('scanner ignores type imports and dynamic import()', () => {
    const t =
      "import type { A } from 'x/packs';\nimport { b } from 'y/packs';\nawait import('z/packs');";
    expect(staticValueImports(t)).toEqual(['y/packs']);
  });

  it.each([
    'app/_layout.tsx',
    'store/repository.ts',
    'store/blueprint-resolver.ts',
    'gimmicks/catalog-seed.ts',
    'db/catalog-repo.ts',
    'gimmicks/use-catalog.ts',
  ])('%s has no static value import of the signed-pack modules', (file) => {
    const bad = staticValueImports(src(file)).filter(
      (s) => s.includes('@kn/core/gimmicks/packs') || /packs\/bundled(\.ts)?$/.test(s),
    );
    expect(bad).toEqual([]);
  });
});
