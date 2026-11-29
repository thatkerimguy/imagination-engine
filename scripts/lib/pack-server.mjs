// Local stand-in for the Cloudflare R2 pack bucket (OVERHAUL-06 smoke-packs). Serves the signed
// dist/ exactly as uploaded (manifest.json + *.knpack.json) plus three hostile variants:
//   /tampered-sha/   pack bytes flipped, manifest sha256 left as published  → integrity / SHA-256
//   /tampered-sig/   pack bytes flipped, manifest sha256 recomputed         → BAD_SIGNATURE
//   /unknown-key/    keyId rewritten to an unknown key, sha256 recomputed   → UNKNOWN_KEY
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DIST = fileURLToPath(new URL('../gimmick-factory/dist/', import.meta.url));
export const TARGET_PACK = 'pack-mystery-noir';
const sha = (s) => createHash('sha256').update(s, 'utf8').digest('hex');

/** Flips one ASCII letter's case inside the first blueprint tagline (same byte length). */
export function flipTagline(body) {
  const at =
    body.indexOf('"tagline":"') >= 0 ? body.indexOf('"tagline":"') : body.indexOf('"tagline": "');
  if (at < 0) throw new Error('no tagline to tamper with');
  let i = body.indexOf('"', body.indexOf(':', at) + 1) + 1;
  while (!/[a-z]/i.test(body[i])) i++;
  const c = body[i];
  const flipped = c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase();
  return body.slice(0, i) + flipped + body.slice(i + 1);
}

function loadDist() {
  const files = new Map();
  for (const f of readdirSync(DIST)) files.set(f, readFileSync(join(DIST, f), 'utf8'));
  return files;
}

/** Builds the route → body table for the four bucket prefixes. */
export function buildRoutes() {
  const dist = loadDist();
  const manifest = JSON.parse(dist.get('manifest.json'));
  const entry = manifest.packs.find((p) => p.packId === TARGET_PACK);
  const file = entry.url.replace(/^\.\//, '');
  const routes = new Map([...dist].map(([f, body]) => [`/${f}`, body]));
  const variant = (prefix, body, recompute) => {
    const e = {
      ...entry,
      ...(recompute ? { sha256: sha(body), bytes: Buffer.byteLength(body) } : {}),
    };
    routes.set(`/${prefix}/manifest.json`, JSON.stringify({ ...manifest, packs: [e] }));
    routes.set(`/${prefix}/${file}`, body);
  };
  const flipped = flipTagline(dist.get(file));
  variant('tampered-sha', flipped, false);
  variant('tampered-sig', flipped, true);
  const rogue = JSON.stringify({ ...JSON.parse(dist.get(file)), keyId: 'rogue-2099-01' });
  variant('unknown-key', rogue, true);
  return routes;
}

/** Starts the server on 127.0.0.1 (random port). Resolves { origin, close, hits }. */
export function startPackServer(port = 0) {
  const routes = buildRoutes();
  const hits = [];
  const server = createServer((req, res) => {
    const path = new URL(req.url ?? '/', 'http://x').pathname;
    hits.push(path);
    const body = routes.get(path);
    if (body === undefined) return res.writeHead(404).end('not found');
    res.writeHead(200, {
      'content-type': 'application/json',
      'content-length': Buffer.byteLength(body),
      'cache-control': path.endsWith('manifest.json')
        ? 'public, max-age=300'
        : 'public, max-age=31536000, immutable',
    });
    res.end(body);
  });
  return new Promise((resolve) =>
    server.listen(port, '127.0.0.1', () => {
      const { port: p } = server.address();
      resolve({
        origin: `http://127.0.0.1:${p}`,
        hits,
        close: () => new Promise((r) => server.close(() => r())),
      });
    }),
  );
}
