import { describe, expect, it } from 'vitest';
import { checkReaderAssets } from './reader-assets.mjs';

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
