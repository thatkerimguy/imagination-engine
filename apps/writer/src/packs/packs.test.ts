// OVERHAUL-05 Pack Manager: signed install (zero writes on failure), key rotation, XSS, the
// bundled 100-blueprint seed, and the optional R2 downloader. Keys are ephemeral per run.
import { randomSecretKeyHex, publicKeyHex, signPackPayload } from '@kn/core/gimmicks/pack-sign';
import { sha256Hex, type GenrePackPayload, type SignedGenrePack } from '@kn/core/gimmicks/packs';
import { STARTER_BLUEPRINT_LIST } from '@kn/engines/blueprints';
import { describe, expect, it, vi } from 'vitest';
import { CatalogRepository, PackVerificationError } from '../db/catalog-repo.ts';
import { createMemoryDatabase } from '../db/memory-driver.ts';
import { seedCatalog, SEED_KEY } from '../gimmicks/catalog-seed.ts';
import { seedStamp } from '../gimmicks/catalog-seed-install.ts';
import { BUNDLED_PACKS } from './bundled.ts';
import { BUNDLED_PACK_STAMP } from './bundled-stamp.ts';
import { fetchManifest, installRemotePack, PackFetchError, type FetchLike } from './r2-client.ts';

const seed = randomSecretKeyHex();
const ring = { 'test-01': publicKeyHex(seed) };
const bundled = BUNDLED_PACKS as SignedGenrePack[];
const base = bundled[6]!; // pack-literary-academic

const payload = (over: Partial<GenrePackPayload> = {}): GenrePackPayload => ({
  packId: 'pack-remote-test',
  version: '1.0.0',
  genre: base.genre,
  title: 'Remote Test',
  category: 'grounded',
  keyId: 'test-01',
  publishedAt: '2026-11-29T00:00:00Z',
  blueprints: base.blueprints.slice(0, 2).map((b) => ({ ...b, id: `remote-${b.id}` })),
  ...over,
});
const count = async (db: ReturnType<typeof createMemoryDatabase>): Promise<number> =>
  (await new CatalogRepository(db).search({ limit: 1500 })).length;

describe('CatalogRepository.installSignedPack', () => {
  it('installs a valid signed pack and lists it as verified', async () => {
    const db = createMemoryDatabase();
    const repo = new CatalogRepository(db);
    const p = await repo.installSignedPack(signPackPayload(payload(), seed), { keyRing: ring });
    expect(p).toMatchObject({ id: 'pack-remote-test', verified: true, count: 2, version: '1.0.0' });
    expect(await count(db)).toBe(2);
    expect((await repo.listInstalledPacks())[0]?.source).toBe('bundled');
  });

  it('writes 0 rows for a 1-byte tampered name, an unknown key or a signed <script>', async () => {
    const db = createMemoryDatabase();
    const repo = new CatalogRepository(db);
    const good = signPackPayload(payload(), seed);
    const tampered = structuredClone(good);
    tampered.blueprints[0]!.name = `${tampered.blueprints[0]!.name.slice(0, -1)}X`;
    const evilBp = { ...good.blueprints[0]!, tagline: 'Hi <script>alert(1)</script>' };
    const evil = signPackPayload(payload({ blueprints: [evilBp] }), seed);
    const cases: [unknown, string][] = [
      [tampered, 'BAD_SIGNATURE'],
      [signPackPayload(payload({ keyId: 'nobody' }), seed), 'UNKNOWN_KEY'],
      [evil, 'INVALID_BLUEPRINT'],
    ];
    for (const [raw, code] of cases) {
      const err = await repo.installSignedPack(raw, { keyRing: ring }).catch((e: unknown) => e);
      expect(err).toBeInstanceOf(PackVerificationError);
      expect((err as PackVerificationError).code).toBe(code);
    }
    expect(await count(db)).toBe(0);
    expect(await repo.listInstalledPacks()).toEqual([]);
  });

  it('verifies packs signed by the old and the new key during rotation', async () => {
    const next = randomSecretKeyHex();
    const rotated = { ...ring, 'test-02': publicKeyHex(next) };
    const repo = new CatalogRepository(createMemoryDatabase());
    await repo.installSignedPack(signPackPayload(payload(), seed), { keyRing: rotated });
    const b = payload({ packId: 'pack-b', keyId: 'test-02' });
    await repo.installSignedPack(signPackPayload(b, next), { keyRing: rotated });
    expect((await repo.listInstalledPacks()).map((p) => p.id)).toEqual([
      'pack-b',
      'pack-remote-test',
    ]);
  });

  it('protects bundled packs from removal unless forced', async () => {
    const db = createMemoryDatabase();
    const repo = new CatalogRepository(db);
    await repo.installSignedPack(signPackPayload(payload(), seed), { keyRing: ring });
    await expect(repo.removePack('pack-remote-test')).rejects.toThrow(/built-in/);
    expect(await repo.removePack('pack-remote-test', { force: true })).toBe(true);
    expect(await count(db)).toBe(0);
  });
});

describe('bundled seed stamp (OVERHAUL-07A)', () => {
  it('BUNDLED_PACK_STAMP never drifts from the bundled packs', () => {
    expect(BUNDLED_PACK_STAMP).toBe(seedStamp(BUNDLED_PACKS));
  });

  it('warm launch skips the installer; a stale stamp loads it and reseeds', async () => {
    const db = createMemoryDatabase();
    await seedCatalog(db);
    const load = vi.fn(async () => await import('../gimmicks/catalog-seed-install.ts'));
    expect(await seedCatalog(db, undefined, load)).toBe(false);
    expect(load).not.toHaveBeenCalled();
    await db.setSetting(SEED_KEY, JSON.stringify('1:old'));
    expect(await seedCatalog(db, undefined, load)).toBe(true);
    expect(load).toHaveBeenCalledTimes(1);
    expect(await db.getSetting(SEED_KEY)).toBe(JSON.stringify(BUNDLED_PACK_STAMP));
  });
});

describe('bundled signed seed', () => {
  it('verifies and installs 8 packs / 100 blueprints, idempotently', async () => {
    const db = createMemoryDatabase();
    expect(await seedCatalog(db)).toBe(true);
    expect(await seedCatalog(db)).toBe(false);
    const repo = new CatalogRepository(db);
    const packs = await repo.listInstalledPacks();
    expect(packs).toHaveLength(8);
    expect(packs.every((p) => p.verified && p.keyId === 'dev-2026-01')).toBe(true);
    expect(await count(db)).toBe(100);
    expect((await repo.genreCounts()).length).toBe(8);
  });

  it('replaces legacy starter packs and keeps favorites', async () => {
    const db = createMemoryDatabase();
    const repo = new CatalogRepository(db);
    await repo.install([
      {
        id: 'starter-noir',
        genre: 'noir',
        title: 'noir',
        version: 1,
        blueprints: STARTER_BLUEPRINT_LIST,
      },
    ]);
    await repo.toggleFavorite('police-dossier');
    await db.setSetting(SEED_KEY, '1:28');
    await seedCatalog(db);
    const ids = (await repo.listInstalledPacks()).map((p) => p.id);
    expect(ids).not.toContain('starter-noir');
    expect((await repo.get('police-dossier'))?.genre).toBe('mystery');
    expect(await repo.favorites()).toEqual(['police-dossier']);
  });

  it('answers live FTS queries over the 100 blueprints fast', async () => {
    const db = createMemoryDatabase();
    await seedCatalog(db);
    const repo = new CatalogRepository(db);
    await repo.search({ text: 'warmup' });
    const t0 = performance.now();
    const hits = await repo.search({ text: 'barometer' });
    const foia = await repo.search({ text: 'foia' });
    const ms = performance.now() - t0;
    expect(hits.some((h) => h.row.id === 'aneroid-barometer')).toBe(true);
    expect(foia.some((h) => h.row.id === 'foia-memo')).toBe(true);
    expect(ms).toBeLessThan(10);
  });
});

describe('R2 pack client', () => {
  const MANIFEST = 'https://packs.example.test/v2/manifest.json';
  const body = `${JSON.stringify(signPackPayload(payload(), seed))}\n`;
  const entry = {
    packId: 'pack-remote-test',
    version: '1.0.0',
    genre: base.genre,
    title: 'Remote Test',
    category: 'grounded' as const,
    count: 2,
    bytes: body.length,
    sha256: sha256Hex(body),
    url: './pack-remote-test.knpack.json',
    keyId: 'test-01',
  };
  const serve =
    (files: Record<string, string>): FetchLike =>
    async (url) => ({
      ok: url in files,
      status: url in files ? 200 : 404,
      headers: { get: () => null },
      text: async () => files[url] ?? '',
    });
  const memCache = () => {
    const m = new Map<string, string>();
    return {
      m,
      cache: {
        write: async (k: string, v: string) => void m.set(k, v),
        read: async (k: string) => m.get(k) ?? null,
        remove: async (k: string) => void m.delete(k),
      },
    };
  };

  it('downloads, checks sha256 + signature, installs and only then caches', async () => {
    const files = {
      [MANIFEST]: JSON.stringify({ formatVersion: 2, updatedAt: 'x', packs: [entry] }),
      'https://packs.example.test/v2/pack-remote-test.knpack.json': body,
    };
    const manifest = await fetchManifest(MANIFEST, serve(files));
    const db = createMemoryDatabase();
    const { m, cache } = memCache();
    const repo = new CatalogRepository(db);
    await installRemotePack(repo, cache, MANIFEST, manifest.packs[0]!, serve(files), ring);
    expect(m.has('pack-remote-test')).toBe(true);
    expect((await repo.listInstalledPacks())[0]?.source).toBe('downloaded');
  });

  it('rejects http, oversize, checksum and signature failures with 0 writes', async () => {
    await expect(fetchManifest('http://packs.example.test/m.json', serve({}))).rejects.toThrow(
      PackFetchError,
    );
    const big = serve({ [MANIFEST]: 'x'.repeat(300 * 1024) });
    await expect(fetchManifest(MANIFEST, big)).rejects.toMatchObject({ code: 'size' });
    const db = createMemoryDatabase();
    const { m, cache } = memCache();
    const repo = new CatalogRepository(db);
    const url = 'https://packs.example.test/v2/pack-remote-test.knpack.json';
    const bad = serve({ [url]: body.replace('Remote Test', 'Remote Tesu') });
    await expect(installRemotePack(repo, cache, MANIFEST, entry, bad, ring)).rejects.toMatchObject({
      code: 'integrity',
    });
    const forged = body.replace('Remote Test', 'Remote Tesu');
    const forgedEntry = { ...entry, sha256: sha256Hex(forged) };
    await expect(
      installRemotePack(repo, cache, MANIFEST, forgedEntry, serve({ [url]: forged }), ring),
    ).rejects.toBeInstanceOf(PackVerificationError);
    await expect(
      installRemotePack(
        repo,
        cache,
        MANIFEST,
        { ...entry, url: 'http://evil.test/p.json' },
        bad,
        ring,
      ),
    ).rejects.toMatchObject({ code: 'https' });
    expect(m.size).toBe(0);
    expect(await count(db)).toBe(0);
  });
});
