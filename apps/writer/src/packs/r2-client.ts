// Optional R2 / CDN pack downloader. Never runs on its own: only when the author has set a pack
// manifest URL in Settings and taps "Check for packs". Strict https, size caps, manifest sha256,
// then Ed25519 + full blueprint validation via CatalogRepository.installSignedPack. The verified
// JSON is cached only AFTER a successful install, so the cache never holds an unverified pack.
import {
  semverToInt,
  sha256Hex,
  type PackManifest,
  type PackManifestEntry,
  type PublicKeyRing,
} from '@kn/core/gimmicks/packs';
import type { CatalogRepository, InstalledPack } from '../db/catalog-repo.ts';

export const MANIFEST_MAX_BYTES = 256 * 1024;
export const PACK_MAX_BYTES = 512 * 1024;

export type PackFetchCode = 'https' | 'network' | 'size' | 'integrity' | 'format';

export class PackFetchError extends Error {
  constructor(
    readonly code: PackFetchCode,
    detail: string,
  ) {
    super(`${code}: ${detail}`);
    this.name = 'PackFetchError';
  }
}

export type FetchLike = (url: string) => Promise<{
  ok: boolean;
  status: number;
  headers: { get(name: string): string | null };
  text(): Promise<string>;
}>;

/** Verified pack JSON storage (Paths.document/gimmick-packs on native, localStorage on web). */
export interface PackCache {
  write(packId: string, json: string): Promise<void>;
  read(packId: string): Promise<string | null>;
  remove(packId: string): Promise<void>;
}

/** Absolute https URL of `ref` relative to the manifest; throws for anything but https. */
export function packUrl(manifestUrl: string, ref: string): string {
  let url: URL;
  try {
    url = new URL(ref, manifestUrl);
  } catch {
    throw new PackFetchError('https', `Bad URL ${ref}`);
  }
  if (url.protocol !== 'https:') throw new PackFetchError('https', 'Pack URLs must use https');
  return url.toString();
}

async function fetchCapped(fetchImpl: FetchLike, url: string, max: number): Promise<string> {
  let res: Awaited<ReturnType<FetchLike>>;
  try {
    res = await fetchImpl(url);
  } catch (e) {
    throw new PackFetchError('network', e instanceof Error ? e.message : String(e));
  }
  if (!res.ok) throw new PackFetchError('network', `HTTP ${res.status}`);
  const declared = Number(res.headers.get('content-length') ?? '0');
  if (declared > max) throw new PackFetchError('size', `${declared} bytes > ${max}`);
  const body = await res.text();
  if (new TextEncoder().encode(body).length > max) throw new PackFetchError('size', `> ${max}`);
  return body;
}

const isEntry = (e: unknown): e is PackManifestEntry => {
  if (!e || typeof e !== 'object') return false;
  const r = e as Record<string, unknown>;
  return (
    ['packId', 'version', 'genre', 'title', 'sha256', 'url', 'keyId'].every(
      (k) => typeof r[k] === 'string',
    ) &&
    typeof r.count === 'number' &&
    typeof r.bytes === 'number'
  );
};

export async function fetchManifest(
  manifestUrl: string,
  fetchImpl: FetchLike = fetch,
): Promise<PackManifest> {
  const url = packUrl(manifestUrl, manifestUrl);
  const text = await fetchCapped(fetchImpl, url, MANIFEST_MAX_BYTES);
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new PackFetchError('format', 'Manifest is not JSON');
  }
  const m = raw as Partial<PackManifest> | null;
  if (!m || m.formatVersion !== 2 || !Array.isArray(m.packs) || !m.packs.every(isEntry)) {
    throw new PackFetchError('format', 'Not a formatVersion 2 pack manifest');
  }
  return { formatVersion: 2, updatedAt: String(m.updatedAt ?? ''), packs: m.packs };
}

/** Manifest entries that are new, or newer than what is installed. */
export function availableUpdates(
  manifest: PackManifest,
  installed: readonly InstalledPack[],
): PackManifestEntry[] {
  const have = new Map(installed.map((p) => [p.id, p]));
  return manifest.packs.filter((e) => {
    const p = have.get(e.packId);
    return !p || semverToInt(e.version) > semverToInt(p.version);
  });
}

/** Download → size cap → sha256 → Ed25519 + validation (install) → cache. Throws on any failure. */
export async function installRemotePack(
  repo: CatalogRepository,
  cache: PackCache,
  manifestUrl: string,
  entry: PackManifestEntry,
  fetchImpl: FetchLike = fetch,
  keyRing?: PublicKeyRing,
): Promise<InstalledPack> {
  const url = packUrl(manifestUrl, entry.url);
  const body = await fetchCapped(fetchImpl, url, PACK_MAX_BYTES);
  if (sha256Hex(body) !== entry.sha256.toLowerCase()) {
    throw new PackFetchError('integrity', `sha256 mismatch for ${entry.packId}`);
  }
  let raw: unknown;
  try {
    raw = JSON.parse(body);
  } catch {
    throw new PackFetchError('format', `${entry.packId} is not JSON`);
  }
  const pack = await repo.installSignedPack(raw, {
    source: 'downloaded',
    ...(keyRing ? { keyRing } : {}),
  });
  await cache.write(pack.id, body);
  return pack;
}
