#!/usr/bin/env node
// Gen 2 Handoff Packet builder (`pnpm handoff:packet`).
// Assembles `handoff-out/` with the latest handoff/checkpoint, `git-delta.txt`,
// compressed `code-signatures.txt`, and `debug-audit/` report + near-square JPGs.
// Strictly excludes private keys, keystores, env files, lockfiles, and build dirs.
import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const OUT = join(ROOT, 'handoff-out');
const HANDOFF_DIR = join(ROOT, 'docs', 'handoffs');
const AUDIT_DIR = join(ROOT, 'debug-audit');

const FORBIDDEN_FILE =
  /(^|[\\/])(\.env(\..+)?|pnpm-lock\.yaml|google-services\.json)$|\.(knkey|key|pem|jks|keystore)$/i;
const SKIP_DIR = /(^|[\\/])(node_modules|dist|dist-web|dist-android|android|\.gradle|debug-audit|handoff-out|qa-shots[^\\/]*)[\\/]/i;
const EXPORT_LINE =
  /^\s*export\s+(?:default\s+)?(?:declare\s+)?(?:async\s+)?(?:interface|type|class|function|const|enum)\b/;

function git(args) {
  try {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }).trimEnd();
  } catch {
    return '';
  }
}

function newestMatch(dir, prefix) {
  if (!existsSync(dir)) return null;
  const files = readdirSync(dir)
    .filter((f) => f.startsWith(prefix) && f.endsWith('.md'))
    .map((f) => ({ path: join(dir, f), mtime: statSync(join(dir, f)).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime);
  return files[0]?.path ?? null;
}

function extractSignatures(files) {
  const blocks = [];
  for (const rel of files) {
    if (!/\.(ts|tsx|mts|mjs)$/.test(rel)) continue;
    if (FORBIDDEN_FILE.test(rel) || SKIP_DIR.test(rel)) continue;
    if (/\.test\.(ts|tsx|mjs)$/.test(rel)) continue;
    const abs = join(ROOT, rel);
    if (!existsSync(abs) || !statSync(abs).isFile()) continue;
    const lines = readFileSync(abs, 'utf8').split(/\r?\n/);
    const sigs = [];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!EXPORT_LINE.test(line)) continue;
      const trimmed = line.trim();
      sigs.push(trimmed.length > 140 ? `${trimmed.slice(0, 137)}...` : trimmed);
    }
    if (sigs.length) blocks.push(`## ${rel}\n${sigs.join('\n')}`);
  }
  return blocks.join('\n\n') || '(no exported signatures changed)';
}

function auditOutputSafety(dir) {
  const walk = (cur) => {
    for (const entry of readdirSync(cur, { withFileTypes: true })) {
      const full = join(cur, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (FORBIDDEN_FILE.test(full)) {
        throw new Error(`Refusing secret/forbidden file in handoff-out: ${relative(ROOT, full)}`);
      }
    }
  };
  walk(dir);
}

function main() {
  const allowStale = process.argv.includes('--allow-stale');
  const headShort = git(['rev-parse', '--short', 'HEAD']);
  const auditReport = join(AUDIT_DIR, 'report.json');
  if (existsSync(auditReport)) {
    let reportCommit = '';
    try {
      const parsed = JSON.parse(readFileSync(auditReport, 'utf8'));
      reportCommit = typeof parsed?.meta?.commit === 'string' ? parsed.meta.commit.trim() : '';
    } catch {
      // Malformed report.json is treated as stale (empty commit).
    }
    if (!reportCommit || (headShort && reportCommit !== headShort)) {
      const msg =
        `Stale visual audit in debug-audit/report.json (meta.commit=${reportCommit || 'missing'} vs HEAD=${headShort || 'unknown'}). ` +
        `Regenerate via \`node scripts/debug-visual-atlas.mjs\` or pass \`--allow-stale\` explicitly.`;
      if (!allowStale) {
        console.error(`❌ Refusing to bundle stale visual packet: ${msg}`);
        process.exit(1);
      }
      console.warn(`⚠ WARNING (--allow-stale): ${msg}`);
    }
  }

  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });

  const latestHandoff = newestMatch(HANDOFF_DIR, 'HANDOFF-');
  const latestCheckpoint = newestMatch(HANDOFF_DIR, 'CHECKPOINT-');
  const copied = [];
  for (const doc of [latestHandoff, latestCheckpoint]) {
    if (!doc) continue;
    copyFileSync(doc, join(OUT, basename(doc)));
    copied.push(basename(doc));
  }

  const base = git(['rev-parse', '--verify', 'main']) ? 'main' : 'HEAD~1';
  const stat = git(['diff', `${base}`, '--stat']);
  const coreDiff = git(['diff', `${base}`, '--', 'packages/core/src']);
  const deltaParts = [
    `# Git Delta vs ${base}`,
    `Branch: ${git(['rev-parse', '--abbrev-ref', 'HEAD'])} @ ${git(['rev-parse', '--short', 'HEAD'])}`,
    '',
    '## Diff Stat',
    stat || '(clean vs base)',
    '',
    '## packages/core/src Schema & Type Diff',
    coreDiff || '(no packages/core/src changes)',
  ];
  writeFileSync(join(OUT, 'git-delta.txt'), `${deltaParts.join('\n')}\n`, 'utf8');

  const changedRaw = git(['diff', '--name-only', base]);
  const changed = [...new Set(changedRaw.split(/\r?\n/).filter(Boolean))].sort();
  const touchedRoots = changed.length ? changed : ['packages/core/src/schema.ts'];
  const signatures = extractSignatures(touchedRoots);
  writeFileSync(
    join(OUT, 'code-signatures.txt'),
    `# Exported Signatures (${touchedRoots.length} touched files)\n\n${signatures}\n`,
    'utf8',
  );

  if (existsSync(auditReport)) {
    copyFileSync(auditReport, join(OUT, 'report.json'));
    copied.push('report.json');
  }
  const canvasDir = join(AUDIT_DIR, 'canvases');
  if (existsSync(canvasDir)) {
    const outCanvases = join(OUT, 'canvases');
    const jpgs = readdirSync(canvasDir).filter((f) => f.toLowerCase().endsWith('.jpg'));
    if (jpgs.length) {
      mkdirSync(outCanvases, { recursive: true });
      for (const f of jpgs) {
        copyFileSync(join(canvasDir, f), join(outCanvases, f));
        copied.push(`canvases/${f}`);
      }
    }
  }

  auditOutputSafety(OUT);
  console.log(`Handoff packet ready in ${relative(ROOT, OUT)}/`);
  console.log(`  Included: ${['git-delta.txt', 'code-signatures.txt', ...copied].join(', ')}`);
}

main();
