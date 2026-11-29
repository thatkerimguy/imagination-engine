// `pnpm factory:critic` — runs the 5-Gate Quality Critic over every pack source (or the signed
// dist packs with --signed). Exits non-zero on any failure.
//   node scripts/gimmick-factory/critic.mjs [--static] [--pack <packId>[,<packId>]] [--signed]
//   --static   Gates 1-4 only (no browser; what pack authors run while writing)
//   --signed   also verify every dist/*.knpack.json signature + manifest sha256
import { loadPackDrafts, taxonomy } from './load-sources.mjs';
import { quotaIssues, runStaticGates } from './critic-gates.mjs';

const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const at = args.indexOf('--pack');
const only = at >= 0 ? args[at + 1].split(',') : undefined;

const tax = taxonomy();
const drafts = await loadPackDrafts({ only });
let bad = 0;

for (const d of drafts) {
  for (const e of d.errors) {
    bad++;
    console.error(`❌ ${d.spec.packId}: ${e}`);
  }
}

const failures = runStaticGates(drafts, tax);
for (const f of failures) {
  bad++;
  console.error(`❌ [${f.packId}] ${f.id} (${f.engine})`);
  for (const e of f.errs) console.error(`     ${e}`);
}

const { errs: quota, engineTotals } = quotaIssues(drafts, tax);
const quotaRelevant = only ? quota.filter((q) => !q.startsWith('engine ')) : quota;
for (const q of quotaRelevant) {
  bad++;
  console.error(`❌ quota: ${q}`);
}

const total = drafts.reduce((n, d) => n + d.payload.blueprints.length, 0);
console.log(`Gates 1-4: ${total} blueprints in ${drafts.length} packs, ${failures.length} failing`);
if (!only) console.log(`Engines: ${JSON.stringify(engineTotals)}`);

if (flag('--signed')) {
  const { verifyDist } = await import('./verify-packs.mjs');
  bad += await verifyDist({ only });
}
if (!flag('--static') && bad === 0) {
  const { runSheets } = await import('./critic-sheets.mjs');
  bad += await runSheets({ only });
}

if (bad) {
  console.error(`\n❌ Critic: ${bad} problem(s)`);
  process.exit(1);
}
console.log('✅ Critic: all gates green');
