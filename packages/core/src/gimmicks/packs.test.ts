// OVERHAUL-05 signed pack contract: canonical JSON, Ed25519 verification, key rotation, XSS.
// Every key here is ephemeral (generated per run); no private key exists in the repository.
import { describe, expect, it } from 'vitest';
import { publicKeyHex, randomSecretKeyHex, signPackPayload } from './pack-sign.ts';
import {
  canonicalJson,
  DEFAULT_PACK_PUBLIC_KEYS,
  semverToInt,
  sha256Hex,
  verifySignedPack,
  type GenrePackPayload,
} from './packs.ts';
import type { GimmickBlueprint } from './types.ts';

const bp = (id: string, over: Partial<GimmickBlueprint> = {}): GimmickBlueprint => ({
  id,
  version: 1,
  engine: 'margin-note',
  genre: 'literary',
  subgenre: 'campus',
  mood: ['quiet'],
  tags: ['note'],
  name: 'Editor Note',
  tagline: 'A pencilled note in the margin.',
  tier: 'free',
  fields: [{ key: 'text', label: 'Note', type: 'text' }],
  defaultProps: { text: 'See page four.' },
  sampleProps: { text: 'Ask the archivist.' },
  visual: {
    layout: 'footnote',
    ornament: 'inherit',
    accentRole: 'primary',
    borderStyle: 'none',
    motionPreset: 'fade',
  },
  exports: {
    transcript: '{{text}}',
    summary: 'Note',
    epubXhtml: '<aside role="note"><p>{{text}}</p></aside>',
    royalRoadHtml: '<p><i>{{text}}</i></p>',
  },
  ...over,
});

const payload = (keyId: string, blueprints = [bp('editor-note')]): GenrePackPayload => ({
  packId: 'pack-test',
  version: '2.0.0',
  genre: 'literary',
  title: 'Test',
  category: 'grounded',
  keyId,
  publishedAt: '2026-11-29T00:00:00Z',
  blueprints,
});

const ringFor = (keyId: string, seed: string) => ({ [keyId]: publicKeyHex(seed) });

describe('canonical JSON', () => {
  it('sorts keys, drops undefined, is order independent', () => {
    expect(canonicalJson({ b: 1, a: [true, null, 'x'], c: undefined })).toBe(
      '{"a":[true,null,"x"],"b":1}',
    );
    expect(canonicalJson({ x: { z: 1, y: 2 } })).toBe(canonicalJson({ x: { y: 2, z: 1 } }));
  });
  it('maps semver to the integer version column', () => {
    expect(semverToInt('2.0.0')).toBe(20000);
    expect(semverToInt('1.12.3')).toBe(11203);
    expect(semverToInt('nope')).toBe(0);
  });
  it('hashes sha256 hex', () => {
    expect(sha256Hex('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });
});

describe('verifySignedPack', () => {
  const seed = randomSecretKeyHex();
  const ring = ringFor('test-01', seed);

  it('accepts a valid signed pack', () => {
    const pack = signPackPayload(payload('test-01'), seed);
    expect(pack.signature).toMatch(/^[0-9a-f]{128}$/);
    expect(verifySignedPack(pack, ring)).toMatchObject({ ok: true });
  });
  it('rejects a 1-byte tampered blueprint name', () => {
    const pack = signPackPayload(payload('test-01'), seed);
    const tampered = structuredClone(pack);
    tampered.blueprints[0]!.name = 'Editor Notf';
    expect(verifySignedPack(tampered, ring)).toMatchObject({ ok: false, code: 'BAD_SIGNATURE' });
  });
  it('rejects a swapped signature and malformed input', () => {
    const a = signPackPayload(payload('test-01'), seed);
    const b = signPackPayload({ ...payload('test-01'), version: '2.0.1' }, seed);
    expect(verifySignedPack({ ...a, signature: b.signature }, ring)).toMatchObject({
      code: 'BAD_SIGNATURE',
    });
    expect(verifySignedPack({ ...a, signature: 'zz' }, ring)).toMatchObject({
      code: 'BAD_SIGNATURE',
    });
    expect(verifySignedPack({ packId: 'x' }, ring)).toMatchObject({ code: 'MALFORMED' });
    expect(verifySignedPack(null, ring)).toMatchObject({ code: 'MALFORMED' });
  });
  it('rejects an unknown keyId (and prototype keys)', () => {
    const pack = signPackPayload(payload('other-02'), seed);
    expect(verifySignedPack(pack, ring)).toMatchObject({ ok: false, code: 'UNKNOWN_KEY' });
    const proto = signPackPayload(payload('constructor'), seed);
    expect(verifySignedPack(proto, ring)).toMatchObject({ code: 'UNKNOWN_KEY' });
  });
  it('verifies old and new packs during key rotation', () => {
    const next = randomSecretKeyHex();
    const rotated = { ...ring, ...ringFor('test-02', next) };
    expect(verifySignedPack(signPackPayload(payload('test-01'), seed), rotated).ok).toBe(true);
    expect(verifySignedPack(signPackPayload(payload('test-02'), next), rotated).ok).toBe(true);
    const forged = signPackPayload(payload('test-02'), seed);
    expect(verifySignedPack(forged, rotated)).toMatchObject({ code: 'BAD_SIGNATURE' });
  });
  it('still rejects a correctly signed pack carrying <script>', () => {
    const evil = bp('evil-note', {
      exports: { ...bp('x').exports, royalRoadHtml: '<p>{{text}}</p><script>alert(1)</script>' },
    });
    const pack = signPackPayload(payload('test-01', [evil]), seed);
    expect(verifySignedPack(pack, ring)).toMatchObject({ ok: false, code: 'INVALID_BLUEPRINT' });
  });
  it('rejects a blueprint whose genre differs from the pack', () => {
    const pack = signPackPayload(payload('test-01', [bp('stray', { genre: 'horror' })]), seed);
    expect(verifySignedPack(pack, ring)).toMatchObject({ code: 'GENRE_MISMATCH' });
  });
  it('ships public keys only', () => {
    for (const v of Object.values(DEFAULT_PACK_PUBLIC_KEYS)) expect(v).toMatch(/^[0-9a-f]{64}$/);
  });
});
