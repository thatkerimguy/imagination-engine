// Seeds the catalog from the 8 bundled Ed25519-signed genre packs (100 blueprints, OVERHAUL-05).
// Runs once per database and again whenever the bundled pack set (id, version, signature) changes.
// Every pack goes through CatalogRepository.installSignedPack, so a bundle that fails signature or
// blueprint validation writes nothing. Legacy `starter-<genre>` packs from schema v3 seeds are
// removed after the signed packs take over their blueprint ids (other unsigned packs are left alone). A downloaded pack whose version
// is newer than the bundled one is kept. Favorites / Recent live in settings and survive.
import { isSignedPackShape, semverToInt, type SignedGenrePack } from '@kn/core/gimmicks/packs';
import { CatalogRepository } from '../db/catalog-repo.ts';
import type { DatabasePort } from '../db/port.ts';
import { BUNDLED_PACKS } from '../packs/bundled.ts';

/** Bump to force a reseed even when the bundled pack set is unchanged. */
export const SEED_VERSION = 2;
export const SEED_KEY = 'catalog/seed';
/** Last cold-seed duration in ms (Pack Manager footer + handoff metric). */
export const SEED_MS_KEY = 'catalog/seed-ms';

const signed = (raw: readonly unknown[]): SignedGenrePack[] => raw.filter(isSignedPackShape);

export const seedStamp = (packs: readonly unknown[] = BUNDLED_PACKS): string =>
  `${SEED_VERSION}:${signed(packs)
    .map((p) => `${p.packId}@${p.version}#${p.signature.slice(0, 12)}`)
    .join(',')}`;

/** Installs the bundled packs when the stored stamp differs. Returns true when it wrote. */
export async function seedCatalog(
  db: DatabasePort,
  packs: readonly unknown[] = BUNDLED_PACKS,
): Promise<boolean> {
  const stamp = seedStamp(packs);
  // Settings hold JSON values (Document Doctor parses every one), so the stamp is a JSON string.
  if ((await db.getSetting(SEED_KEY)) === JSON.stringify(stamp)) return false;
  const t0 = Date.now();
  const repo = new CatalogRepository(db);
  const installed = new Map((await repo.listInstalledPacks()).map((p) => [p.id, p]));
  for (const raw of packs) {
    const id = isSignedPackShape(raw) ? raw.packId : '';
    const have = installed.get(id);
    const newer =
      have?.source === 'downloaded' &&
      isSignedPackShape(raw) &&
      semverToInt(have.version) > semverToInt(raw.version);
    if (!newer) await repo.installSignedPack(raw, { source: 'bundled' });
  }
  for (const p of await repo.listInstalledPacks()) {
    if (p.source === 'legacy' && p.id.startsWith('starter-')) await db.deleteGimmickPack(p.id);
  }
  await db.setSetting(SEED_KEY, JSON.stringify(stamp));
  const ms = Date.now() - t0;
  await db.setSetting(SEED_MS_KEY, String(ms));
  const valid = signed(packs);
  const total = valid.reduce((n, p) => n + p.blueprints.length, 0);
  // One structured line per install / upgrade: Gate 5 reads Hermes cold-seed latency from logcat.
  console.info(`[Packs] seeded ${valid.length} packs / ${total} blueprints in ${ms}ms`);
  return true;
}

const pending = new WeakMap<DatabasePort, Promise<void>>();

/** Memoised per database, so every screen can await it cheaply. */
export function ensureCatalogSeeded(db: DatabasePort): Promise<void> {
  let p = pending.get(db);
  if (!p) {
    p = seedCatalog(db).then(
      () => undefined,
      (err: unknown) => {
        pending.delete(db);
        throw err;
      },
    );
    pending.set(db, p);
  }
  return p;
}
