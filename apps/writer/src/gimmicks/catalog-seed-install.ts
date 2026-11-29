// Heavy half of the catalog seed: Ed25519 verification (zod + @noble), the repository and the
// bundled pack JSON. Only ever reached through a dynamic import() from catalog-seed.ts, on a stamp
// mismatch (first launch / pack update), so a warm launch never evaluates any of it.
import { isSignedPackShape, semverToInt, type SignedGenrePack } from '@kn/core/gimmicks/packs';
import { CatalogRepository } from '../db/catalog-repo.ts';
import type { DatabasePort } from '../db/port.ts';
import { BUNDLED_PACKS } from '../packs/bundled.ts';
import { SEED_KEY, SEED_MS_KEY, SEED_VERSION } from '../packs/bundled-stamp.ts';

/** Yields one macrotask so a pack's Ed25519 verify + SQLite writes never chain into one long frame. */
export const yieldFrame = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

const signed = (raw: readonly unknown[]): SignedGenrePack[] => raw.filter(isSignedPackShape);

export const seedStamp = (packs: readonly unknown[] = BUNDLED_PACKS): string =>
  `${SEED_VERSION}:${signed(packs)
    .map((p) => `${p.packId}@${p.version}#${p.signature.slice(0, 12)}`)
    .join(',')}`;

/** Installs `packs` (default: the bundled set) when the stored stamp differs. True when it wrote. */
export async function installBundled(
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
    await yieldFrame();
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
