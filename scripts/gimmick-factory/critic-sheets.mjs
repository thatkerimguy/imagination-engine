// Gate 5 of the Quality Critic: batched 20-up Playwright renders of every pack at 360 px cells in
// Dark AND Light, through the reader sandbox `?sheet=pack` route (pack injected at runtime, so no
// blueprint enters a reader chunk). Needs `pnpm build` first. Per card it asserts 0 console /
// page errors, 0 horizontal overflow and a non-collapsed height >= 36 px, and writes one contact
// sheet per pack and theme to qa-shots-overhaul05/sheets/<packId>-<theme>.png.
import { existsSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { loadPackDrafts, ROOT } from './load-sources.mjs';

const BASE = 'http://localhost:4173/';
export const SHEETS_DIR = join(ROOT, 'qa-shots-overhaul05', 'sheets');
const PER_PAGE = 20;
const THEMES = ['dark', 'light'];
/** margin-note is an inline footnote anchor by design (one text line); every other card >= 36. */
const minHeight = (engine) => (engine === 'margin-note' ? 20 : 36);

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
      return {
        id: slot.dataset.sheetSlot,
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
            (c) => c.scroll > c.client + 1 || c.spill || c.height < minHeight(c.engine),
          );
          renders += cards.length;
          for (const c of failed) {
            bad++;
            console.error(
              `❌ G5 ${d.spec.packId}/${theme} ${c.id}: scroll ${c.scroll}/${c.client}, spill ${c.spill}, h ${Math.round(c.height)}`,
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
  console.log(`Gate 5: ${renders} renders at 360 px (dark + light), ${bad} problem(s)`);
  return bad;
}
