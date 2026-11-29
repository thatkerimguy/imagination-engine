// Zero-native Ed25519 pack verification (@noble/ed25519 + @noble/hashes: pure JS, identical on
// Hermes, web and Node). Signature first, then full Zod blueprint validation: a correctly signed
// pack carrying an unsafe blueprint is still rejected.
import * as ed from '@noble/ed25519';
import { sha256, sha512 } from '@noble/hashes/sha2.js';
import { DEFAULT_PACK_PUBLIC_KEYS, type PublicKeyRing } from './pack-keys.ts';
import {
  canonicalJson,
  extractPackPayload,
  isSignedPackShape,
  type SignedGenrePack,
} from './pack-types.ts';
import { validateBlueprint } from './validate.ts';

// Synchronous SHA-512 binding: Hermes has no WebCrypto SubtleCrypto.
if (!ed.hashes.sha512) ed.hashes.sha512 = sha512;

export type PackErrorCode =
  'MALFORMED' | 'UNKNOWN_KEY' | 'BAD_SIGNATURE' | 'INVALID_BLUEPRINT' | 'GENRE_MISMATCH';

export type VerifyPackResult =
  { ok: true; pack: SignedGenrePack } | { ok: false; code: PackErrorCode; detail: string };

const HEX = /^[0-9a-f]+$/i;

export function hexToBytes(hex: string): Uint8Array | null {
  if (!HEX.test(hex) || hex.length % 2 !== 0) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export const bytesToHex = (b: Uint8Array): string =>
  Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');

export const utf8 = (s: string): Uint8Array => new TextEncoder().encode(s);

/** Lowercase hex SHA-256 (manifest integrity for downloaded `.knpack.json` bytes). */
export const sha256Hex = (data: string | Uint8Array): string =>
  bytesToHex(sha256(typeof data === 'string' ? utf8(data) : data));

/** Bytes the signature covers. */
export const packSigningBytes = (pack: SignedGenrePack): Uint8Array =>
  utf8(canonicalJson(extractPackPayload(pack)));

export function verifySignedPack(
  raw: unknown,
  keyRing: PublicKeyRing = DEFAULT_PACK_PUBLIC_KEYS,
): VerifyPackResult {
  if (!isSignedPackShape(raw)) {
    return { ok: false, code: 'MALFORMED', detail: 'Not a signed genre pack' };
  }
  const pack = raw;
  const pubHex = Object.prototype.hasOwnProperty.call(keyRing, pack.keyId)
    ? keyRing[pack.keyId]
    : undefined;
  if (!pubHex) return { ok: false, code: 'UNKNOWN_KEY', detail: `Unknown keyId: ${pack.keyId}` };

  const pub = hexToBytes(pubHex);
  const sig = hexToBytes(pack.signature);
  if (!pub || pub.length !== 32 || !sig || sig.length !== 64) {
    return { ok: false, code: 'BAD_SIGNATURE', detail: 'Malformed Ed25519 signature or key' };
  }
  let valid: boolean;
  try {
    valid = ed.verify(sig, packSigningBytes(pack), pub);
  } catch {
    valid = false;
  }
  if (!valid) {
    return {
      ok: false,
      code: 'BAD_SIGNATURE',
      detail: `Ed25519 verification failed for ${pack.packId}`,
    };
  }
  for (const bp of pack.blueprints) {
    const check = validateBlueprint(bp);
    if (!check.ok) {
      const id = (bp as { id?: unknown }).id;
      return {
        ok: false,
        code: 'INVALID_BLUEPRINT',
        detail: `${String(id)}: ${check.errors.join('; ')}`,
      };
    }
    if (check.blueprint.genre !== pack.genre) {
      return {
        ok: false,
        code: 'GENRE_MISMATCH',
        detail: `${check.blueprint.id}: genre ${check.blueprint.genre} ≠ pack ${pack.genre}`,
      };
    }
  }
  return { ok: true, pack };
}
