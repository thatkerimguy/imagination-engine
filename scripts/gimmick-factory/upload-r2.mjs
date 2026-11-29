// OVERHAUL-06 Cloudflare R2 publisher for the signed pack dist/. DRY RUN BY DEFAULT.
//   node scripts/gimmick-factory/upload-r2.mjs                       plan only (no network)
//   node scripts/gimmick-factory/upload-r2.mjs --apply --bucket kn-packs [--prefix packs/v2/]
//   ... --allow-dev-key      permit uploading packs signed by a dev-* key (staging buckets only)
// Always runs the same verification as `pnpm factory:verify` first and aborts on any signature /
// sha256 / byte-count failure. Packs go up first with immutable caching, manifest.json LAST with a
// 5-minute TTL, so a client can never read a manifest that points at a missing pack.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DIST_DIR } from './load-sources.mjs';
import { verifyDist } from './verify-packs.mjs';

export const PACK_CACHE = 'public, max-age=31536000, immutable';
export const MANIFEST_CACHE = 'public, max-age=300';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
};

/** Upload plan: every pack listed in the manifest, then the manifest itself. */
export function uploadPlan(prefix = '') {
  const manifestBody = readFileSync(join(DIST_DIR, 'manifest.json'), 'utf8');
  const manifest = JSON.parse(manifestBody);
  const item = (file, body, cacheControl) => ({
    file,
    key: `${prefix}${file}`,
    path: join(DIST_DIR, file),
    bytes: Buffer.byteLength(body),
    sha256: createHash('sha256').update(body, 'utf8').digest('hex'),
    cacheControl,
  });
  const packs = manifest.packs.map((e) => {
    const file = e.url.replace(/^\.\//, '');
    return {
      ...item(file, readFileSync(join(DIST_DIR, file), 'utf8'), PACK_CACHE),
      keyId: e.keyId,
    };
  });
  return [...packs, item('manifest.json', manifestBody, MANIFEST_CACHE)];
}

function put(bucket, it) {
  const args = [
    'exec',
    'wrangler',
    'r2',
    'object',
    'put',
    `${bucket}/${it.key}`,
    '--file',
    it.path,
    '--content-type',
    'application/json',
    '--cache-control',
    it.cacheControl,
    '--remote',
  ];
  const r = spawnSync('pnpm', args, { stdio: 'inherit', shell: process.platform === 'win32' });
  if (r.status !== 0) throw new Error(`wrangler put failed for ${it.key} (exit ${r.status})`);
}

async function main() {
  const apply = process.argv.includes('--apply');
  const bucket = arg('--bucket');
  const prefix = arg('--prefix') ?? '';
  if (prefix && !prefix.endsWith('/')) throw new Error('--prefix must end with "/"');
  console.log('🔎 Verifying signed packs (factory:verify)…');
  const bad = await verifyDist();
  if (bad) throw new Error(`${bad} verification failure(s): refusing to upload anything`);
  const plan = uploadPlan(prefix);
  const devSigned = plan.filter((p) => p.keyId?.startsWith('dev-'));
  console.log(`\n${apply ? '🚀 UPLOAD' : '📝 DRY RUN'} → r2://${bucket ?? '<bucket>'}/${prefix}`);
  for (const p of plan) {
    console.log(
      `  ${p.key.padEnd(44)} ${String(p.bytes).padStart(7)} B  sha256 ${p.sha256.slice(0, 16)}…  ${p.cacheControl}${p.keyId ? `  [${p.keyId}]` : ''}`,
    );
  }
  const total = plan.reduce((n, p) => n + p.bytes, 0);
  console.log(`  ${plan.length} objects, ${(total / 1024).toFixed(1)} KB total`);
  if (devSigned.length) {
    console.log(
      `⚠️  ${devSigned.length} pack(s) are signed with a dev key (re-sign with prod-2026-01).`,
    );
  }
  if (!apply) {
    console.log('\nNothing uploaded. Re-run with --apply --bucket <name> to publish.');
    return;
  }
  if (!bucket) throw new Error('--apply needs --bucket <name>');
  if (devSigned.length && !process.argv.includes('--allow-dev-key')) {
    throw new Error('Refusing to publish dev-signed packs (pass --allow-dev-key for staging only)');
  }
  for (const p of plan) put(bucket, p);
  console.log(`✅ Uploaded ${plan.length} objects (manifest last).`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => {
    console.error(`❌ ${e.message}`);
    process.exit(1);
  });
}
