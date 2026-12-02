#!/usr/bin/env node
/* eslint-disable max-lines -- OVERHAUL-07B: standalone debug audit tool (capture + canvas + HTML report in one file); split tracked as debt in HANDOFF-OVERHAUL-07B. */
/**
 * debug-visual-atlas.mjs — Live Project Visual Snapshot & Master Canvas Composer
 *
 * Drop into: scripts/debug-visual-atlas.mjs
 * Requires:  Node >= 22, Playwright (local or global `npm i -g playwright`),
 *            and `pnpm build` (plus `pnpm writer:export` if using `--with-writer`).
 *
 * Captures LIVE renders straight from the built reader sandbox (`?sheet=pack`)
 * and optionally the Writer web export (`apps/writer/dist-web`), saving:
 *   1. Individual PNG snapshots of every DNA (22 × dark/light), every Pack
 *      (8 packs / 100 blueprints × dark/light × requested tiers), and optional
 *      Writer screens in `debug-audit/snapshots/`.
 *   2. Balanced, uncropped HTML5 <canvas> master atlases in `debug-audit/canvases/`
 *      (both lossless PNG + upload-friendly JPG) ready to upload for a full
 *      visual quality review.
 *   3. Automated DOM geometry + `sampleProps` mismatch telemetry in
 *      `debug-audit/report.json` and a local zoomable gallery `debug-audit/index.html`.
 *
 * Usage:
 *   node scripts/debug-visual-atlas.mjs                        # Default: 2 master canvases (22 DNAs + 100 Blueprints, dark+light, high)
 *   node scripts/debug-visual-atlas.mjs --tiers=high,reduced   # Also capture Calm/Reduced tier for every pack
 *   node scripts/debug-visual-atlas.mjs --dna-cards=4          # 4-archetype quartet per DNA (default 2: HUD + Dossier)
 *   node scripts/debug-visual-atlas.mjs --per-card             # Also save individual cropped PNGs for all 100 cards
 *   node scripts/debug-visual-atlas.mjs --with-writer          # Also capture live Writer screens (dark+light) -> canvas 03
 *   node scripts/debug-visual-atlas.mjs --split-themes         # Emit separate Dark & Light blueprint canvases
 *   node scripts/debug-visual-atlas.mjs --only=pack-horror-thriller,pack-romance-cozy
 *   node scripts/debug-visual-atlas.mjs --out=debug-audit      # Custom output folder
 */
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { startPreviewServer } from './smoke-server.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const BASE = 'http://localhost:4173/';
const WRITER_PORT = 8099;
const WRITER_URL = `http://127.0.0.1:${WRITER_PORT}/`;

/* ============================ CLI FLAGS ============================ */
const argv = process.argv.slice(2);
const hasFlag = (name) => argv.includes(`--${name}`);
const getArg = (name, fallback) => {
  const pref = `--${name}=`;
  const hit = argv.find((a) => a.startsWith(pref));
  return hit ? hit.slice(pref.length) : fallback;
};

const OUT_DIR = resolve(ROOT, getArg('out', 'debug-audit'));
const SNAP_DIR = join(OUT_DIR, 'snapshots');
const CANVAS_DIR = join(OUT_DIR, 'canvases');
const TIERS = getArg('tiers', 'high')
  .split(',')
  .map((s) => s.trim())
  .filter((s) => ['high', 'lite', 'reduced'].includes(s));
if (!TIERS.length) TIERS.push('high');

const THEMES = getArg('themes', 'dark,light')
  .split(',')
  .map((s) => s.trim())
  .filter((s) => s === 'dark' || s === 'light');
if (!THEMES.length) THEMES.push('dark', 'light');

const DNA_CARD_COUNT = Math.max(2, Math.min(4, Number(getArg('dna-cards', '2')) || 2));
const PER_CARD = hasFlag('per-card');
const WITH_WRITER = hasFlag('with-writer');
const SPLIT_THEMES = hasFlag('split-themes');
const USE_DRAFTS = hasFlag('drafts');
const SKIP_DNAS = hasFlag('skip-dnas');
const ONLY_PACKS = getArg('only', '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const MAX_CANVAS_W = Math.max(2048, Math.min(6400, Number(getArg('max-width', '3840')) || 3840));
const PER_PAGE = 20;

/* ============================ HELPERS ============================ */
function loadPlaywright() {
  const req = createRequire(import.meta.url);
  try {
    return req('playwright');
  } catch {
    const globalRoot = execSync('npm root -g', { encoding: 'utf8' }).trim();
    return createRequire(join(globalRoot, 'noop.js'))('playwright');
  }
}

function gitShortHead() {
  try {
    return execSync('git rev-parse --short HEAD', { cwd: ROOT, encoding: 'utf8' }).trim();
  } catch {
    return 'unknown';
  }
}

const imp = (rel) => import(pathToFileURL(join(ROOT, rel)).href);

async function loadDnaRegistry() {
  const mod = await imp('packages/core/src/dna/archetypes.ts');
  return {
    ids: [...mod.DNA_ARCHETYPE_IDS],
    names: mod.DNA_ARCHETYPE_NAMES,
    categories: mod.DNA_CATEGORY_IDS,
    categoryOf: mod.dnaCategoryOf,
  };
}

async function loadAllPacks() {
  const tax = JSON.parse(
    readFileSync(join(ROOT, 'scripts/gimmick-factory/taxonomy.json'), 'utf8'),
  );
  const distDir = join(ROOT, 'scripts/gimmick-factory/dist');
  let draftFallback = null;

  const allPacks = [];
  for (const spec of tax.packs) {
    const distFile = join(distDir, `${spec.packId}.knpack.json`);
    if (!USE_DRAFTS && existsSync(distFile)) {
      const signed = JSON.parse(readFileSync(distFile, 'utf8'));
      allPacks.push({
        spec,
        source: 'dist',
        version: signed.version ?? '2.0.0',
        blueprints: signed.blueprints ?? [],
      });
    } else {
      if (!draftFallback) {
        const ls = await imp('scripts/gimmick-factory/load-sources.mjs');
        draftFallback = await ls.loadPackDrafts({});
      }
      const match = draftFallback.find((d) => d.spec.packId === spec.packId);
      if (match) {
        allPacks.push({
          spec,
          source: 'draft',
          version: match.payload.version,
          blueprints: match.payload.blueprints,
        });
      }
    }
  }
  const packs = ONLY_PACKS.length
    ? allPacks.filter((p) => ONLY_PACKS.includes(p.spec.packId))
    : allPacks;
  return { taxonomy: tax, allPacks, packs };
}

/** Detect blueprints whose sampleProps switches core visual/audio mechanic away from defaultProps. */
function auditSampleMismatches(packs, variantMap) {
  const mismatches = [];
  for (const p of packs) {
    for (const bp of p.blueprints) {
      const key = variantMap?.[bp.engine]?.key;
      if (!key) continue;
      const defVal = bp.defaultProps?.[key];
      const smpVal = bp.sampleProps?.[key];
      if (defVal && smpVal && defVal !== smpVal) {
        mismatches.push({
          packId: p.spec.packId,
          id: bp.id,
          engine: bp.engine,
          key,
          defaultVal: defVal,
          sampleVal: smpVal,
        });
      }
    }
  }
  return mismatches;
}

/** In-page DOM geometry & overflow probe (matches Gate 5 + extra diagnostics). */
async function measureCards(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('[data-sheet-slot]')].map((slot) => {
      const cell = slot.parentElement;
      const cellBox = cell.getBoundingClientRect();
      const card = slot.querySelector('[data-engine]') ?? slot.firstElementChild ?? slot;
      const spill = [...slot.querySelectorAll('*')].some((n) => {
        if (n instanceof SVGElement && n.ownerSVGElement) return false;
        if (n.classList.contains('kn-e-orn')) return false;
        const r = n.getBoundingClientRect();
        return r.width > 0 && r.right > cellBox.right + 1;
      });
      const issues = [];
      const overlap = (a, b) =>
        a.left < b.right - 1 &&
        a.right > b.left + 1 &&
        a.top < b.bottom - 1 &&
        a.bottom > b.top + 1;

      const stamp = card.querySelector('.kn-e-artifact-doc__stamp');
      if (stamp && stamp.getBoundingClientRect().width > 0) {
        const sr = stamp.getBoundingClientRect();
        for (const sel of ['__heading', '__ref', '__meta']) {
          const t = card.querySelector(`.kn-e-artifact-doc${sel}`);
          const tr = t?.getBoundingClientRect();
          if (tr && tr.width > 0 && overlap(sr, tr)) issues.push(`stamp overlaps ${sel}`);
        }
      }
      for (const bar of card.querySelectorAll('.kn-e-text-alchemy__bar')) {
        const cs = getComputedStyle(bar);
        const lh = parseFloat(cs.lineHeight) || 22;
        const h = bar.getBoundingClientRect().height;
        if (cs.display !== 'inline' || bar.tagName === 'BUTTON') {
          issues.push(`redaction ${bar.tagName.toLowerCase()} display=${cs.display}`);
        }
        if (h > lh * 2.5) issues.push(`redaction tall ${Math.round(h)}px`);
      }
      const st = card.querySelector('.kn-e-audio-bed__status');
      if (st && st.textContent) {
        const lh = parseFloat(getComputedStyle(st).lineHeight) || 18;
        const h = st.getBoundingClientRect().height;
        if (h > lh * 1.45) issues.push(`audio status wrapped (${Math.round(h)}px)`);
      }
      if (card.scrollWidth > card.clientWidth + 1 || spill) {
        issues.push(`overflow ${card.scrollWidth}/${card.clientWidth}`);
      }
      const h = Math.round(card.getBoundingClientRect().height);
      const minH = card.dataset?.engine === 'margin-note' ? 20 : 36;
      if (h < minH) issues.push(`collapsed height ${h}px`);
      if (card.dataset?.engine === 'bespoke-3d') {
        if (card.dataset.settled !== 'true') issues.push('bespoke-3d not settled');
        const visual = card.querySelector('svg, canvas');
        const vr = visual?.getBoundingClientRect();
        if (!vr || vr.width < 12 || vr.height < 12) issues.push('bespoke-3d empty plaque');
      }

      const cellCs = getComputedStyle(cell);
      return {
        id: slot.dataset.sheetSlot,
        engine: card.dataset?.engine ?? '',
        height: h,
        bg: cellCs.backgroundColor,
        issues,
      };
    }),
  );
}

/* ==================== HTML5 CANVAS MASTER COMPOSER ==================== */
/**
 * Composes an array of labeled PNG tiles into a crisp, balanced HTML5 <canvas>
 * master atlas (never crops a single pixel; writes both lossless PNG and q92 JPG).
 *
 * sections: Array<{
 *   heading: string,
 *   cols: number,
 *   tiles: Array<{ label: string, sub?: string, status?: 'ok'|'warn', buf: Buffer }>
 * }>
 */
async function composeCanvasAtlas(browser, { title, subtitle, sections, outBase, maxWidth = MAX_CANVAS_W }) {
  const PAD = 28;
  const GAP = 16;
  const HEADER_H = 88;
  const SEC_H = 44;
  const TILE_BAR_H = 34;

  // Read exact PNG IHDR dimensions for every tile
  const pngDims = (b) => ({ w: b.readUInt32BE(16), h: b.readUInt32BE(20) });

  // Compute native target width from the widest section, clamped to maxWidth
  let targetW = maxWidth;
  const layoutSections = sections.map((sec) => {
    const cols = Math.max(1, sec.cols);
    const tileW = Math.floor((targetW - PAD * 2 - GAP * (cols - 1)) / cols);
    const rows = [];
    for (let i = 0; i < sec.tiles.length; i += cols) {
      const rowTiles = sec.tiles.slice(i, i + cols).map((t) => {
        const { w, h } = pngDims(t.buf);
        const drawW = tileW;
        const drawH = Math.max(1, Math.round((h * drawW) / w));
        return { ...t, origW: w, origH: h, drawW, drawH };
      });
      const rowH = Math.max(...rowTiles.map((t) => t.drawH)) + TILE_BAR_H;
      rows.push({ tiles: rowTiles, rowH });
    }
    return { heading: sec.heading, cols, tileW, rows };
  });

  const maxPageH = Math.round(targetW * 1.5);
  const pages = [];
  let curSections = [];
  let curH = HEADER_H + PAD * 2;
  const flushPage = () => {
    if (curSections.length) pages.push(curSections);
    curSections = [];
    curH = HEADER_H + PAD * 2;
  };
  for (const s of layoutSections) {
    let secChunk = { heading: s.heading, cols: s.cols, tileW: s.tileW, rows: [] };
    let addedHead = false;
    for (const r of s.rows) {
      const need = (addedHead ? 0 : SEC_H + 12) + r.rowH + GAP;
      if (curSections.length > 0 && curH + need > maxPageH) {
        if (secChunk.rows.length) curSections.push(secChunk);
        flushPage();
        secChunk = { heading: `${s.heading} (cont.)`, cols: s.cols, tileW: s.tileW, rows: [] };
        addedHead = false;
      } else if (secChunk.rows.length > 0 && curH + need > maxPageH) {
        curSections.push(secChunk);
        flushPage();
        secChunk = { heading: `${s.heading} (cont.)`, cols: s.cols, tileW: s.tileW, rows: [] };
        addedHead = false;
      }
      if (!addedHead) {
        curH += SEC_H + 12;
        addedHead = true;
      }
      secChunk.rows.push(r);
      curH += r.rowH + GAP;
    }
    if (secChunk.rows.length) curSections.push(secChunk);
  }
  flushPage();

  const renderPage = async (pageSections, pageIdx) => {
    let pageW = targetW;
    let totalH = HEADER_H + PAD;
    for (const s of pageSections) {
      totalH += SEC_H + s.rows.reduce((sum, r) => sum + r.rowH + GAP, 0) + 12;
    }
    totalH += PAD;

    let scale = 1;
    if (totalH > 13500) {
      scale = 13500 / totalH;
      pageW = Math.round(pageW * scale);
      totalH = 13500;
    }

    const pageLabel = pages.length > 1 ? ` · Page ${pageIdx + 1}/${pages.length}` : '';
    const pageTitle = `${title}${pageLabel}`;
    const tab = await browser.newPage({ viewport: { width: 1200, height: 800 } });
    try {
      await tab.setContent('<!doctype html><html><body style="margin:0;background:#0b0d12"><canvas id="c"></canvas></body></html>');
      const serialized = pageSections.map((s) => ({
        heading: s.heading,
        tileW: Math.round(s.tileW * scale),
        rows: s.rows.map((r) => ({
          rowH: Math.round(r.rowH * scale),
          tiles: r.tiles.map((t) => ({
            label: t.label,
            sub: t.sub ?? '',
            status: t.status ?? 'ok',
            drawW: Math.round(t.drawW * scale),
            drawH: Math.round(t.drawH * scale),
            b64: t.buf.toString('base64'),
          })),
        })),
      }));

      const { pngB64, jpgB64, width, height } = await tab.evaluate(
        async ({ title, subtitle, sections, W, H, PAD, GAP, HEADER_H, SEC_H, TILE_BAR_H, scale }) => {
          const canvas = document.getElementById('c');
          canvas.width = W;
          canvas.height = H;
          const ctx = canvas.getContext('2d');

          const s = (n) => Math.round(n * scale);
          ctx.fillStyle = '#0b0d12';
          ctx.fillRect(0, 0, W, H);

          ctx.fillStyle = '#12161f';
          ctx.fillRect(0, 0, W, s(HEADER_H));
          ctx.fillStyle = 'rgba(255,255,255,0.10)';
          ctx.fillRect(0, s(HEADER_H) - 1, W, 1);

          ctx.fillStyle = '#eef1f6';
          ctx.font = `700 ${s(26)}px system-ui, -apple-system, Segoe UI, sans-serif`;
          ctx.fillText(title, s(PAD), s(40));
          ctx.fillStyle = '#93a0b2';
          ctx.font = `500 ${s(14)}px ui-monospace, SFMono-Regular, Consolas, monospace`;
          ctx.fillText(subtitle, s(PAD), s(66));

          const loadImg = (b64) =>
            new Promise((res, rej) => {
              const img = new Image();
              img.onload = () => res(img);
              img.onerror = rej;
              img.src = `data:image/png;base64,${b64}`;
            });

          let y = s(HEADER_H) + s(PAD);
          for (const sec of sections) {
            ctx.fillStyle = '#52d1b8';
            ctx.fillRect(s(PAD), y + s(6), s(4), s(22));
            ctx.fillStyle = '#e4e9f2';
            ctx.font = `700 ${s(18)}px system-ui, -apple-system, Segoe UI, sans-serif`;
            ctx.fillText(sec.heading, s(PAD) + s(14), y + s(24));
            y += s(SEC_H);

            for (const row of sec.rows) {
              let x = s(PAD);
              for (const tile of row.tiles) {
                const cardH = tile.drawH + s(TILE_BAR_H);
                ctx.fillStyle = '#141821';
                ctx.fillRect(x, y, tile.drawW, cardH);
                ctx.strokeStyle = tile.status === 'warn' ? '#e8a855' : 'rgba(255,255,255,0.14)';
                ctx.lineWidth = Math.max(1, s(1.5));
                ctx.strokeRect(x + 0.5, y + 0.5, tile.drawW - 1, cardH - 1);

                ctx.fillStyle = '#181d28';
                ctx.fillRect(x + 1, y + 1, tile.drawW - 2, s(TILE_BAR_H) - 1);
                ctx.fillStyle = '#edf1f7';
                ctx.font = `600 ${s(13)}px system-ui, -apple-system, Segoe UI, sans-serif`;
                ctx.fillText(tile.label, x + s(10), y + s(21), tile.drawW - s(110));

                if (tile.sub) {
                  ctx.fillStyle = tile.status === 'warn' ? '#f5b864' : '#65d6bd';
                  ctx.font = `600 ${s(11)}px ui-monospace, Consolas, monospace`;
                  ctx.textAlign = 'right';
                  ctx.fillText(tile.sub, x + tile.drawW - s(10), y + s(21));
                  ctx.textAlign = 'left';
                }

                const img = await loadImg(tile.b64);
                ctx.drawImage(img, x + 1, y + s(TILE_BAR_H), tile.drawW - 2, tile.drawH - 1);
                x += tile.drawW + s(GAP);
              }
              y += row.rowH + s(GAP);
            }
            y += s(12);
          }

          const pngB64 = canvas.toDataURL('image/png').split(',')[1];
          const jpgB64 = canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
          return { pngB64, jpgB64, width: W, height: H };
        },
        {
          title: pageTitle,
          subtitle,
          sections: serialized,
          W: pageW,
          H: totalH,
          PAD,
          GAP,
          HEADER_H,
          SEC_H,
          TILE_BAR_H,
          scale,
        },
      );

      const suffix = pages.length > 1 ? `-p${pageIdx + 1}` : '';
      const pngPath = `${outBase}${suffix}.png`;
      const jpgPath = `${outBase}${suffix}.jpg`;
      const pngBuf = Buffer.from(pngB64, 'base64');
      const jpgBuf = Buffer.from(jpgB64, 'base64');
      writeFileSync(pngPath, pngBuf);
      writeFileSync(jpgPath, jpgBuf);
      return {
        suffix,
        pngPath,
        jpgPath,
        width,
        height,
        pngKB: Math.round(pngBuf.length / 1024),
        jpgKB: Math.round(jpgBuf.length / 1024),
      };
    } finally {
      await tab.close();
    }
  };

  const results = [];
  for (let i = 0; i < pages.length; i++) results.push(await renderPage(pages[i], i));
  return results;
}

/* ==================== PASS 1: ALL 22 VISUAL DNAs ==================== */
async function captureAllDnas(browser, dnaReg, allBlueprintsMap, report) {
  const dir = join(SNAP_DIR, 'dnas');
  mkdirSync(dir, { recursive: true });

  const quartetIds = [
    'system-notification', // A · Diegetic
    'police-dossier',      // B · Physical paper
    'wax-seal-letter',     // B · Tactile seal
    'dice-throw-3d',       // D · Stage plaque
  ].slice(0, DNA_CARD_COUNT);

  const sampleBps = quartetIds.map((id) => allBlueprintsMap.get(id)).filter(Boolean);
  if (!sampleBps.length) throw new Error('Could not resolve starter blueprints for DNA matrix');

  const cols = DNA_CARD_COUNT <= 2 ? 1 : 2;
  const vpW = cols === 1 ? 420 : 800;

  const page = await browser.newPage({ viewport: { width: vpW, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto(`${BASE}sandbox/?sheet=pack&tier=high`);
  await page.locator('body[data-sheet-host]').waitFor({ timeout: 30000 });
  await page.addStyleTag({
    content: `
      .sb-sheet { padding: 10px !important; }
      .sb-sheet h1 { display: none !important; }
      .sb-grid { grid-template-columns: repeat(${cols}, 360px) !important; gap: 12px !important; }
      .sb-cell > p { margin: 4px 0 2px !important; font-size: 10px !important; }
    `,
  });

  const tilesByCat = { core: [], genre: [], grounded: [] };

  try {
    for (const cat of ['core', 'genre', 'grounded']) {
      for (const dnaId of dnaReg.categories[cat]) {
        for (const theme of THEMES) {
          errors.length = 0;
          await page.evaluate(
            ([pack, d, t]) => window.__knLoadPackSheet(pack, d, t),
            [
              { packId: `dna-${dnaId}`, title: dnaReg.names[dnaId], blueprints: sampleBps },
              dnaId,
              theme,
            ],
          );
          await page.locator('body[data-ready]').waitFor({ timeout: 90000 });
          await page.waitForTimeout(900);

          const measured = await measureCards(page);
          const issues = measured.flatMap((c) => c.issues.map((i) => `${c.id}: ${i}`));
          if (errors.length) issues.push(...errors.map((e) => `console: ${e.slice(0, 120)}`));

          const snapPath = join(dir, `${dnaId}-${theme}.png`);
          const buf = await page.screenshot({ path: snapPath, fullPage: true });
          report.dnas.push({
            dnaId,
            name: dnaReg.names[dnaId],
            category: cat,
            theme,
            file: relative(OUT_DIR, snapPath),
            issues,
            cards: measured,
          });
          tilesByCat[cat].push({
            label: `${dnaReg.names[dnaId]} · ${theme}`,
            sub: issues.length ? `WARN (${issues.length})` : 'OK',
            status: issues.length ? 'warn' : 'ok',
            buf,
          });
        }
        process.stdout.write(`  ✓ DNA ${dnaId} (${THEMES.join('+')})\n`);
      }
    }
  } finally {
    await page.close();
  }

  return tilesByCat;
}

/* ==================== PASS 2: ALL PACKS / 100 BLUEPRINTS ==================== */
async function captureAllPacks(browser, packs, report) {
  const dir = join(SNAP_DIR, 'packs');
  mkdirSync(dir, { recursive: true });
  if (PER_CARD) mkdirSync(join(SNAP_DIR, 'cards'), { recursive: true });

  const page = await browser.newPage({ viewport: { width: 1560, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  const packTiles = [];

  try {
    for (const tier of TIERS) {
      await page.goto(`${BASE}sandbox/?sheet=pack&tier=${tier}`);
      await page.locator('body[data-sheet-host]').waitFor({ timeout: 30000 });
      if (tier === 'reduced') {
        await page.evaluate(() => window.__knTier?.('reduced', true));
      }

      for (const p of packs) {
        const totalPages = Math.ceil(p.blueprints.length / PER_PAGE);
        for (const theme of THEMES) {
          for (let pg = 0; pg < totalPages; pg++) {
            errors.length = 0;
            const slice = p.blueprints.slice(pg * PER_PAGE, (pg + 1) * PER_PAGE);
            await page.evaluate(
              ([sheet, dna, t]) => window.__knLoadPackSheet(sheet, dna, t),
              [
                {
                  packId: p.spec.packId,
                  title: p.spec.title,
                  page: pg,
                  pages: totalPages,
                  blueprints: slice,
                },
                p.spec.dna,
                theme,
              ],
            );
            await page.locator('body[data-ready]').waitFor({ timeout: 90000 });
            await page.waitForTimeout(1000);

            const measured = await measureCards(page);
            const issues = measured.flatMap((c) => c.issues.map((i) => `${c.id}: ${i}`));
            if (errors.length) issues.push(...errors.map((e) => `console: ${e.slice(0, 120)}`));

            const suffix = totalPages > 1 ? `-p${pg + 1}` : '';
            const snapName = `${p.spec.packId}-${theme}-${tier}${suffix}.png`;
            const snapPath = join(dir, snapName);
            const buf = await page.screenshot({ path: snapPath, fullPage: true });

            if (PER_CARD) {
              const cardDir = join(SNAP_DIR, 'cards', p.spec.packId);
              mkdirSync(cardDir, { recursive: true });
              const cells = page.locator('.sb-cell');
              const n = await cells.count();
              for (let i = 0; i < n; i++) {
                const id = slice[i]?.id ?? `card-${i}`;
                await cells
                  .nth(i)
                  .screenshot({ path: join(cardDir, `${id}-${theme}-${tier}.png`) });
              }
            }

            report.packs.push({
              packId: p.spec.packId,
              title: p.spec.title,
              dna: p.spec.dna,
              theme,
              tier,
              count: slice.length,
              file: relative(OUT_DIR, snapPath),
              issues,
              cards: measured,
            });

            packTiles.push({
              packId: p.spec.packId,
              theme,
              tier,
              label: `${p.spec.title} (${slice.length}) · ${p.spec.dna}`,
              sub: `${theme}/${tier} · ${issues.length ? `WARN (${issues.length})` : 'OK'}`,
              status: issues.length ? 'warn' : 'ok',
              buf,
            });

            process.stdout.write(
              `  ${issues.length ? '⚠' : '✓'} ${p.spec.packId} [${theme}/${tier}] (${slice.length} cards, ${issues.length} issues)\n`,
            );
          }
        }
      }
    }
  } finally {
    await page.close();
  }

  return packTiles;
}

/* ==================== PASS 3 (OPTIONAL): WRITER UI ==================== */
async function captureWriterScreens(browser, report) {
  const distWeb = join(ROOT, 'apps/writer/dist-web');
  if (!existsSync(join(distWeb, 'index.html'))) {
    console.warn('⚠ Skipping --with-writer: apps/writer/dist-web missing (run `pnpm writer:export` first)');
    return [];
  }
  const { serveSpa } = await imp('scripts/lib/spa-server.mjs');
  const { skipOnboarding } = await imp('scripts/lib/writer-fixtures.mjs');

  const dir = join(SNAP_DIR, 'writer');
  mkdirSync(dir, { recursive: true });
  const server = serveSpa(distWeb, WRITER_PORT);
  const tiles = [];

  const routes = [
    { id: 'library', label: 'Library Home', path: '' },
    { id: 'notes', label: 'Notes / Story Bible', path: 'folders' },
    { id: 'editor', label: 'Chapter Editor', path: 'novel/vertical-slice/chapter/s01/ch01' },
    { id: 'visual-dna', label: 'Book Style Studio', path: 'novel/vertical-slice/visual-dna' },
    { id: 'settings', label: 'Settings', path: 'settings' },
    { id: 'help', label: 'Help & Legal', path: 'help' },
  ];

  try {
    for (const theme of THEMES) {
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        hasTouch: true,
        colorScheme: theme,
      });
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await skipOnboarding(page);

      for (const r of routes) {
        errors.length = 0;
        await page.goto(`${WRITER_URL}${r.path}`);
        await page.waitForTimeout(1400);
        const snapPath = join(dir, `${r.id}-${theme}.png`);
        const buf = await page.screenshot({ path: snapPath });
        report.writer.push({
          id: r.id,
          label: r.label,
          theme,
          file: relative(OUT_DIR, snapPath),
          issues: [...errors],
        });
        tiles.push({
          label: `${r.label} · ${theme}`,
          sub: errors.length ? `ERR (${errors.length})` : '390×844',
          status: errors.length ? 'warn' : 'ok',
          buf,
        });
        process.stdout.write(`  ✓ Writer ${r.id} [${theme}]\n`);
      }

      // Bonus: Cue Picker open inside editor
      await page.goto(`${WRITER_URL}novel/vertical-slice/chapter/s01/ch01`);
      await page.waitForTimeout(1200);
      // OVERHAUL-07B: Insert cue lives in the docked bar's Insert popover.
      const addBtn = page.getByTestId('insert-button');
      if (await addBtn.count()) {
        await addBtn.click();
        await page.getByTestId('insert-gimmick').click({ timeout: 5000 });
        await page.waitForTimeout(900);
        const snapPath = join(dir, `cue-picker-${theme}.png`);
        const buf = await page.screenshot({ path: snapPath });
        report.writer.push({
          id: 'cue-picker',
          label: 'Cue Picker',
          theme,
          file: relative(OUT_DIR, snapPath),
          issues: [],
        });
        tiles.push({
          label: `Cue Picker · ${theme}`,
          sub: '390×844',
          status: 'ok',
          buf,
        });
        process.stdout.write(`  ✓ Writer cue-picker [${theme}]\n`);
      }

      await page.close();
    }
  } finally {
    server.closeAllConnections();
    server.close();
  }
  return tiles;
}

/* ==================== LOCAL GALLERY HTML ==================== */
function writeLocalGallery(report) {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Imagination Engine — Live Visual Audit (${esc(report.meta.commit)})</title>
<style>
  body { margin:0; font:14px/1.5 system-ui,-apple-system,sans-serif; background:#0b0d12; color:#eef1f6; padding:24px; }
  h1,h2 { margin:0 0 12px; }
  h2 { margin-top:32px; border-left:4px solid #52d1b8; padding-left:10px; }
  .meta { color:#93a0b2; font-family:ui-monospace,monospace; font-size:12px; margin-bottom:20px; }
  .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(360px,1fr)); gap:16px; }
  .card { background:#131722; border:1px solid rgba(255,255,255,.1); border-radius:10px; overflow:hidden; }
  .card.warn { border-color:#e8a855; }
  .bar { padding:8px 12px; display:flex; justify-content:space-between; font-size:12px; font-weight:600; background:#181e2c; }
  .card img { display:block; width:100%; height:auto; cursor:zoom-in; }
  .badge { font-family:ui-monospace,monospace; color:#52d1b8; }
  .card.warn .badge { color:#f0b35e; }
  .issues { padding:8px 12px; font-size:12px; color:#f0b35e; font-family:ui-monospace,monospace; }
  a { color:#52d1b8; }
</style>
</head>
<body>
  <h1>Live Visual Audit — ${esc(report.meta.commit)}</h1>
  <div class="meta">Generated ${esc(report.meta.generatedAt)} · Tiers: ${esc(report.meta.tiers.join(', '))} · Themes: ${esc(report.meta.themes.join(', '))} · Sample mismatches: ${report.sampleMismatches.length}</div>

  <h2>Master Canvases (Upload These for Review)</h2>
  <div class="grid">
    ${report.canvases
      .map(
        (c) => `<div class="card">
          <div class="bar"><span>${esc(c.name)}</span><span class="badge">${c.width}×${c.height} · ${c.jpgKB} KB jpg</span></div>
          <a href="${esc(c.jpg)}" target="_blank"><img src="${esc(c.jpg)}" loading="lazy" /></a>
          <div class="bar"><a href="${esc(c.png)}" target="_blank">Lossless PNG (${c.pngKB} KB)</a><a href="${esc(c.jpg)}" target="_blank">JPG (${c.jpgKB} KB)</a></div>
        </div>`,
      )
      .join('')}
  </div>

  ${
    report.sampleMismatches.length
      ? `<h2>sampleProps vs defaultProps Mechanic Mismatches (${report.sampleMismatches.length})</h2>
         <div class="card warn"><div class="issues">${report.sampleMismatches
           .map((m) => `${esc(m.packId)} / ${esc(m.id)} (${esc(m.engine)}): ${esc(m.key)} default="${esc(m.defaultVal)}" vs sample="${esc(m.sampleVal)}"`)
           .join('<br/>')}</div></div>`
      : ''
  }

  <h2>All ${report.meta.totalDnas} Book Visual DNAs (${report.dnas.length} live snapshots)</h2>
  <div class="grid">
    ${report.dnas
      .map(
        (d) => `<div class="card ${d.issues.length ? 'warn' : ''}">
          <div class="bar"><span>${esc(d.name)} · ${esc(d.theme)} (${esc(d.category)})</span><span class="badge">${d.issues.length ? `WARN ${d.issues.length}` : 'OK'}</span></div>
          <a href="${esc(d.file)}" target="_blank"><img src="${esc(d.file)}" loading="lazy" /></a>
          ${d.issues.length ? `<div class="issues">${d.issues.map(esc).join('<br/>')}</div>` : ''}
        </div>`,
      )
      .join('')}
  </div>

  <h2>All Packs &amp; Blueprints (${report.packs.length} live sheets)</h2>
  <div class="grid">
    ${report.packs
      .map(
        (p) => `<div class="card ${p.issues.length ? 'warn' : ''}">
          <div class="bar"><span>${esc(p.title)} (${p.count}) · ${esc(p.theme)}/${esc(p.tier)}</span><span class="badge">${p.issues.length ? `WARN ${p.issues.length}` : 'OK'}</span></div>
          <a href="${esc(p.file)}" target="_blank"><img src="${esc(p.file)}" loading="lazy" /></a>
          ${p.issues.length ? `<div class="issues">${p.issues.map(esc).join('<br/>')}</div>` : ''}
        </div>`,
      )
      .join('')}
  </div>
</body>
</html>`;
  writeFileSync(join(OUT_DIR, 'index.html'), html, 'utf8');
}

/* ============================ MAIN ============================ */
async function main() {
  if (!existsSync(join(ROOT, 'apps/reader/dist/sandbox/index.html'))) {
    console.error('❌ apps/reader/dist/sandbox/index.html missing — run `pnpm build` first.');
    process.exit(1);
  }

  mkdirSync(SNAP_DIR, { recursive: true });
  mkdirSync(CANVAS_DIR, { recursive: true });
  for (const stale of readdirSync(CANVAS_DIR)) {
    if (/\.(png|jpg)$/i.test(stale)) rmSync(join(CANVAS_DIR, stale), { force: true });
  }

  const commit = gitShortHead();
  const dnaReg = await loadDnaRegistry();
  const { taxonomy, allPacks, packs } = await loadAllPacks();
  const allBps = new Map();
  for (const p of allPacks) for (const bp of p.blueprints) allBps.set(bp.id, bp);
  const selectedBpCount = packs.reduce((n, p) => n + p.blueprints.length, 0);

  const sampleMismatches = auditSampleMismatches(packs, taxonomy.variants);
  const report = {
    meta: {
      commit,
      generatedAt: new Date().toISOString(),
      tiers: TIERS,
      themes: THEMES,
      dnaCardCount: DNA_CARD_COUNT,
      totalDnas: dnaReg.ids.length,
      totalBlueprints: allBps.size,
    },
    sampleMismatches,
    dnas: [],
    packs: [],
    writer: [],
    canvases: [],
  };

  console.log(`\n🔎 Live Visual Audit (${commit})`);
  console.log(`   DNAs: ${dnaReg.ids.length} · Packs: ${packs.length} (${allBps.size} blueprints)`);
  console.log(`   Themes: ${THEMES.join(', ')} · Tiers: ${TIERS.join(', ')} · Output: ${OUT_DIR}\n`);

  const { chromium } = loadPlaywright();
  const stopServer = await startPreviewServer(BASE);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] });

  try {
    let dnaTilesByCat = null;
    if (!SKIP_DNAS) {
      console.log(`1/3 Capturing all ${dnaReg.ids.length} Book Visual DNAs...`);
      dnaTilesByCat = await captureAllDnas(browser, dnaReg, allBps, report);
    }

    console.log('\n2/3 Capturing all Packs & Blueprints...');
    const packTiles = await captureAllPacks(browser, packs, report);

    let writerTiles = [];
    if (WITH_WRITER) {
      console.log('\n3/3 Capturing live Writer screens...');
      writerTiles = await captureWriterScreens(browser, report);
    }

    console.log('\n🎨 Composing master <canvas> atlases...');
    const recordCanvases = (baseName, list) => {
      for (const c of list) {
        report.canvases.push({
          name: `${baseName}${c.suffix}`,
          png: relative(OUT_DIR, c.pngPath),
          jpg: relative(OUT_DIR, c.jpgPath),
          ...c,
        });
        console.log(
          `   ✅ ${relative(ROOT, c.jpgPath)} (${c.width}×${c.height}, ${c.jpgKB} KB jpg / ${c.pngKB} KB png)`,
        );
      }
    };
    const dnaIssues = report.dnas.reduce((n, d) => n + d.issues.length, 0);
    if (dnaTilesByCat) {
      const dnaCols = THEMES.length === 2 ? 6 : 4; // 6 cols = 3 Dark+Light DNA pairs per row
      const dnaCanvasName = `01-master-all-${dnaReg.ids.length}-dnas`;
      const c1 = await composeCanvasAtlas(browser, {
        title: `Canvas 01 — All ${dnaReg.ids.length} Book Visual DNAs (${THEMES.join(' + ')})`,
        subtitle: `commit ${commit} · ${DNA_CARD_COUNT} archetypes/DNA · ${report.dnas.length} live renders · ${dnaIssues} DOM warnings`,
        sections: [
          {
            heading: `CORE STUDIO (${dnaReg.categories.core.length} DNAs · Dark & Light)`,
            cols: dnaCols,
            tiles: dnaTilesByCat.core,
          },
          {
            heading: `SPECULATIVE & GENRE (${dnaReg.categories.genre.length} DNAs · Dark & Light)`,
            cols: Math.min(8, dnaCols),
            tiles: dnaTilesByCat.genre,
          },
          {
            heading: `GROUNDED & LITERARY (${dnaReg.categories.grounded.length} DNAs · Dark & Light)`,
            cols: Math.min(8, dnaCols),
            tiles: dnaTilesByCat.grounded,
          },
        ],
        outBase: join(CANVAS_DIR, dnaCanvasName),
      });
      recordCanvases(dnaCanvasName, c1);
    }

    const packIssues = report.packs.reduce((n, p) => n + p.issues.length, 0);
    if (SPLIT_THEMES && THEMES.length > 1) {
      for (const theme of THEMES) {
        const subset = packTiles.filter((t) => t.theme === theme);
        const cx = await composeCanvasAtlas(browser, {
          title: `Canvas 02 (${theme.toUpperCase()}) — All ${selectedBpCount} Blueprints (${TIERS.join(' + ')})`,
          subtitle: `commit ${commit} · ${subset.length} pack sheets · ${sampleMismatches.length} sampleProps mismatches`,
          sections: TIERS.map((tier) => ({
            heading: `${theme.toUpperCase()} · ${tier.toUpperCase()} TIER`,
            cols: 2,
            tiles: subset.filter((t) => t.tier === tier),
          })),
          outBase: join(CANVAS_DIR, `02-master-blueprints-${theme}`),
        });
        recordCanvases(`02-master-blueprints-${theme}`, cx);
      }
    } else {
      const sections = [];
      for (const tier of TIERS) {
        for (const theme of THEMES) {
          const group = packTiles.filter((t) => t.tier === tier && t.theme === theme);
          if (group.length) {
            sections.push({
              heading: `${theme.toUpperCase()} · ${tier.toUpperCase()} TIER (${group.length} packs)`,
              cols: 4,
              tiles: group,
            });
          }
        }
      }
      const bpCanvasName = `02-master-all-${selectedBpCount}-blueprints`;
      const c2 = await composeCanvasAtlas(browser, {
        title: `Canvas 02 — All ${selectedBpCount} Blueprints across ${packs.length} Packs (${THEMES.join(' + ')} · ${TIERS.join(' + ')})`,
        subtitle: `commit ${commit} · ${packTiles.length} live sheets · ${packIssues} DOM warnings · ${sampleMismatches.length} sampleProps mismatches`,
        sections,
        outBase: join(CANVAS_DIR, bpCanvasName),
      });
      recordCanvases(bpCanvasName, c2);
    }

    if (writerTiles.length) {
      const c3 = await composeCanvasAtlas(browser, {
        title: `Canvas 03 — Live Writer UI Screens (${THEMES.join(' + ')})`,
        subtitle: `commit ${commit} · 390×844 mobile viewport · ${writerTiles.length} screens`,
        sections: THEMES.map((theme) => ({
          heading: `WRITER UI · ${theme.toUpperCase()}`,
          cols: 4,
          tiles: writerTiles.filter((t) => t.label.endsWith(theme)),
        })),
        outBase: join(CANVAS_DIR, '03-master-writer-ui'),
      });
      recordCanvases('03-master-writer-ui', c3);
    }

    writeFileSync(join(OUT_DIR, 'report.json'), JSON.stringify(report, null, 2), 'utf8');
    writeLocalGallery(report);

    console.log('\n📦 Audit bundle ready:');
    console.log(`   Master canvases : ${relative(ROOT, CANVAS_DIR)}`);
    console.log(`   Raw snapshots   : ${relative(ROOT, SNAP_DIR)}`);
    console.log(`   Telemetry JSON  : ${relative(ROOT, join(OUT_DIR, 'report.json'))}`);
    console.log(`   Local gallery   : ${relative(ROOT, join(OUT_DIR, 'index.html'))}`);
    console.log(
      `   Summary         : ${dnaIssues + packIssues} DOM warnings, ${sampleMismatches.length} sampleProps mismatches\n`,
    );
  } finally {
    await browser.close();
    stopServer();
  }
}

main().catch((err) => {
  console.error('❌ debug-visual-atlas failed:', err);
  process.exit(1);
});
