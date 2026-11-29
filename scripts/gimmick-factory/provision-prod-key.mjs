// OVERHAUL-06 offline key ceremony: generates a fresh Ed25519 pack-signing seed for a release key
// (default `prod-2026-01`) and writes it ONLY to a caller-supplied path OUTSIDE this git repository.
// It never prints the private seed. It prints the public key for pack-keys.ts and the exact
// one-line signing command.
//   node scripts/gimmick-factory/provision-prod-key.mjs --out D:\vault\kn-prod-2026-01.knkey
//   node scripts/gimmick-factory/provision-prod-key.mjs --out <path> --key-id prod-2027-01
// Refuses: no --out, a path inside the repo / current directory, or a file that already exists.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import { relative, resolve, isAbsolute } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './load-sources.mjs';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
};

/** True when `child` is `parent` itself or lies anywhere beneath it (case-insensitive on Windows). */
export function isInside(parent, child) {
  const norm = (p) => (process.platform === 'win32' ? resolve(p).toLowerCase() : resolve(p));
  const rel = relative(norm(parent), norm(child));
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}

function gitTop() {
  try {
    return execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
  } catch {
    return null;
  }
}

/** Validates the destination; returns an error message or null. */
export function checkOutPath(out, roots) {
  if (!out) return 'Pass --out <path outside the repository> (e.g. a vault drive).';
  const abs = resolve(out);
  const inside = roots.find((r) => r && isInside(r, abs));
  if (inside) return `Refusing to write a private key inside ${inside}. Choose a path outside it.`;
  if (existsSync(abs)) return `Refusing to overwrite existing file ${abs}.`;
  return null;
}

async function main() {
  const keyId = arg('--key-id') ?? 'prod-2026-01';
  if (!/^[a-z]+-\d{4}-\d{2}$/.test(keyId)) throw new Error(`Bad --key-id ${keyId}`);
  const out = arg('--out');
  const problem = checkOutPath(out, [process.cwd(), ROOT, gitTop()]);
  if (problem) throw new Error(problem);
  const abs = resolve(out);
  const seedHex = randomBytes(32).toString('hex');
  const { publicKeyHex } = await import(
    pathToFileURL(resolve(ROOT, 'packages/core/src/gimmicks/pack-sign.ts')).href
  );
  const pub = publicKeyHex(seedHex);
  writeFileSync(abs, `${seedHex}\n`, { mode: 0o600, flag: 'wx' });
  console.log(`🔐 Wrote the ${keyId} private seed to ${abs} (mode 600). Move it to your vault.`);
  console.log('   The seed was NOT printed. Never copy it into the repository.\n');
  console.log('1) Paste into packages/core/src/gimmicks/pack-keys.ts (DEFAULT_PACK_PUBLIC_KEYS):');
  console.log(`   '${keyId}': '${pub}',\n`);
  console.log('2) Sign the release packs (PowerShell, repo root), then clear the variable:');
  console.log(
    `   $env:KN_PACK_SIGNING_KEY_HEX=(Get-Content '${abs}'); pnpm factory:sign -- --key-id ${keyId}; Remove-Item Env:KN_PACK_SIGNING_KEY_HEX\n`,
  );
  console.log(
    '3) Verify + dry-run the upload: pnpm factory:verify; node scripts/gimmick-factory/upload-r2.mjs',
  );
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => {
    console.error(`❌ ${e.message}`);
    process.exit(1);
  });
}
