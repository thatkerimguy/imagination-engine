// Gate 5 of the Quality Critic: batched 20-up Playwright renders of every pack at 360 px cells in
// Dark AND Light, through the reader sandbox `?sheet=pack` route (pack injected at runtime, so no
// blueprint enters a reader chunk). Needs `pnpm build` first. Per card it asserts 0 console /
// page errors, 0 horizontal overflow and a non-collapsed height >= 36 px, plus three DOM-geometry
// rules (05A): no artifact-doc stamp overlapping its heading / ref / meta, text-alchemy redaction
// bars truly inline (never giant blocks), and the audio-bed status on a single line. Writes one
// contact sheet per pack and theme to qa-shots-overhaul05/sheets/<packId>-<theme>.png.
import { existsSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { loadPackDrafts, ROOT } from './load-sources.mjs';

const BASE = 'http://localhost:4173/';
export const SHEETS_DIR = join(ROOT, 'qa-shots-overhaul05', 'sheets');
const PER_PAGE = 20;
const THEMES = ['dark', 'light'];
/** margin-note is an inline footnote anchor (one text line, 20); bespoke-3d objects need room (110); others 36. */
const minHeight = (engine) => (engine === 'margin-note' ? 20 : engine === 'bespoke-3d' ? 110 : 36);

/** Per-card facts, measured in the page. */
const measure = (page) =>
  page.evaluate(() =>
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
      const geo = [];
      const overlap = (a, b) =>
        a.left < b.right - 1 &&
        a.right > b.left + 1 &&
        a.top < b.bottom - 1 &&
        a.bottom > b.top + 1;
      // (a) artifact-doc stamp vs heading / ref / meta.
      const stamp = card.querySelector('.kn-e-artifact-doc__stamp');
      if (stamp && stamp.getBoundingClientRect().width > 0) {
        const sr = stamp.getBoundingClientRect();
        for (const sel of ['__heading', '__ref', '__meta']) {
          const t = card.querySelector(`.kn-e-artifact-doc${sel}`);
          const tr = t?.getBoundingClientRect();
          if (tr && tr.width > 0 && overlap(sr, tr)) geo.push(`stamp overlaps ${sel}`);
        }
      }
      // (b) text-alchemy redaction bars: display inline (not a button box) and never a giant block.
      for (const bar of card.querySelectorAll('.kn-e-text-alchemy__bar')) {
        const cs = getComputedStyle(bar);
        const lh = parseFloat(cs.lineHeight) || 22;
        const h = bar.getBoundingClientRect().height;
        if (cs.display !== 'inline' || bar.tagName === 'BUTTON') {
          geo.push(`redaction bar ${bar.tagName.toLowerCase()} display=${cs.display}`);
        }
        if (h > lh * 2.5) geo.push(`redaction bar too tall (${Math.round(h)}px)`);
      }
      // (c) audio-bed status ("sound off" / "crossfade 4 s") on one line.
      const st = card.querySelector('.kn-e-audio-bed__status');
      if (st && st.textContent) {
        const lh = parseFloat(getComputedStyle(st).lineHeight) || 18;
        const h = st.getBoundingClientRect().height;
        if (h > lh * 1.45) geo.push(`audio status wrapped (${Math.round(h)}px)`);
      }
      const geoTargets = card.querySelectorAll(
        '.kn-e-artifact-doc__stamp,.kn-e-text-alchemy__bar,.kn-e-audio-bed__status',
      ).length;
      return {
        id: slot.dataset.sheetSlot,
        geo,
        geoTargets,
        scroll: card.scrollWidth,
        client: card.clientWidth,
        engine: card.dataset?.engine ?? '',
        height: card.getBoundingClientRect().height,
        spill,
      };
    }),
  );

/** Local install first, then the global one (`npm i -g playwright`, as smoke.mjs documents). */
function loadPlaywright() {
  const req = createRequire(import.meta.url);
  try {
    return req('playwright');
  } catch {
    const globalRoot = execSync('npm root -g', { encoding: 'utf8' }).trim();
    return createRequire(join(globalRoot, 'noop.js'))('playwright');
  }
}

export async function runSheets({ only, outDir = SHEETS_DIR } = {}) {
  if (!existsSync(join(ROOT, 'apps', 'reader', 'dist', 'sandbox', 'index.html'))) {
    console.error('❌ Gate 5: apps/reader/dist missing — run `pnpm build` first');
    return 1;
  }
  const { chromium } = loadPlaywright();
  const { startPreviewServer } = await import('../smoke-server.mjs');
  mkdirSync(outDir, { recursive: true });
  const drafts = await loadPackDrafts({ only });
  const stop = await startPreviewServer(BASE);
  const browser = await chromium.launch();
  let bad = 0;
  let renders = 0;
  let geoChecked = 0;
  try {
    const page = await browser.newPage({ viewport: { width: 1560, height: 900 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.goto(`${BASE}sandbox/?sheet=pack&tier=high`);
    await page.locator('body[data-sheet-host]').waitFor({ timeout: 30000 });
    for (const d of drafts) {
      const all = d.payload.blueprints;
      const pages = Math.ceil(all.length / PER_PAGE);
      for (const theme of THEMES) {
        for (let i = 0; i < pages; i++) {
          errors.length = 0;
          const sheet = {
            packId: d.spec.packId,
            title: d.spec.title,
            page: i,
            pages,
            blueprints: all.slice(i * PER_PAGE, (i + 1) * PER_PAGE),
          };
          await page.evaluate(
            ([s, dna, t]) => window.__knLoadPackSheet(s, dna, t),
            [sheet, d.spec.dna, theme],
          );
          await page.locator('body[data-ready]').waitFor({ timeout: 90000 });
          await page.waitForTimeout(1200);
          const cards = await measure(page);
          const failed = cards.filter(
            (c) =>
              c.scroll > c.client + 1 ||
              c.spill ||
              c.height < minHeight(c.engine) ||
              c.geo.length > 0,
          );
          renders += cards.length;
          geoChecked += cards.filter((c) => c.geoTargets > 0).length;
          for (const c of failed) {
            bad++;
            console.error(
              `❌ G5 ${d.spec.packId}/${theme} ${c.id}: scroll ${c.scroll}/${c.client}, spill ${c.spill}, h ${Math.round(c.height)}${c.geo.length ? `, ${c.geo.join('; ')}` : ''}`,
            );
          }
          for (const e of errors) {
            bad++;
            console.error(`❌ G5 ${d.spec.packId}/${theme} console: ${e.slice(0, 200)}`);
          }
          const suffix = pages > 1 ? `-p${i + 1}` : '';
          await page.screenshot({
            path: join(outDir, `${d.spec.packId}-${theme}${suffix}.png`),
            fullPage: true,
          });
          if (!failed.length && !errors.length) {
            console.log(
              `✅ G5 ${d.spec.packId}/${theme}: ${cards.length} cards, 0 overflow, 0 errors`,
            );
          }
        }
      }
    }
  } finally {
    await browser.close();
    stop();
  }
  console.log(
    `Gate 5: ${renders} renders at 360 px (dark + light), ${geoChecked} with stamp / redaction / audio geometry checks, ${bad} problem(s)`,
  );
  return bad;
}
