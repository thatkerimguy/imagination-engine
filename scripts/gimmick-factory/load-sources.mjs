// Assembles the 8 unsigned pack payloads from taxonomy.json: each pack's starter blueprints
// (re-stamped with the pack genre) + the newly authored `sources/<packId>/index.ts` blueprints.
// Node >= 22.18 strips TypeScript natively, so the TS sources import without a build step.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const FACTORY_DIR = dirname(fileURLToPath(import.meta.url));
export const ROOT = join(FACTORY_DIR, '..', '..');
export const DIST_DIR = join(FACTORY_DIR, 'dist');
export const PACK_VERSION = '2.0.0';

const imp = (rel) => import(pathToFileURL(join(ROOT, rel)).href);
const { STARTER_PATCHES: patches } = await imp('scripts/gimmick-factory/sources/starter-overrides.ts');

export const taxonomy = () => JSON.parse(readFileSync(join(FACTORY_DIR, 'taxonomy.json'), 'utf8'));

/** Applies sources/starter-overrides.ts (sample/default fixes, extra fields) to a starter. */
function patchStarter(b) {
  const o = patches[b.id];
  if (!o) return b;
  return {
    ...b,
    fields: [...b.fields, ...(o.extraFields ?? [])],
    defaultProps: { ...b.defaultProps, ...o.defaultProps },
    sampleProps: { ...b.sampleProps, ...o.sampleProps },
  };
}

/** Starter + grounded preview blueprints by id (from @kn/engines, the 04B source of truth). */
async function starterMap() {
  const m = await imp('packages/engines/src/blueprints/index.ts');
  return new Map([...m.STARTER_BLUEPRINT_LIST, ...m.GROUNDED_3D].map((b) => [b.id, b]));
}

/**
 * Unsigned payload drafts, one per pack, in taxonomy order. A missing source folder yields a
 * pack with starters only (so the critic reports the quota gap instead of crashing).
 */
export async function loadPackDrafts({ only } = {}) {
  const tax = taxonomy();
  const starters = await starterMap();
  const drafts = [];
  for (const p of tax.packs) {
    if (only && !only.includes(p.packId)) continue;
    const errors = [];
    const fromStarters = p.starters.flatMap((id) => {
      const b = starters.get(id);
      if (!b) errors.push(`starter "${id}" not found in @kn/engines/blueprints`);
      return b ? [{ ...patchStarter(b), genre: p.genre }] : [];
    });
    let authored = [];
    try {
      const mod = await imp(`scripts/gimmick-factory/sources/${p.packId}/index.ts`);
      authored = mod.NEW_BLUEPRINTS ?? [];
      if (!Array.isArray(authored)) throw new Error('NEW_BLUEPRINTS is not an array');
    } catch (err) {
      if (err?.code !== 'ERR_MODULE_NOT_FOUND') errors.push(`source load failed: ${err.message}`);
    }
    drafts.push({
      spec: p,
      errors,
      authoredIds: authored.map((b) => b.id),
      payload: {
        packId: p.packId,
        version: PACK_VERSION,
        genre: p.genre,
        title: p.title,
        category: p.category,
        keyId: '',
        publishedAt: '',
        blueprints: [...fromStarters, ...authored],
      },
    });
  }
  return drafts;
}
