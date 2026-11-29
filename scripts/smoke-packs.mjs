// `node scripts/smoke-packs.mjs` — OVERHAUL-06 remote pack smoke. Runs the end-to-end suite in
// scripts/lib/smoke-packs.test.mjs (local R2 stand-in → fetchManifest → sha256 → Ed25519 →
// cache → SQLite FTS5, plus tampered-pack and unknown-key rejection with 0 rows written).
//   node scripts/smoke-packs.mjs            run the suite, exit 1 on any failure
//   node scripts/smoke-packs.mjs --serve    only serve the local bucket (manual device testing)
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { startPackServer } from './lib/pack-server.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

if (process.argv.includes('--serve')) {
  const portArg = process.argv.indexOf('--port');
  const port = portArg > 0 ? Number(process.argv[portArg + 1]) : 8787;
  const srv = await startPackServer(port);
  console.log(`[smoke-packs] serving signed packs at ${srv.origin}/manifest.json (Ctrl+C to stop)`);
  console.log('  variants: /tampered-sha/ /tampered-sig/ /unknown-key/ manifest.json');
} else {
  const r = spawnSync(
    'pnpm',
    ['exec', 'vitest', 'run', 'scripts/lib/smoke-packs.test.mjs', '--reporter=verbose'],
    { cwd: ROOT, stdio: 'inherit', shell: process.platform === 'win32' },
  );
  console.log(r.status === 0 ? '✅ smoke-packs: PASS' : '❌ smoke-packs: FAIL');
  process.exit(r.status ?? 1);
}
