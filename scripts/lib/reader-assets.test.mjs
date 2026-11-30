import { describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { checkReaderAssets, listDistChunks } from './reader-assets.mjs';

const apk = [
  { name: 'assets/reader/index.html', size: 2100 },
  { name: 'assets/reader/assets/main-abc.js', size: 30000 },
  { name: 'assets/reader/assets/lazy/dom-x.js', size: 900 },
  { name: 'lib/arm64-v8a/libhermes.so', size: 1 },
];

describe('checkReaderAssets (OVERHAUL-07A)', () => {
  it('passes an APK that ships index.html and JS chunks', () => {
    const r = checkReaderAssets(apk, false);
    expect(r.ok).toBe(true);
    expect(r.jsChunks).toBe(2);
  });

  it('reads the base/ module prefix inside an AAB', () => {
    const aab = apk.map((e) => ({ ...e, name: `base/${e.name}` }));
    expect(checkReaderAssets(aab, true).ok).toBe(true);
    expect(checkReaderAssets(apk, true).ok).toBe(false);
  });

  it('fails the handset-404 artifact with no reader assets at all', () => {
    const r = checkReaderAssets([{ name: 'lib/x86_64/libc++_shared.so', size: 1 }], false);
    expect(r.ok).toBe(false);
    expect(r.detail).toContain('assets/reader/index.html missing');
    expect(r.detail).toContain('no non-empty assets/reader/assets/*.js chunk');
  });

  it('fails a truncated index.html or empty chunks', () => {
    const r = checkReaderAssets(
      [
        { name: 'assets/reader/index.html', size: 12 },
        { name: 'assets/reader/assets/main.js', size: 0 },
      ],
      false,
    );
    expect(r.ok).toBe(false);
    expect(r.detail).toContain('only 12 B');
  });
});

describe('lazy chunk coverage (OVERHAUL-07B)', () => {
  it('fails an artifact missing a lazy bespoke-3d chunk the reader build has', () => {
    const ok = checkReaderAssets(apk, false, ['main-abc.js', 'lazy/dom-x.js']);
    expect(ok.ok).toBe(true);
    const r = checkReaderAssets(apk, false, ['main-abc.js', 'lazy/dom-x.js', 'high-3d.js']);
    expect(r.ok).toBe(false);
    expect(r.missing).toEqual(['high-3d.js']);
    expect(r.detail).toContain('1 reader chunk(s) missing: high-3d.js');
  });

  it('lists every built reader chunk with forward slashes, [] when unbuilt', () => {
    expect(listDistChunks(join(import.meta.dirname, 'no-such-dir'))).toEqual([]);
    const real = listDistChunks(
      join(import.meta.dirname, '..', '..', 'apps', 'reader', 'dist', 'assets'),
    );
    for (const c of real) expect(c).not.toContain(String.fromCharCode(92));
  });
});
