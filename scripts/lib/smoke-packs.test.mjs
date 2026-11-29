// OVERHAUL-06 end-to-end remote pack smoke (also run by `node scripts/smoke-packs.mjs`).
// A real HTTP server on 127.0.0.1 plays the R2 bucket. The Writer's own r2-client code path runs:
// fetchManifest → size cap → sha256 → Ed25519 verify (CatalogRepository.installSignedPack) →
// PackCache write; the installed rows are then mirrored into a REAL SQLite FTS5 index
// (node:sqlite + the production schema/queries) and searched. Hostile variants must write 0 rows.
// The client only accepts https, so a FetchLike adapter maps https://packs.kn.test → the server.
import { DatabaseSync } from 'node:sqlite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CatalogRepository, PackVerificationError } from '../../apps/writer/src/db/catalog-repo.ts';
import { searchCatalogSql } from '../../apps/writer/src/db/catalog-sql.ts';
import { createMemoryDatabase } from '../../apps/writer/src/db/memory-driver.ts';
import { SCHEMA_V2, SCHEMA_V3_CATALOG } from '../../apps/writer/src/db/schema.ts';
import { BLUEPRINTS, PACKS, upsertSql } from '../../apps/writer/src/db/sql-rows.ts';
import {
  fetchManifest,
  installRemotePack,
  PackFetchError,
} from '../../apps/writer/src/packs/r2-client.ts';
import { startPackServer, TARGET_PACK } from './pack-server.mjs';

const HOST = 'https://packs.kn.test';
let srv;
const adapter = (url) => fetch(url.replace(HOST, srv.origin));
const memCache = () => {
  const m = new Map();
  return {
    m,
    write: async (id, json) => void m.set(id, json),
    read: async (id) => m.get(id) ?? null,
    remove: async (id) => void m.delete(id),
  };
};

/** Mirrors the repo's gimmick tables into node:sqlite with the production FTS5 schema. */
async function ftsMirror(db) {
  const t = await db.exportTables();
  const sql = new DatabaseSync(':memory:');
  sql.exec('PRAGMA foreign_keys = ON;');
  sql.exec(SCHEMA_V2);
  sql.exec(SCHEMA_V3_CATALOG);
  const p = sql.prepare(upsertSql(PACKS));
  const b = sql.prepare(upsertSql(BLUEPRINTS));
  for (const r of t.gimmickPacks) p.run(...PACKS.bind(r));
  for (const r of t.gimmickBlueprints) b.run(...BLUEPRINTS.bind(r));
  const port = { getAllAsync: async (q, args) => sql.prepare(q).all(...args) };
  return (q) => searchCatalogSql(port, q);
}

async function attempt(prefix) {
  const db = createMemoryDatabase();
  const repo = new CatalogRepository(db);
  const cache = memCache();
  const url = `${HOST}/${prefix ? `${prefix}/` : ''}manifest.json`;
  const manifest = await fetchManifest(url, adapter);
  const entry = manifest.packs.find((e) => e.packId === TARGET_PACK);
  let error = null;
  try {
    await installRemotePack(repo, cache, url, entry, adapter);
  } catch (e) {
    error = e;
  }
  const rows = (await repo.search({ limit: 1500 })).length;
  return { db, repo, cache, manifest, error, rows };
}

beforeAll(async () => {
  srv = await startPackServer();
});
afterAll(async () => {
  await srv?.close();
});

describe('smoke-packs: local R2 download → verify → cache → FTS5', () => {
  it('fetches the published 8-pack manifest', async () => {
    const m = await fetchManifest(`${HOST}/manifest.json`, adapter);
    expect(m.packs).toHaveLength(8);
    expect(m.packs.reduce((n, e) => n + e.count, 0)).toBe(100);
  });

  it('installs every signed pack, caches it, and FTS5 finds it immediately', async () => {
    const db = createMemoryDatabase();
    const repo = new CatalogRepository(db);
    const cache = memCache();
    const url = `${HOST}/manifest.json`;
    const m = await fetchManifest(url, adapter);
    const t0 = performance.now();
    for (const e of m.packs) {
      const p = await installRemotePack(repo, cache, url, e, adapter);
      expect(p).toMatchObject({ id: e.packId, verified: true, count: e.count });
    }
    const ms = performance.now() - t0;
    expect(cache.m.size).toBe(8);
    expect((await repo.search({ limit: 1500 })).length).toBe(100);
    const fts = await ftsMirror(db);
    const baro = await fts({ text: 'barometer', limit: 10 });
    expect(baro.map((r) => r.title)).toContain('Aneroid Barometer');
    const foia = await fts({ text: 'foia', genre: 'mystery', limit: 10 });
    expect(foia.map((r) => r.id)).toContain('foia-memo');
    console.info(`[smoke-packs] 8 remote packs / 100 blueprints installed in ${ms.toFixed(0)} ms`);
  });

  it('rejects a tampered pack whose bytes no longer match the manifest (SHA-256), 0 rows', async () => {
    const r = await attempt('tampered-sha');
    expect(r.error).toBeInstanceOf(PackFetchError);
    expect(r.error.code).toBe('integrity');
    expect(r.rows).toBe(0);
    expect(r.cache.m.size).toBe(0);
  });

  it('rejects a tampered pack with a matching sha256 as BAD_SIGNATURE, 0 rows', async () => {
    const r = await attempt('tampered-sig');
    expect(r.error).toBeInstanceOf(PackVerificationError);
    expect(r.error.code).toBe('BAD_SIGNATURE');
    expect(r.rows).toBe(0);
    expect(r.cache.m.size).toBe(0);
  });

  it('rejects an unknown keyId as UNKNOWN_KEY, 0 rows', async () => {
    const r = await attempt('unknown-key');
    expect(r.error).toBeInstanceOf(PackVerificationError);
    expect(r.error.code).toBe('UNKNOWN_KEY');
    expect(r.rows).toBe(0);
    expect(r.cache.m.size).toBe(0);
  });

  it('served immutable cache headers for packs and a short TTL for the manifest', async () => {
    const pack = await fetch(`${srv.origin}/${TARGET_PACK}.knpack.json`);
    const man = await fetch(`${srv.origin}/manifest.json`);
    expect(pack.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
    expect(man.headers.get('cache-control')).toBe('public, max-age=300');
  });
});
