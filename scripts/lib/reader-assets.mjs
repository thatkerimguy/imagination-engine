// OVERHAUL-07A: the built-in offline reader must ship inside every Android artifact. A release
// without assets/reader/ answers HTTP 404 in Live Preview (the physical-handset regression), so
// verify-android-artifact.mjs fails the run when index.html or every JS chunk is missing/empty.
//   APK: assets/reader/index.html + assets/reader/assets/**.js
//   AAB: base/assets/reader/index.html + base/assets/reader/assets/**.js

/** Smallest plausible reader index.html (the real one is ~2 KB). */
export const MIN_INDEX_BYTES = 200;

/**
 * @param {{ name: string, size: number }[]} entries zip central-directory entries
 * @param {boolean} isAab
 * @returns {{ ok: boolean, prefix: string, indexBytes: number, jsChunks: number, detail: string }}
 */
export function checkReaderAssets(entries, isAab) {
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
  const ok = problems.length === 0;
  const detail = ok
    ? `${prefix}index.html ${indexBytes} B + ${jsChunks} JS chunks`
    : `${problems.join('; ')} (run pnpm build:preview-assets before Gradle)`;
  return { ok, prefix, indexBytes, jsChunks, detail };
}
