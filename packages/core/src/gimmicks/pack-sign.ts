// Ed25519 pack signing for the offline Gimmick Factory CLI and unit tests. The private key is
// always passed in by the caller (env var or an ephemeral test key) and never stored here.
import * as ed from '@noble/ed25519';
import { bytesToHex, hexToBytes, utf8 } from './pack-verify.ts';
import { canonicalJson, type GenrePackPayload, type SignedGenrePack } from './pack-types.ts';

export function publicKeyHex(secretKeyHex: string): string {
  const seed = hexToBytes(secretKeyHex.trim());
  if (!seed || seed.length !== 32) throw new Error('Ed25519 secret key must be 64 hex chars');
  return bytesToHex(ed.getPublicKey(seed));
}

export function signPackPayload(payload: GenrePackPayload, secretKeyHex: string): SignedGenrePack {
  const seed = hexToBytes(secretKeyHex.trim());
  if (!seed || seed.length !== 32) throw new Error('Ed25519 secret key must be 64 hex chars');
  const signature = bytesToHex(ed.sign(utf8(canonicalJson(payload)), seed));
  return { ...payload, signature };
}

/** Fresh random seed (tests and the `--dev-key` bootstrap only). */
export const randomSecretKeyHex = (): string => bytesToHex(ed.utils.randomSecretKey());
