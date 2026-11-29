// Seeds the catalog from the 8 bundled Ed25519-signed genre packs (100 blueprints, OVERHAUL-05).
// Runs once per database and again whenever the bundled pack set (id, version, signature) changes.
// OVERHAUL-07A: this file is import-light. The warm-launch fast path only compares the stored stamp
// with the precomputed BUNDLED_PACK_STAMP; the pack JSON, zod/@noble verification and the catalog
// repository live in catalog-seed-install.ts and load via import() on a mismatch only. Favorites /
// Recent live in settings and survive; a downloaded pack newer than the bundled one is kept.
import type { DatabasePort } from '../db/port.ts';
import type { installBundled } from './catalog-seed-install.ts';
import { BUNDLED_PACK_STAMP, SEED_KEY, SEED_MS_KEY, SEED_VERSION } from '../packs/bundled-stamp.ts';

export { SEED_KEY, SEED_MS_KEY, SEED_VERSION };

type Installer = { installBundled: typeof installBundled };
const loadInstaller = (): Promise<Installer> => import('./catalog-seed-install.ts');

/**
 * Installs the bundled packs when the stored stamp differs. Returns true when it wrote.
 * `packs` (tests / custom sets) always takes the full path; the default set uses the stamp.
 */
export async function seedCatalog(
  db: DatabasePort,
  packs?: readonly unknown[],
  load: () => Promise<Installer> = loadInstaller,
): Promise<boolean> {
  const t0 = Date.now();
  // Settings hold JSON values (Document Doctor parses every one), so the stamp is a JSON string.
  if (!packs && (await db.getSetting(SEED_KEY)) === JSON.stringify(BUNDLED_PACK_STAMP)) {
    console.info(`[Boot] seedCheck=${Date.now() - t0}ms hit`);
    return false;
  }
  const wrote = await (await load()).installBundled(db, packs);
  console.info(`[Boot] seedCheck=${Date.now() - t0}ms miss`);
  return wrote;
}

const pending = new WeakMap<DatabasePort, Promise<void>>();

/**
 * One shared promise per database: the post-boot warm-up (_layout), the Cue Picker and the pack
 * manager all await the same seed, so a pack is never verified or installed twice. A failure
 * clears the slot so the next caller retries.
 */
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
