// OVERHAUL-06A RC polish proof. Needs `pnpm build` (reader dist) and `pnpm writer:export`.
// Usage: node scripts/qa-shots-06a.mjs [--shots <dir>]   (default qa-shots-overhaul06a/)
//   01-rc-polish-verified.png, 4 uncropped panels:
//   (a) Cue Picker: "barometer" typed inside Documents & Seals -> "Search all gimmicks" header
//   (b) Türkçe empty Note: Adsız not + Boş bir sayfa + KAR. / KELİME / CÜMLE ribbon, 0 px overflow
//   (c) Español empty Note: Nota sin título + Una página en blanco + CAR. / PAL. ribbon
//   (d) Centred bounty + tarot frame-hud cards: no left rail, no dot under the ◆
// Gates: header flips and clearing returns to the same sub-page, 0 px page + ribbon overflow at
// 360 dp in tr/es, frame-hud lines have no border-left, foia-memo stamp tab is tinted, 0 errors.
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { stitch } from './lib/qa-stitch.mjs';
import { serveSpa } from './lib/spa-server.mjs';
import { skipOnboarding } from './lib/writer-fixtures.mjs';
import { startPreviewServer } from './smoke-server.mjs';

const req = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = req('playwright'));
} catch {
  const { execSync } = await import('node:child_process');
  const root = execSync('npm root -g', { encoding: 'utf8' }).trim();
  ({ chromium } = createRequire(join(root, 'noop.js'))('playwright'));
}
const at = process.argv.indexOf('--shots');
const OUT = at > 0 ? process.argv[at + 1] : 'qa-shots-overhaul06a';
mkdirSync(OUT, { recursive: true });
const WRITER = 'http://127.0.0.1:8099/';
const READER = 'http://localhost:4173/';
const DIST = resolve(import.meta.dirname, 'gimmick-factory/dist');
const fail = (m) => ((process.exitCode = 1), console.error(`❌ ${m}`));
const ok = (m) => console.log(`✅ ${m}`);
const check = (cond, m) => (cond ? ok(m) : fail(m));
const errors = [];
const NOTE = 'ov06a-blank-note';

async function mobilePage(browser, width, height, colorScheme) {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 2,
    hasTouch: true,
    colorScheme,
  });
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return page;
}

async function pickerPanel(browser) {
  const page = await mobilePage(browser, 390, 860, 'dark');
  const tid = (id) => page.getByTestId(id);
  await skipOnboarding(page);
  await page.goto(`${WRITER}novel/vertical-slice/chapter/s01/ch01`);
  const last = page.locator('textarea[data-testid^="prose-text-"]').last();
  await last.waitFor({ timeout: 20000 });
  await last.scrollIntoViewIfNeeded();
  await last.click();
  const t0 = Date.now();
  await tid('tool-addGimmick').click();
  await tid('catalog-hub').waitFor({ timeout: 15000 });
  ok(`Insert Cue → hub in ${Date.now() - t0} ms (catalog pre-warmed after boot)`);
  await tid('catalog-family-card-documents').click();
  await tid('catalog-page-family').waitFor({ timeout: 5000 });
  const title = () => tid('catalog-title').innerText();
  check((await title()) === 'Documents & Seals', `sub-page title "${await title()}"`);
  await tid('catalog-search').fill('barometer');
  await page.getByText('Aneroid Barometer').first().waitFor({ timeout: 5000 });
  check((await title()) === 'Search all gimmicks', `searching header "${await title()}"`);
  const shot = await page.screenshot();
  await tid('catalog-search-clear').click();
  await tid('catalog-page-family').waitFor({ timeout: 3000 });
  check((await title()) === 'Documents & Seals', 'clear × returns to Documents & Seals');
  await tid('catalog-search').fill('barometer');
  await page.getByText('Aneroid Barometer').first().waitFor({ timeout: 5000 });
  await tid('catalog-back').click();
  await tid('catalog-page-family').waitFor({ timeout: 3000 });
  check((await title()) === 'Documents & Seals', '← while searching clears and stays on sub-page');
  await page.close();
  return shot;
}

const seedBlankNote = (page, id) =>
  page.evaluate(async (noteId) => {
    const now = new Date().toISOString();
    const node = {
      ...{ id: noteId, kind: 'note', parentId: null, bookId: null, title: '', subtitle: null },
      ...{ position: 0, workspaceMode: null, coverAssetId: null, locked: false, deletedAt: null },
      ...{ wordCount: 0, createdAt: now, updatedAt: now, metaJson: null },
    };
    const body = { nodeId: noteId, blocksJson: '[]', plainText: '', updatedAt: now };
    await globalThis.__knWriterDb.putNodes([{ node, body, links: [] }]);
  }, id);

const EXPECT = {
  tr: { untitled: 'Adsız not', blank: 'Boş bir sayfa', labels: ['KAR.', 'KELİME', 'CÜMLE'] },
  es: { untitled: 'Nota sin título', blank: 'Una página en blanco', labels: ['CAR.', 'PAL.'] },
};

async function notePanels(browser) {
  const page = await mobilePage(browser, 360, 800, 'light');
  const tid = (id) => page.getByTestId(id);
  await skipOnboarding(page);
  await page.goto(`${WRITER}settings`);
  await page.waitForFunction(() => '__knWriterDb' in globalThis, null, { timeout: 20000 });
  await seedBlankNote(page, NOTE);
  const shots = [];
  for (const lang of ['tr', 'es']) {
    const want = EXPECT[lang];
    await page.goto(`${WRITER}settings`);
    await tid(`settings-language-${lang}`).click({ timeout: 15000 });
    await page.goto(`${WRITER}folders/note/${NOTE}`);
    await tid('metrics-ribbon').waitFor({ timeout: 15000 });
    await page.waitForTimeout(400);
    const ph = await tid('note-title').getAttribute('placeholder');
    check(ph === want.untitled, `${lang}: title placeholder "${ph}"`);
    const blank = await page.getByText(want.blank).count();
    check(blank > 0, `${lang}: empty state "${want.blank}"`);
    const ribbon = await tid('metrics-ribbon').innerText();
    const missing = want.labels.filter((l) => !ribbon.includes(l));
    check(!missing.length, `${lang}: ribbon ${want.labels.join(' / ')} (missing: ${missing})`);
    const geo = await page.evaluate(() => {
      const r = document.querySelector('[data-testid="metrics-ribbon"]');
      const cols = [...r.querySelectorAll('[data-testid^="metric-"]')];
      // The strip is a horizontal ScrollView whose trailing 20 pt clearance pad always counts in
      // scrollWidth (en too), so gate what matters: no label/value past the strip's viewport.
      let view = cols[0].parentElement;
      while (view && view.scrollWidth <= view.clientWidth) view = view.parentElement;
      const edge = (view ?? r).getBoundingClientRect().right;
      const sep = r.querySelector('[data-testid="metrics-customize"]').getBoundingClientRect().left;
      const right = Math.max(...cols.map((n) => n.getBoundingClientRect().right));
      const page = document.scrollingElement.scrollWidth - window.innerWidth;
      const over = Math.max(0, Math.ceil(right - Math.min(edge, sep)));
      return { over, page, cols: cols.length, slack: Math.floor(Math.min(edge, sep) - right) };
    });
    check(
      geo.page <= 0 && geo.over <= 0,
      `${lang}: 360 dp ribbon ${geo.cols} cols, page ${geo.page} px / column ${geo.over} px overflow (${geo.slack} px to spare)`,
    );
    shots.push(await page.screenshot());
  }
  await page.goto(`${WRITER}settings`);
  await tid('settings-language-system').click();
  await page.close();
  return shots;
}

const pack = (id) => JSON.parse(readFileSync(join(DIST, `${id}.knpack.json`), 'utf8'));

async function loadSheet(page, packId, ids, dna, theme) {
  await page.goto(`${READER}sandbox/?sheet=pack&tier=high`);
  await page.locator('body[data-sheet-host]').waitFor({ timeout: 30000 });
  const blueprints = pack(packId).blueprints.filter((b) => ids.includes(b.id));
  const sheet = { packId, title: '06A', blueprints };
  await page.evaluate(([s, d, t]) => window.__knLoadPackSheet(s, d, t), [sheet, dna, theme]);
  await page.locator('body[data-ready]').waitFor({ timeout: 90000 });
  await page.waitForTimeout(1200);
}

async function hudPanel(browser) {
  const stop = await startPreviewServer(READER);
  try {
    const page = await browser.newPage({
      viewport: { width: 1560, height: 900 },
      colorScheme: 'dark',
    });
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    const ids = ['dungeon-loot-reveal', 'class-title-unlock'];
    await loadSheet(page, 'pack-litrpg-system', ids, 'holographic-system', 'dark');
    const geo = await page.evaluate(() =>
      [...document.querySelectorAll('.kn-e-frame-hud')].map((card) => ({
        layout: card.dataset.layout,
        rail: [...card.querySelectorAll('.kn-e-frame-hud__line')].some(
          (l) => parseFloat(getComputedStyle(l).borderLeftWidth) > 0,
        ),
        hairlines: [...card.querySelectorAll('.kn-e-frame-hud__line')]
          .slice(1)
          .every((l) => parseFloat(getComputedStyle(l).borderTopWidth) >= 1),
        dot: [...card.querySelectorAll('.kn-status-dot')].some((d) => d.offsetParent !== null),
      })),
    );
    for (const g of geo)
      check(
        !g.rail && g.hairlines && !g.dot,
        `${g.layout}: rail ${g.rail}, hairline dividers ${g.hairlines}, dot under ◆ ${g.dot}`,
      );
    check(geo.length === 2, `bounty + tarot cards mounted (${geo.length})`);
    const grid = page.locator('.sb-grid');
    const box = await grid.boundingBox();
    const cells = await page
      .locator('.sb-cell')
      .evaluateAll((ns) => Math.max(...ns.map((n) => n.getBoundingClientRect().right)));
    const shot = await page.screenshot({
      clip: {
        x: 0,
        y: 0,
        width: Math.ceil(cells + 16),
        height: Math.ceil(box.y + box.height + 16),
      },
    });
    await loadSheet(page, 'pack-mystery-noir', ['foia-memo'], 'broadsheet-press', 'light');
    const tab = await page.evaluate(() => {
      const n = document.querySelector('.kn-e-orn-tab');
      return n && { fill: n.getAttribute('fill'), opacity: getComputedStyle(n).opacity };
    });
    check(
      tab?.fill === 'currentColor' && Number(tab.opacity) === 0.55,
      `foia-memo light dossier-stamp tab tinted (${JSON.stringify(tab)})`,
    );
    await page.close();
    return shot;
  } finally {
    stop();
  }
}

const server = serveSpa(resolve(import.meta.dirname, '../apps/writer/dist-web'), 8099);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] });
try {
  const a = await pickerPanel(browser);
  const [b, c] = await notePanels(browser);
  const d = await hudPanel(browser);
  await stitch(browser, [a, b, c, d], join(OUT, '01-rc-polish-verified.png'), 1600);
  ok(`${OUT}/01-rc-polish-verified.png stitched (4 panels, uncropped)`);
} catch (err) {
  fail(String(err).split('\n').slice(0, 4).join(' | '));
} finally {
  await browser.close();
  server.closeAllConnections();
  server.close();
}
if (errors.length) fail(`page errors:\n  ${[...new Set(errors)].join('\n  ')}`);
else ok('zero page / console errors');
process.exit(process.exitCode ?? 0);
