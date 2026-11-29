// CatalogRepository: the writer's one API over the Gimmick Catalog (schema v3). Search, genre
// facets, Favorites and Recent sit on top of DatabasePort, so the native FTS5 table and the
// in-memory index answer identically. Favorites / Recent live in `settings` (catalog/favorites,
// catalog/recent), so reinstalling or updating a pack never loses them.
import type { GimmickBlueprint } from '@kn/core/gimmicks';
// `@kn/core/gimmicks/packs` (zod + @noble) is imported lazily inside installSignedPack only, so a
// normal launch never evaluates it (OVERHAUL-07A).
import type { PackCategory, PackErrorCode, PublicKeyRing } from '@kn/core/gimmicks/packs';
import type {
  CatalogFacet,
  CatalogQuery,
  DatabasePort,
  GimmickBlueprintRow,
  GimmickPackRow,
} from './port.ts';

export const FAVORITES_KEY = 'catalog/favorites';
export const RECENT_KEY = 'catalog/recent';
export const RECENT_MAX = 12;

export interface CatalogEntry {
  row: GimmickBlueprintRow;
  /** The full blueprint parsed from `config_json` (null when the row is corrupt). */
  blueprint: GimmickBlueprint | null;
}

export interface CatalogPack {
  id: string;
  genre: string;
  title: string;
  version: number;
  blueprints: readonly GimmickBlueprint[];
}

function parseBlueprint(row: GimmickBlueprintRow): GimmickBlueprint | null {
  try {
    const b: unknown = JSON.parse(row.configJson);
    return b && typeof b === 'object' && (b as { id?: unknown }).id === row.id
      ? (b as GimmickBlueprint)
      : null;
  } catch {
    return null;
  }
}

export const blueprintRow = (
  b: GimmickBlueprint,
  packId: string,
  createdAt: string,
): GimmickBlueprintRow => ({
  id: b.id,
  packId,
  engine: b.engine,
  genre: b.genre,
  title: b.name,
  configJson: JSON.stringify(b),
  createdAt,
});

/** A pack failed verification; nothing was written. */
export class PackVerificationError extends Error {
  constructor(
    readonly code: PackErrorCode,
    readonly detail: string,
  ) {
    super(`${code}: ${detail}`);
    this.name = 'PackVerificationError';
  }
}

export type PackSource = 'bundled' | 'downloaded';

/** A signed pack as the Pack Manager lists it (from `gimmick_packs.meta_json`). */
export interface InstalledPack {
  id: string;
  genre: string;
  title: string;
  version: string;
  category: PackCategory | null;
  keyId: string | null;
  count: number;
  source: PackSource | 'legacy';
  verified: boolean;
  installedAt: string;
}

function installedPack(row: GimmickPackRow): InstalledPack {
  let m: Record<string, unknown> = {};
  try {
    const v: unknown = row.metaJson ? JSON.parse(row.metaJson) : null;
    if (v && typeof v === 'object') m = v as Record<string, unknown>;
  } catch {
    // Legacy / corrupt meta: listed as an unverified legacy pack.
  }
  const signed = m.kind === 'signed';
  return {
    id: row.id,
    genre: row.genre,
    title: row.title,
    version: typeof m.version === 'string' ? m.version : String(row.version),
    category: m.category === 'speculative' || m.category === 'grounded' ? m.category : null,
    keyId: typeof m.keyId === 'string' ? m.keyId : null,
    count: typeof m.count === 'number' ? m.count : 0,
    source: signed ? (m.source === 'downloaded' ? 'downloaded' : 'bundled') : 'legacy',
    verified: signed,
    installedAt: row.createdAt,
  };
}

export class CatalogRepository {
  constructor(private readonly db: DatabasePort) {}

  /** Installs (or updates) packs and their blueprints in one write. */
  async install(packs: readonly CatalogPack[], now = new Date().toISOString()): Promise<void> {
    const packRows: GimmickPackRow[] = packs.map((p) => ({
      id: p.id,
      genre: p.genre,
      title: p.title,
      version: p.version,
      metaJson: null,
      createdAt: now,
    }));
    const rows = packs.flatMap((p) => p.blueprints.map((b) => blueprintRow(b, p.id, now)));
    await this.db.putGimmicks(packRows, rows);
  }

  /**
   * The ONLY way a signed genre pack enters the catalog: Ed25519 signature + full blueprint
   * validation first; on any failure throws PackVerificationError and writes nothing. A verified
   * pack replaces its previous version wholesale (blueprints dropped from the pack disappear).
   */
  async installSignedPack(
    raw: unknown,
    opts: { keyRing?: PublicKeyRing; source?: PackSource; now?: string } = {},
  ): Promise<InstalledPack> {
    const { semverToInt, verifySignedPack } = await import('@kn/core/gimmicks/packs');
    const res = verifySignedPack(raw, opts.keyRing);
    if (!res.ok) throw new PackVerificationError(res.code, res.detail);
    const p = res.pack;
    const now = opts.now ?? new Date().toISOString();
    const meta = {
      kind: 'signed',
      version: p.version,
      category: p.category,
      keyId: p.keyId,
      publishedAt: p.publishedAt,
      signature: p.signature,
      count: p.blueprints.length,
      source: opts.source ?? 'bundled',
    };
    const row: GimmickPackRow = {
      id: p.packId,
      genre: p.genre,
      title: p.title,
      version: semverToInt(p.version),
      metaJson: JSON.stringify(meta),
      createdAt: now,
    };
    await this.db.deleteGimmickPack(p.packId);
    await this.db.putGimmicks(
      [row],
      p.blueprints.map((b) => blueprintRow(b, p.packId, now)),
    );
    return installedPack(row);
  }

  async listInstalledPacks(): Promise<InstalledPack[]> {
    const rows = await this.db.listGimmickPacks();
    return rows
      .map(installedPack)
      .sort((a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id));
  }

  /** Removes a pack and its blueprints. Bundled packs are protected unless `force` is set. */
  async removePack(id: string, opts: { force?: boolean } = {}): Promise<boolean> {
    const pack = (await this.listInstalledPacks()).find((p) => p.id === id);
    if (!pack) return false;
    if (pack.source === 'bundled' && !opts.force) {
      throw new Error(`${id} is a built-in pack`);
    }
    await this.db.deleteGimmickPack(id);
    return true;
  }

  async search(query: CatalogQuery = {}): Promise<CatalogEntry[]> {
    const rows = await this.db.searchGimmicks(query);
    return rows.map((row) => ({ row, blueprint: parseBlueprint(row) }));
  }

  async get(id: string): Promise<GimmickBlueprint | null> {
    const [row] = await this.db.searchGimmicks({ ids: [id], limit: 1 });
    return row ? parseBlueprint(row) : null;
  }

  /** Every listed id that exists, as blueprints, in the order given. */
  async getMany(ids: readonly string[]): Promise<GimmickBlueprint[]> {
    if (ids.length === 0) return [];
    const rows = await this.db.searchGimmicks({ ids, limit: ids.length });
    const byId = new Map(rows.map((r) => [r.id, parseBlueprint(r)]));
    return ids.flatMap((id) => {
      const b = byId.get(id);
      return b ? [b] : [];
    });
  }

  genreCounts(): Promise<CatalogFacet[]> {
    return this.db.gimmickGenreCounts();
  }

  private async ids(key: string): Promise<string[]> {
    const raw = await this.db.getSetting(key);
    if (!raw) return [];
    try {
      const v: unknown = JSON.parse(raw);
      return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  }

  favorites(): Promise<string[]> {
    return this.ids(FAVORITES_KEY);
  }

  /** Toggles a favourite; returns the new state. */
  async toggleFavorite(id: string): Promise<boolean> {
    const favs = await this.favorites();
    const on = !favs.includes(id);
    const next = on ? [id, ...favs] : favs.filter((f) => f !== id);
    await this.db.setSetting(FAVORITES_KEY, JSON.stringify(next));
    return on;
  }

  /** Most recent first. */
  recent(): Promise<string[]> {
    return this.ids(RECENT_KEY);
  }

  async pushRecent(id: string): Promise<void> {
    const next = [id, ...(await this.recent()).filter((r) => r !== id)].slice(0, RECENT_MAX);
    await this.db.setSetting(RECENT_KEY, JSON.stringify(next));
  }
}
