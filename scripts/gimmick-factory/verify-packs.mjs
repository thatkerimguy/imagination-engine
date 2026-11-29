// `pnpm factory:verify` — verifies every dist/*.knpack.json against the checked-in public key ring
// and the manifest sha256 / byte counts, and flags packs that are stale against their sources.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DIST_DIR, loadPackDrafts, ROOT } from './load-sources.mjs';

const imp = (rel) => import(pathToFileURL(join(ROOT, rel)).href);
const { canonicalJson, sha256Hex, verifySignedPack } = await imp(
  'packages/core/src/gimmicks/packs.ts',
);

export async function verifyDist({ only } = {}) {
  let bad = 0;
  const fail = (m) => (bad++, console.error(`❌ ${m}`));
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(join(DIST_DIR, 'manifest.json'), 'utf8'));
  } catch {
    fail('dist/manifest.json missing (run pnpm factory:sign)');
    return bad;
  }
  const drafts = new Map((await loadPackDrafts({ only })).map((d) => [d.spec.packId, d]));
  for (const e of manifest.packs) {
    if (only && !only.includes(e.packId)) continue;
    const bytes = readFileSync(join(DIST_DIR, e.url.replace(/^\.\//, '')), 'utf8');
    if (sha256Hex(bytes) !== e.sha256) fail(`${e.packId}: sha256 mismatch vs manifest`);
    if (Buffer.byteLength(bytes) !== e.bytes) fail(`${e.packId}: byte count mismatch`);
    const pack = JSON.parse(bytes);
    const res = verifySignedPack(pack);
    if (!res.ok) fail(`${e.packId}: ${res.code} ${res.detail}`);
    const d = drafts.get(e.packId);
    const strip = (p) => canonicalJson({ ...p, keyId: '', publishedAt: '', signature: '' });
    if (d && strip(d.payload) !== strip(pack)) {
      fail(`${e.packId}: signed pack is stale vs sources (run pnpm factory:sign)`);
    }
    if (res.ok)
      console.log(`✅ ${e.packId}: Ed25519 ${e.keyId} verified, sha256 ok, ${e.count} bp`);
  }
  return bad;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const bad = await verifyDist();
  if (bad) process.exit(1);
}
