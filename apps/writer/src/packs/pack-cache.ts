// Native cache of verified downloaded packs: Paths.document/gimmick-packs/<packId>.json.
// Written only after Ed25519 verification + install succeeded (r2-client.ts).
import { Directory, File, Paths } from 'expo-file-system';
import type { PackCache } from './r2-client.ts';

const SAFE_ID = /^[a-z0-9][a-z0-9-]{0,63}$/;

function file(packId: string): File {
  if (!SAFE_ID.test(packId)) throw new Error(`Unsafe pack id ${packId}`);
  const dir = new Directory(Paths.document, 'gimmick-packs');
  dir.create({ idempotent: true, intermediates: true });
  return new File(dir, `${packId}.json`);
}

export const packCache: PackCache = {
  async write(packId, json) {
    const f = file(packId);
    if (f.exists) f.delete();
    f.create();
    f.write(json);
  },
  async read(packId) {
    const f = file(packId);
    return f.exists ? f.text() : null;
  },
  async remove(packId) {
    const f = file(packId);
    if (f.exists) f.delete();
  },
};
