// OVERHAUL-05 signed genre pack contract. Zero dependencies. Packs are the unit the Gimmick
// Factory publishes and the Writer installs; the reader NEVER imports this file or its siblings.
import type { GimmickBlueprint } from './types.ts';

export const PACK_CATEGORIES = ['speculative', 'grounded'] as const;
export type PackCategory = (typeof PACK_CATEGORIES)[number];

export interface GenrePackPayload {
  /** e.g. `pack-litrpg-system`. */
  packId: string;
  /** SemVer, e.g. `2.0.0`. */
  version: string;
  /** Genre slug shared by every blueprint in the pack, e.g. `litrpg`. */
  genre: string;
  /** Display title, e.g. `LitRPG & System`. */
  title: string;
  category: PackCategory;
  /** Entry in the public key ring, e.g. `dev-2026-01` or `prod-2026-01`. */
  keyId: string;
  /** ISO-8601 UTC timestamp. */
  publishedAt: string;
  blueprints: GimmickBlueprint[];
}

export interface SignedGenrePack extends GenrePackPayload {
  /** Lowercase 128-char hex Ed25519 signature over `canonicalJson(payload)`. */
  signature: string;
}

export interface PackManifestEntry {
  packId: string;
  version: string;
  genre: string;
  title: string;
  category: PackCategory;
  count: number;
  bytes: number;
  /** Lowercase hex SHA-256 of the exact `.knpack.json` bytes. */
  sha256: string;
  /** Relative to the manifest URL, or an absolute https URL. */
  url: string;
  keyId: string;
}

export interface PackManifest {
  formatVersion: 2;
  updatedAt: string;
  packs: PackManifestEntry[];
}

/** Deterministic sorted-key JSON (RFC 8785 subset: no NaN/Infinity, undefined keys dropped). */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    if (typeof value === 'number' && !Number.isFinite(value)) {
      throw new Error('canonicalJson: non-finite number');
    }
    return JSON.stringify(value) ?? 'null';
  }
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(obj[k])}`).join(',')}}`;
}

/** The signed bytes' source: every field but `signature`. */
export function extractPackPayload(pack: SignedGenrePack): GenrePackPayload {
  const payload: Partial<SignedGenrePack> = { ...pack };
  delete payload.signature;
  return payload as GenrePackPayload;
}

/** `1.2.3` → 10203 (the SQLite `gimmick_packs.version` integer column). */
export function semverToInt(version: string): number {
  const m = /^(\d{1,3})\.(\d{1,2})\.(\d{1,2})$/.exec(version);
  return m ? Number(m[1]) * 10000 + Number(m[2]) * 100 + Number(m[3]) : 0;
}

/** Cheap structural check before any crypto: rejects non-objects and missing fields. */
export function isSignedPackShape(v: unknown): v is SignedGenrePack {
  if (!v || typeof v !== 'object') return false;
  const p = v as Record<string, unknown>;
  return (
    ['packId', 'version', 'genre', 'title', 'keyId', 'publishedAt', 'signature'].every(
      (k) => typeof p[k] === 'string',
    ) &&
    (PACK_CATEGORIES as readonly unknown[]).includes(p.category) &&
    Array.isArray(p.blueprints)
  );
}
