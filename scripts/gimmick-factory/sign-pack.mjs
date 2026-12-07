// `pnpm factory:sign` — offline Ed25519 signer. Builds every pack payload from sources, refuses
// to sign anything that fails Gates 1-4, then writes dist/<packId>.knpack.json + dist/manifest.json.
//   KN_PACK_SIGNING_KEY_HEX=<64 hex seed> node sign-pack.mjs --key-id prod-2026-01 (or KN_PACK_KEY_ID)
//   node sign-pack.mjs --dev-key        dev-2026-01 seed from <os tmpdir>/kn-pack-dev-2026-01.key
// The private key is NEVER read from or written into the repository (docs/PACK-SIGNING.md).
// Signing is deterministic: an unchanged payload keeps its publishedAt and signature byte-for-byte.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { quotaIssues, runStaticGates } from './critic-gates.mjs';
import { DIST_DIR, loadPackDrafts, ROOT, taxonomy } from './load-sources.mjs';

const imp = (rel) => import(pathToFileURL(join(ROOT, rel)).href);
const { signPackPayload, publicKeyHex } = await imp('packages/core/src/gimmicks/pack-sign.ts');
const { canonicalJson, DEFAULT_PACK_PUBLIC_KEYS, sha256Hex, verifySignedPack } = await imp(
  'packages/core/src/gimmicks/packs.ts',
);

export const DEV_KEY_ID = 'dev-2026-01';
export const devKeyPath = () => join(tmpdir(), `kn-pack-${DEV_KEY_ID}.key`);

function signingKey(args) {
  if (args.includes('--dev-key')) {
    const path = devKeyPath();
    if (!existsSync(path)) {
      throw new Error(
        `No dev seed at ${path}. Ask the key holder for it, or rotate the dev key (docs/PACK-SIGNING.md).`,
      );
    }
    return { keyId: DEV_KEY_ID, seed: readFileSync(path, 'utf8').trim() };
  }
  const seed = process.env.KN_PACK_SIGNING_KEY_HEX;
  if (!seed) throw new Error('Set KN_PACK_SIGNING_KEY_HEX (or pass --dev-key)');
  const flag = args.indexOf('--key-id');
  const keyId =
    (flag >= 0 ? args[flag + 1] : undefined) ?? process.env.KN_PACK_KEY_ID ?? 'prod-2026-01';
  return { keyId, seed: seed.trim() };
}

const sameContent = (a, b) =>
  canonicalJson({ ...a, publishedAt: '', signature: '' }) ===
  canonicalJson({ ...b, publishedAt: '', signature: '' });

function readOld(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return null;
  }
}

// Catalog order of apps/writer/src/packs/bundled.ts (speculative first, then grounded).
const BUNDLED_ORDER = [
  'pack-litrpg-system',
  'pack-cyber-scifi',
  'pack-fantasy-myth',
  'pack-horror-thriller',
  'pack-mystery-noir',
  'pack-historical-epistolary',
  'pack-literary-academic',
  'pack-romance-cozy',
];
const STAMP_FILE = join(ROOT, 'apps/writer/src/packs/bundled-stamp.ts');
const STAMP_LINE = /(BUNDLED_PACK_STAMP =\r?\n\s*)'[^']*';/;

/** Rewrites the writer's import-light seed stamp (same format as seedStamp in catalog-seed-install.ts). */
function writeStamp(byId) {
  const parts = BUNDLED_ORDER.map((id) => byId.get(id)).filter(Boolean);
  if (parts.length !== BUNDLED_ORDER.length) return; // partial set: leave the stamp alone
  const seedVersion = /SEED_VERSION = (\d+)/.exec(readFileSync(STAMP_FILE, 'utf8'))?.[1];
  const stamp = `${seedVersion}:${parts.map((p) => `${p.packId}@${p.version}#${p.signature.slice(0, 12)}`).join(',')}`;
  const src = readFileSync(STAMP_FILE, 'utf8');
  const next = src.replace(STAMP_LINE, (_m, head) => `${head}'${stamp}';`);
  if (next !== src) writeFileSync(STAMP_FILE, next);
}

export async function signAll(args = []) {
  const signedById = new Map();
  const { keyId, seed } = signingKey(args);
  const ring = DEFAULT_PACK_PUBLIC_KEYS;
  if (ring[keyId] !== publicKeyHex(seed)) {
    throw new Error(`Key ${keyId} does not match the checked-in public key ring (pack-keys.ts)`);
  }
  const tax = taxonomy();
  const drafts = await loadPackDrafts();
  const failures = runStaticGates(drafts, tax);
  const quota = quotaIssues(drafts, tax).errs;
  const loadErrs = drafts.flatMap((d) => d.errors);
  if (failures.length || quota.length || loadErrs.length) {
    throw new Error(
      `Refusing to sign: ${failures.length} gate failures, ${quota.length} quota issues, ${loadErrs.length} load errors (run factory:critic)`,
    );
  }
  mkdirSync(DIST_DIR, { recursive: true });
  const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const entries = [];
  let changed = 0;
  for (const d of drafts) {
    const file = `${d.spec.packId}.knpack.json`;
    const path = join(DIST_DIR, file);
    const old = readOld(path);
    const draft = { ...d.payload, keyId };
    let pack;
    if (old && old.keyId === keyId && sameContent(old, { ...draft, signature: '' })) pack = old;
    else {
      pack = signPackPayload({ ...draft, publishedAt: now }, seed);
      changed++;
    }
    signedById.set(pack.packId, pack);
    const res = verifySignedPack(pack, ring);
    if (!res.ok) throw new Error(`${d.spec.packId} failed self-verification: ${res.detail}`);
    const bytes = `${JSON.stringify(pack)}\n`;
    writeFileSync(path, bytes);
    entries.push({
      packId: pack.packId,
      version: pack.version,
      genre: pack.genre,
      title: pack.title,
      category: pack.category,
      count: pack.blueprints.length,
      bytes: Buffer.byteLength(bytes),
      sha256: sha256Hex(bytes),
      url: `./${file}`,
      keyId,
    });
  }
  const manifestPath = join(DIST_DIR, 'manifest.json');
  const oldManifest = readOld(manifestPath);
  const sameEntries = oldManifest && canonicalJson(oldManifest.packs) === canonicalJson(entries);
  const manifest = {
    formatVersion: 2,
    updatedAt: sameEntries ? oldManifest.updatedAt : now,
    packs: entries,
  };
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  writeStamp(signedById);
  return { changed, entries };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const { changed, entries } = await signAll(process.argv.slice(2));
    for (const e of entries) {
      console.log(
        `✅ ${e.packId.padEnd(28)} ${String(e.count).padStart(3)} bp  ${(e.bytes / 1024).toFixed(1)} KB  ${e.keyId}`,
      );
    }
    console.log(`Signed ${changed} changed pack(s); ${entries.length} in manifest.json`);
  } catch (err) {
    console.error(`❌ ${err.message}`);
    process.exit(1);
  }
}
