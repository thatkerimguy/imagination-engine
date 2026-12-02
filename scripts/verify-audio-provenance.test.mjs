import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { verifyAudioProvenance } from './verify-audio-provenance.mjs';

const temps = [];
const makeTemp = () => {
  const dir = mkdtempSync(join(tmpdir(), 'kn-audio-prov-'));
  temps.push(dir);
  return dir;
};

afterEach(() => {
  while (temps.length) rmSync(temps.pop(), { recursive: true, force: true });
});

describe('verifyAudioProvenance', () => {
  it('passes on the checked-in repository manifest', () => {
    expect(verifyAudioProvenance().ok).toBe(true);
  });

  it('passes when bundled CC0 audio matches SHA-256 and fails on unrecorded or mismatched files', () => {
    const root = makeTemp();
    const audioDir = join(root, 'apps', 'reader', 'public', 'audio');
    mkdirSync(audioDir, { recursive: true });
    const bytes = Buffer.from('OggS-test-cc0-recording');
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    writeFileSync(join(audioDir, 'rain-on-tin.ogg'), bytes);

    const provPath = join(root, 'AUDIO-PROVENANCE.json');
    const valid = {
      schemaVersion: 1,
      assets: [
        {
          id: 'rain-on-tin',
          file: 'rain-on-tin.ogg',
          license: 'CC0-1.0',
          sourceUrl: 'https://freesound.org/people/field/sounds/12345/',
          author: 'Field Recordist',
          sha256,
          verifiedNonAi: true,
        },
      ],
    };
    writeFileSync(provPath, JSON.stringify(valid));
    expect(verifyAudioProvenance({ root, provenancePath: provPath, audioDir })).toMatchObject({
      ok: true,
      count: 1,
      errors: [],
    });

    // Unrecorded audio file fails.
    writeFileSync(join(audioDir, 'rogue.mp3'), Buffer.from('ID3-rogue'));
    const unrecorded = verifyAudioProvenance({ root, provenancePath: provPath, audioDir });
    expect(unrecorded.ok).toBe(false);
    expect(unrecorded.errors.some((e) => e.includes('rogue.mp3'))).toBe(true);

    // SHA-256 mismatch and non-CC0 license fail.
    rmSync(join(audioDir, 'rogue.mp3'));
    valid.assets[0].sha256 = '0'.repeat(64);
    valid.assets[0].license = 'CC-BY-4.0';
    valid.assets[0].verifiedNonAi = false;
    writeFileSync(provPath, JSON.stringify(valid));
    const bad = verifyAudioProvenance({ root, provenancePath: provPath, audioDir });
    expect(bad.ok).toBe(false);
    expect(bad.errors.length).toBeGreaterThanOrEqual(3);
  });
});
