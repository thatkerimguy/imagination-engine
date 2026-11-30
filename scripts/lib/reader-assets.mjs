// OVERHAUL-07A: the built-in offline reader must ship inside every Android artifact. A release
// without assets/reader/ answers HTTP 404 in Live Preview (the physical-handset regression), so
// verify-android-artifact.mjs fails the run when index.html or every JS chunk is missing/empty.
//   APK: assets/reader/index.html + assets/reader/assets/**.js
//   AAB: base/assets/reader/index.html + base/assets/reader/assets/**.js

import { existsSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

/** Smallest plausible reader index.html (the real one is ~2 KB). */
export const MIN_INDEX_BYTES = 200;

/**
 * @param {{ name: string, size: number }[]} entries zip central-directory entries
 * @param {boolean} isAab
 * @param {string[]} [expectedChunks] every JS chunk under apps/reader/dist/assets/ (relative
 *   names, lazy ones included): each must be in the artifact, or lazy engines 404 at runtime.
 * @returns {{ ok: boolean, prefix: string, indexBytes: number, jsChunks: number, missing: string[], detail: string }}
 */
export function checkReaderAssets(entries, isAab, expectedChunks = []) {
  const prefix = `${isAab ? 'base/' : ''}assets/reader/`;
  const index = entries.find((e) => e.name === `${prefix}index.html`);
  const indexBytes = index ? index.size : 0;
  const jsChunks = entries.filter(
    (e) => e.name.startsWith(`${prefix}assets/`) && e.name.endsWith('.js') && e.size > 0,
  ).length;
  const problems = [];
  if (!index) problems.push(`${prefix}index.html missing`);
  else if (indexBytes < MIN_INDEX_BYTES) problems.push(`${prefix}index.html only ${indexBytes} B`);
  if (jsChunks === 0) problems.push(`no non-empty ${prefix}assets/*.js chunk`);
  const names = new Set(entries.filter((e) => e.size > 0).map((e) => e.name));
  const missing = expectedChunks.filter((c) => !names.has(`${prefix}assets/${c}`));
  if (missing.length)
    problems.push(`${missing.length} reader chunk(s) missing: ${missing.slice(0, 5).join(', ')}`);
  const ok = problems.length === 0;
  const detail = ok
    ? `${prefix}index.html ${indexBytes} B + ${jsChunks} JS chunks`
    : `${problems.join('; ')} (run pnpm build:preview-assets before Gradle)`;
  return { ok, prefix, indexBytes, jsChunks, missing, detail };
}

/**
 * Every .js file under the reader build's assets/ dir, as forward-slash relative names (lazy
 * chunks included). Empty when the reader has not been built, so the check degrades gracefully.
 * @param {string} dir apps/reader/dist/assets
 * @returns {string[]}
 */
export function listDistChunks(dir) {
  if (!existsSync(dir)) return [];
  return (
    readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((d) => d.isFile() && d.name.endsWith('.js'))
      // Mirrors build-preview-assets.mjs SKIP: the standalone sandbox route never ships.
      .filter((d) => !(d.name.startsWith('sandbox-') && (d.parentPath ?? d.path) === dir))
      .map((d) =>
        relative(dir, join(d.parentPath ?? d.path, d.name))
          .split(sep)
          .join('/'),
      )
      .sort()
  );
}
