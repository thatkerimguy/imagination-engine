// Expo Web cache of verified downloaded packs (localStorage; pure memory when storage is blocked).
import type { PackCache } from './r2-client.ts';

const NS = 'kn-gimmick-pack:';
const memory = new Map<string, string>();

function storage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export const packCache: PackCache = {
  async write(packId, json) {
    memory.set(packId, json);
    try {
      storage()?.setItem(NS + packId, json);
    } catch {
      // Quota: the pack is installed in the catalog regardless; only the cache copy is skipped.
    }
  },
  async read(packId) {
    return storage()?.getItem(NS + packId) ?? memory.get(packId) ?? null;
  },
  async remove(packId) {
    memory.delete(packId);
    storage()?.removeItem(NS + packId);
  },
};
