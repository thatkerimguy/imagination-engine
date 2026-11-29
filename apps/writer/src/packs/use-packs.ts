// Gimmick Packs sheet state: installed signed packs, the optional manifest check, install/remove.
// Network happens ONLY inside `check()` / `install()`, i.e. after an explicit tap.
import type { PackManifestEntry } from '@kn/core/gimmicks/packs';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CatalogRepository,
  PackVerificationError,
  type InstalledPack,
} from '../db/catalog-repo.ts';
import { ensureCatalogSeeded } from '../gimmicks/catalog-seed.ts';
import type { StringKey } from '../i18n/i18n.ts';
import { loadSettings } from '../settings/app-settings.ts';
import { useRepository } from '../store/context.tsx';
import { packCache } from './pack-cache.ts';
import { availableUpdates, fetchManifest, installRemotePack, PackFetchError } from './r2-client.ts';

export type PackStatus =
  | { kind: 'idle' }
  | { kind: 'busy'; label: StringKey }
  | { kind: 'note'; key: StringKey; vars?: Record<string, string | number> };

export const errorKey = (e: unknown): StringKey =>
  e instanceof PackVerificationError
    ? 'packs.err.signature'
    : e instanceof PackFetchError
      ? (`packs.err.${e.code}` as StringKey)
      : 'packs.err.network';

export interface PacksState {
  packs: InstalledPack[];
  total: number;
  manifestUrl: string;
  available: PackManifestEntry[];
  status: PackStatus;
  check(): Promise<void>;
  install(entry: PackManifestEntry): Promise<void>;
  remove(id: string): Promise<void>;
}

export function usePacks(visible: boolean, onChanged?: () => void): PacksState {
  const db = useRepository().db;
  const repo = useRepository();
  const catalog = useMemo(() => new CatalogRepository(db), [db]);
  const [packs, setPacks] = useState<InstalledPack[]>([]);
  const [manifestUrl, setManifestUrl] = useState('');
  const [available, setAvailable] = useState<PackManifestEntry[]>([]);
  const [status, setStatus] = useState<PackStatus>({ kind: 'idle' });

  const refresh = useCallback(async () => {
    await ensureCatalogSeeded(db);
    setPacks(await catalog.listInstalledPacks());
  }, [catalog, db]);

  useEffect(() => {
    if (!visible) return;
    void refresh();
    void loadSettings(repo).then((s) => setManifestUrl(s.packManifestUrl));
  }, [visible, refresh, repo]);

  const check = useCallback(async () => {
    if (!manifestUrl) return setStatus({ kind: 'note', key: 'packs.noManifest' });
    setStatus({ kind: 'busy', label: 'packs.checking' });
    try {
      const next = availableUpdates(await fetchManifest(manifestUrl), packs);
      setAvailable(next);
      setStatus(
        next.length
          ? { kind: 'note', key: 'packs.available', vars: { n: next.length } }
          : { kind: 'note', key: 'packs.upToDate' },
      );
    } catch (e) {
      setStatus({ kind: 'note', key: errorKey(e) });
    }
  }, [manifestUrl, packs]);

  const install = useCallback(
    async (entry: PackManifestEntry) => {
      setStatus({ kind: 'busy', label: 'packs.installing' });
      try {
        await installRemotePack(catalog, packCache, manifestUrl, entry);
        setAvailable((a) => a.filter((x) => x.packId !== entry.packId));
        await refresh();
        onChanged?.();
        setStatus({ kind: 'note', key: 'packs.installed', vars: { title: entry.title } });
      } catch (e) {
        setStatus({
          kind: 'note',
          key: 'packs.failed',
          vars: { title: entry.title, reason: errorKey(e) },
        });
      }
    },
    [catalog, manifestUrl, refresh, onChanged],
  );

  const remove = useCallback(
    async (id: string) => {
      await catalog.removePack(id);
      await packCache.remove(id);
      await refresh();
      onChanged?.();
    },
    [catalog, refresh, onChanged],
  );

  const total = packs.reduce((n, p) => n + p.count, 0);
  return { packs, total, manifestUrl, available, status, check, install, remove };
}
