import { describe, expect, it } from 'vitest';
import { createMemoryLimiter } from './rate-limit.ts';
import { createMemoryStore, createR2Store, type R2BucketLike } from './store.ts';
import { handleRequest } from './worker.ts';
import { book, chapter } from './test-fixtures.ts';

const BASE = 'http://x.test';
const TOKEN = 'pub-secret';
const MOD = 'mod-secret';

function mockR2(): R2BucketLike {
  const map = new Map<string, { body: Uint8Array; contentType: string; etag: string }>();
  let v = 0;
  return {
    async get(key) {
      const o = map.get(key);
      if (!o) return null;
      return {
        httpEtag: o.etag,
        httpMetadata: { contentType: o.contentType },
        arrayBuffer: async () => o.body.slice().buffer,
      };
    },
    async put(key, value, options) {
      const cur = map.get(key);
      if (options?.onlyIf?.etagDoesNotMatch === '*' && cur) return null;
      if (options?.onlyIf?.etagMatches && cur?.etag !== options.onlyIf.etagMatches) return null;
      const body = value instanceof Uint8Array ? value.slice() : new Uint8Array(value);
      const etag = `"r2-v${++v}"`;
      map.set(key, {
        body,
        contentType: options?.httpMetadata?.contentType ?? 'application/octet-stream',
        etag,
      });
      return { etag };
    },
    async delete(keys) {
      for (const k of Array.isArray(keys) ? keys : [keys]) map.delete(k);
    },
    async list(options) {
      const prefix = options?.prefix ?? '';
      const all = [...map.keys()].filter((k) => k.startsWith(prefix)).sort();
      const start = options?.cursor ? Number(options.cursor) : 0;
      const page = all.slice(start, start + 2);
      const next = start + 2;
      return {
        objects: page.map((key) => ({ key })),
        truncated: next < all.length,
        ...(next < all.length ? { cursor: String(next) } : {}),
      };
    },
  };
}

describe('createR2Store & conditional ETag puts', () => {
  it('supports get/put/delete, paginated list, and putIfMatch CAS', async () => {
    const store = createR2Store(mockR2());
    const enc = new TextEncoder();
    expect(await store.putIfMatch!('k1', enc.encode('a'), 'text/plain', null)).toBe(true);
    // Concurrent create conflict returns false
    expect(await store.putIfMatch!('k1', enc.encode('b'), 'text/plain', null)).toBe(false);
    const got = await store.get('k1');
    expect(got?.etag).toBeTruthy();
    expect(await store.putIfMatch!('k1', enc.encode('b'), 'text/plain', '"wrong"')).toBe(false);
    expect(await store.putIfMatch!('k1', enc.encode('b'), 'text/plain', got!.etag!)).toBe(true);

    await store.put('p/c', enc.encode('3'), 'text/plain');
    await store.put('p/a', enc.encode('1'), 'text/plain');
    await store.put('p/b', enc.encode('2'), 'text/plain');
    expect(await store.list('p/')).toEqual(['p/a', 'p/b', 'p/c']);
    await store.delete('p/b');
    expect(await store.list('p/')).toEqual(['p/a', 'p/c']);
  });
});

describe('publish-api security hardening', () => {
  it('rejects spoofed cover magic bytes and sets X-Content-Type-Options: nosniff', async () => {
    const store = createMemoryStore();
    const call = (path: string, init: RequestInit = {}) =>
      handleRequest(new Request(BASE + path, init), { store, token: TOKEN });

    const spoof = await call('/api/novels/my-novel', {
      method: 'PUT',
      headers: { authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify(
        book([chapter('a', 'published')], {
          mime: 'image/png',
          base64: btoa('<script>alert(1)</script>'),
        }),
      ),
    });
    expect(spoof.status).toBe(400);

    const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const ok = await call('/api/novels/my-novel', {
      method: 'PUT',
      headers: { authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify(
        book([chapter('a', 'published')], {
          mime: 'image/jpeg',
          base64: btoa(String.fromCharCode(...jpg)),
        }),
      ),
    });
    expect(ok.status).toBe(200);
    const pub = await call('/novels/my-novel/cover.jpg');
    expect(pub.headers.get('x-content-type-options')).toBe('nosniff');
  });

  it('rejects chunked streaming bodies exceeding cap with 413 without Content-Length', async () => {
    const store = createMemoryStore();
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(6000).fill(65));
        controller.enqueue(new Uint8Array(6000).fill(66));
        controller.close();
      },
    });
    const req = new Request(`${BASE}/api/reports`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: stream,
      duplex: 'half',
    } as RequestInit);
    const res = await handleRequest(req, { store, token: TOKEN });
    expect(res.status).toBe(413);
  });

  it('rate-limits /api/verify and /api/moderation/* before authorize()', async () => {
    const store = createMemoryStore();
    const limiter = createMemoryLimiter(() => 1000);
    const cfg = { store, token: TOKEN, moderationToken: MOD, limiter };
    for (let i = 0; i < 30; i++) {
      const r = await handleRequest(
        new Request(`${BASE}/api/verify`, { headers: { 'cf-connecting-ip': '1.2.3.4' } }),
        cfg,
      );
      expect(r.status).toBe(401);
    }
    const blockedVerify = await handleRequest(
      new Request(`${BASE}/api/verify`, { headers: { 'cf-connecting-ip': '1.2.3.4' } }),
      cfg,
    );
    expect(blockedVerify.status).toBe(429);

    const blockedMod = await handleRequest(
      new Request(`${BASE}/api/moderation/reports`, { headers: { 'cf-connecting-ip': '1.2.3.4' } }),
      cfg,
    );
    expect(blockedMod.status).toBe(429);
  });

  it('paginates reports, supports DELETE /api/moderation/reports/:id, keyed IP HMAC, and HEAD /share', async () => {
    const store = createMemoryStore();
    const cfg = { store, token: TOKEN, moderationToken: MOD, ipHashSecret: 'hmac-secret-a' };
    await handleRequest(
      new Request(`${BASE}/api/novels/my-novel`, {
        method: 'PUT',
        headers: { authorization: `Bearer ${TOKEN}` },
        body: JSON.stringify(book([chapter('a', 'published')])),
      }),
      cfg,
    );
    const novelObj = await store.get('novels/my-novel/novel.json');
    expect(JSON.parse(new TextDecoder().decode(novelObj!.body))).toMatchObject({
      estimatedMinutes: 1,
    });

    const headShare = await handleRequest(
      new Request(`${BASE}/share/my-novel`, { method: 'HEAD' }),
      cfg,
    );
    expect(headShare.status).toBe(200);
    expect(await headShare.text()).toBe('');

    const r1 = await handleRequest(
      new Request(`${BASE}/api/reports`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '9.9.9.9' },
        body: JSON.stringify({ novelSlug: 'my-novel', reason: 'spam' }),
      }),
      { ...cfg, now: () => new Date('2026-01-01T00:00:01Z') },
    );
    const r2 = await handleRequest(
      new Request(`${BASE}/api/reports`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '9.9.9.9' },
        body: JSON.stringify({ novelSlug: 'my-novel', reason: 'other' }),
      }),
      { ...cfg, ipHashSecret: 'hmac-secret-b', now: () => new Date('2026-01-01T00:00:02Z') },
    );
    const id1 = ((await r1.json()) as { reportId: string }).reportId;
    const id2 = ((await r2.json()) as { reportId: string }).reportId;
    expect(id1).not.toBe(id2);

    const page1 = (await (
      await handleRequest(
        new Request(`${BASE}/api/moderation/reports?limit=1`, {
          headers: { authorization: `Bearer ${MOD}` },
        }),
        cfg,
      )
    ).json()) as { reports: Array<{ id: string; ipHash: string }>; nextCursor?: string };
    expect(page1.reports).toHaveLength(1);
    expect(page1.nextCursor).toBeTruthy();

    const page2 = (await (
      await handleRequest(
        new Request(
          `${BASE}/api/moderation/reports?limit=1&cursor=${encodeURIComponent(page1.nextCursor!)}`,
          { headers: { authorization: `Bearer ${MOD}` } },
        ),
        cfg,
      )
    ).json()) as { reports: Array<{ id: string; ipHash: string }>; nextCursor?: string };
    expect(page2.reports).toHaveLength(1);
    expect(page2.nextCursor).toBeUndefined();
    expect(page1.reports[0]!.ipHash).not.toBe(page2.reports[0]!.ipHash);

    const del = await handleRequest(
      new Request(`${BASE}/api/moderation/reports/${id1}`, {
        method: 'DELETE',
        headers: { authorization: `Bearer ${MOD}` },
      }),
      cfg,
    );
    expect(del.status).toBe(200);
    const delAgain = await handleRequest(
      new Request(`${BASE}/api/moderation/reports/${id1}`, {
        method: 'DELETE',
        headers: { authorization: `Bearer ${MOD}` },
      }),
      cfg,
    );
    expect(delAgain.status).toBe(404);
  });
});
