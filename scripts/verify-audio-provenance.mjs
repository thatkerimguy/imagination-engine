// Verifies docs/AUDIO-PROVENANCE.json against every audio file under apps/reader/public/audio/.
// Fails if any bundled audio asset lacks a valid CC0-1.0 non-AI provenance entry or has a bad SHA-256.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const AUDIO_EXT_RE = /\.(ogg|mp3|wav|m4a|flac|aac|opus|webm)$/i;
const ALLOWED_EXT_RE = /\.(ogg|mp3)$/i;
const SHA256_RE = /^[0-9a-f]{64}$/;

function walkFiles(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

function sha256File(filePath) {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex');
}

export function verifyAudioProvenance({
  root = ROOT,
  provenancePath = join(root, 'docs', 'AUDIO-PROVENANCE.json'),
  audioDir = join(root, 'apps', 'reader', 'public', 'audio'),
} = {}) {
  const errors = [];
  if (!existsSync(provenancePath)) {
    return { ok: false, count: 0, errors: [`Missing provenance manifest: ${provenancePath}`] };
  }
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(provenancePath, 'utf8'));
  } catch (err) {
    return { ok: false, count: 0, errors: [`Invalid JSON in AUDIO-PROVENANCE.json: ${err.message}`] };
  }
  if (manifest?.schemaVersion !== 1 || !Array.isArray(manifest.assets)) {
    return {
      ok: false,
      count: 0,
      errors: ['AUDIO-PROVENANCE.json must have schemaVersion: 1 and an assets array'],
    };
  }

  const seenIds = new Set();
  const recordedFiles = new Set();

  for (const [idx, entry] of manifest.assets.entries()) {
    const tag = `assets[${idx}] (${entry?.id ?? 'unknown'})`;
    if (!entry || typeof entry !== 'object') {
      errors.push(`${tag}: entry must be an object`);
      continue;
    }
    if (typeof entry.id !== 'string' || !entry.id.trim()) errors.push(`${tag}: missing id`);
    else if (seenIds.has(entry.id)) errors.push(`${tag}: duplicate id "${entry.id}"`);
    else seenIds.add(entry.id);

    if (entry.license !== 'CC0-1.0') {
      errors.push(`${tag}: license must be "CC0-1.0" (got "${entry.license}")`);
    }
    if (entry.verifiedNonAi !== true) {
      errors.push(`${tag}: verifiedNonAi must be true`);
    }
    if (typeof entry.sourceUrl !== 'string' || !/^https:\/\/\S+/.test(entry.sourceUrl)) {
      errors.push(`${tag}: sourceUrl must be a valid https:// URL`);
    }
    if (typeof entry.author !== 'string' || !entry.author.trim()) {
      errors.push(`${tag}: author must be a non-empty string`);
    }
    if (typeof entry.sha256 !== 'string' || !SHA256_RE.test(entry.sha256)) {
      errors.push(`${tag}: sha256 must be 64 lowercase hex characters`);
    }
    if (typeof entry.file !== 'string' || !entry.file.trim() || entry.file.includes('..')) {
      errors.push(`${tag}: invalid file path "${entry.file}"`);
      continue;
    }
    if (!ALLOWED_EXT_RE.test(entry.file)) {
      errors.push(`${tag}: bundled audio must be .ogg or .mp3 (got "${entry.file}")`);
    }
    const rel = entry.file.replaceAll('\\', '/').replace(/^\.\//, '');
    const abs = resolve(audioDir, rel);
    const audioRoot = resolve(audioDir);
    if (!abs.startsWith(audioRoot)) {
      errors.push(`${tag}: file path escapes audio directory`);
      continue;
    }
    recordedFiles.add(rel);
    if (!existsSync(abs)) {
      errors.push(`${tag}: referenced file does not exist (${rel})`);
      continue;
    }
    if (typeof entry.sha256 === 'string' && SHA256_RE.test(entry.sha256)) {
      const actual = sha256File(abs);
      if (actual !== entry.sha256) {
        errors.push(`${tag}: sha256 mismatch (expected ${entry.sha256}, got ${actual})`);
      }
    }
  }

  for (const abs of walkFiles(audioDir)) {
    if (!AUDIO_EXT_RE.test(abs)) continue;
    const rel = relative(audioDir, abs).replaceAll('\\', '/');
    if (!recordedFiles.has(rel)) {
      errors.push(`Unrecorded audio asset under apps/reader/public/audio/: ${rel}`);
    }
  }

  return { ok: errors.length === 0, count: manifest.assets.length, errors };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const res = verifyAudioProvenance();
  if (!res.ok) {
    for (const e of res.errors) console.error(`❌ [audio-provenance] ${e}`);
    process.exit(1);
  }
  console.log(`✅ Audio provenance verified (${res.count} bundled CC0 asset(s))`);
}
