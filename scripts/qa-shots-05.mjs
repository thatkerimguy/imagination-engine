// OVERHAUL-05 QA pack (5 PNGs) with automated gates. Needs `pnpm build`, `pnpm build:preview-bundle`,
// `pnpm writer:export` and `node scripts/gimmick-factory/critic.mjs` (Gate 5 sheets) first.
// Usage: node scripts/qa-shots-05.mjs [--shots <dir>]
//   01 / 02 speculative / grounded pack contact sheets (Dark | Light) from Gate 5
//   03 Writer Cue Picker: "100 gimmicks", More genre overflow open | FTS "barometer"
//   04 Gimmick Packs sheet (8 verified packs) | a newly authored grounded cue (foia-memo) in Live Preview
//   05 04B polish: grouped ornament tabs + Dark Academia subtitle | cooled grounded light headers |
//      lifted dark felt dice plaque
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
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
const OUT = at > 0 ? process.argv[at + 1] : 'qa-shots-overhaul05';
const SHEETS = join(OUT, 'sheets');
mkdirSync(OUT, { recursive: true });
const BASE = 'http://localhost:4173/';
const WRITER = 'http://127.0.0.1:8099/';
const fail = (m) => ((process.exitCode = 1), console.error(`❌ ${m}`));
const ok = (m) => console.log(`✅ ${m}`);
const errors = [];

/** Lays PNG buffers side by side at a common height (scratch tab, dark matte). */
async function stitch(browser, bufs, path, height = 900) {
  const tab = await browser.newPage({ deviceScaleFactor: 1 });
  await tab.setViewportSize({ width: 2400, height: height + 32 });
  const imgs = bufs.map(
    (b) => `<img src="data:image/png;base64,${b.toString('base64')}" style="height:${height}px">`,
  );
  await tab.setContent(
    `<body style="margin:0;padding:16px;display:inline-flex;gap:16px;background:#0b0c10">${imgs.join('')}</body>`,
  );
  await tab.waitForTimeout(300);
  const box = await tab.locator('body').boundingBox();
  await tab.screenshot({
    path,
    clip: { x: 0, y: 0, width: Math.ceil(box.width), height: height + 32 },
  });
  await tab.close();
}

const sheet = (name) => readFileSync(join(SHEETS, `${name}.png`));

async function readerPass(browser) {
  await stitch(
    browser,
    [sheet('pack-litrpg-system-dark'), sheet('pack-fantasy-myth-light')],
    join(OUT, '01-contact-sheet-speculative-packs.png'),
    1400,
  );
  await stitch(
    browser,
    [
      sheet('pack-mystery-noir-dark'),
      sheet('pack-literary-academic-light'),
      sheet('pack-historical-epistolary-dark'),
    ],
    join(OUT, '02-contact-sheet-grounded-packs.png'),
    1400,
  );
  ok('01 / 02 contact sheets stitched from Gate 5');
  const stop = await startPreviewServer(BASE);
  const shots = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    for (const [name, theme] of [
      ['grounded', 'light'],
      ['arch', 'dark'],
    ]) {
      await page.goto(`${BASE}sandbox/?sheet=${name}&theme=${theme}&tier=high&dna=noir-rain`);
      await page.locator('body[data-ready]').waitFor({ timeout: 90000 });
      await page.waitForTimeout(1500);
      shots.push(await page.screenshot({ fullPage: true }));
    }
    const felt = await page.evaluate(() => {
      const n = document.querySelector('[data-plaque=felt]');
      return n ? getComputedStyle(n).borderTopColor : '';
    });
    if (felt) ok(`dark felt plaque hairline border ${felt}`);
    else fail('no felt plaque on the arch sheet');
    await page.close();
  } finally {
    stop();
  }
  return shots;
}

async function writerPass(browser, readerShots) {
  const server = serveSpa(resolve(import.meta.dirname, '../apps/writer/dist-web'), 8099);
  const page = await browser.newPage({
    viewport: { width: 360, height: 800 },
    deviceScaleFactor: 2,
    hasTouch: true,
    colorScheme: 'dark',
  });
  const tid = (id) => page.getByTestId(id);
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  try {
    await skipOnboarding(page);
    // 03: Cue Picker with 100 gimmicks, the More overflow, FTS barometer.
    await page.goto(`${WRITER}novel/vertical-slice/chapter/s01/ch01`);
    const last = page.locator('textarea[data-testid^="prose-text-"]').last();
    await last.waitFor({ timeout: 20000 });
    await last.scrollIntoViewIfNeeded();
    await last.click();
    await tid('tool-addGimmick').click();
    await tid('catalog-sheet').waitFor({ timeout: 10000 });
    await page.getByText('100 gimmicks').waitFor({ timeout: 15000 });
    ok('Cue Picker shows "100 gimmicks"');
    await tid('catalog-chip-more').click();
    await tid('catalog-more-genres').waitFor({ timeout: 3000 });
    const over = await page.evaluate(
      () => document.scrollingElement.scrollWidth - window.innerWidth,
    );
    if (over <= 0) ok('More genre overflow open, 0 px page overflow at 360 dp');
    else fail(`Cue Picker overflow ${over}px`);
    const more = await page.screenshot();
    await tid('catalog-chip-more').click();
    await tid('catalog-search').fill('barometer');
    await page.waitForTimeout(600);
    const hits = await page.locator('[data-testid^="blueprint-card-"]').count();
    if (hits >= 1) ok(`FTS "barometer" → ${hits} hit(s)`);
    else fail('FTS "barometer" found nothing');
    const search = await page.screenshot();
    await stitch(
      browser,
      [more, search],
      join(OUT, '03-writer-100-catalog-and-more-genres.png'),
      1600,
    );

    // 04: Gimmick Packs sheet, then insert foia-memo and see it in Live Preview.
    await tid('catalog-packs').click();
    await tid('packs-sheet').waitFor({ timeout: 10000 });
    await page.getByText('8 packs · 100 gimmicks').waitFor({ timeout: 10000 });
    const verified = await page.getByText('Verified', { exact: true }).count();
    if (verified === 8) ok('Gimmick Packs: 8 packs, 8 Ed25519 Verified badges');
    else fail(`Gimmick Packs verified badges: ${verified}`);
    const packs = await page.screenshot();
    await tid('packs-close').click();
    await tid('catalog-search').fill('foia');
    await page.waitForTimeout(600);
    await tid('blueprint-card-foia-memo').click();
    await tid('blueprint-form').waitFor({ timeout: 10000 });
    await tid('cue-sheet-done')
      .click()
      .catch(() => page.keyboard.press('Escape'));
    await page.waitForTimeout(1500);
    await tid('preview-button').click();
    await tid('preview-screen').waitFor({ timeout: 20000 });
    const frame = page.frameLocator('iframe[title="Reader preview"]');
    await frame.getByRole('button', { name: 'Silent' }).click({ timeout: 15000 });
    const card = frame.locator('[data-blueprint="foia-memo"]').first();
    for (let i = 0; i < 40 && !(await card.count()); i++) {
      await frame.locator('body').evaluate(() => window.scrollBy(0, 700));
      await page.waitForTimeout(250);
    }
    await card.waitFor({ timeout: 20000 });
    await card.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(1500);
    ok('foia-memo cue renders in Live Preview from the signed pack');
    const preview = await page.screenshot();
    await stitch(
      browser,
      [packs, preview],
      join(OUT, '04-writer-packs-manager-verified.png'),
      1600,
    );

    // 05: grouped ornament picker + untruncated Dark Academia subtitle.
    await page.goto(`${WRITER}novel/vertical-slice/visual-dna`);
    await tid('dna-studio').waitFor({ timeout: 15000 });
    await tid('dna-cat-genre').click();
    await page.waitForTimeout(300);
    const sub = page.getByText('Candlelit stone & archival plates');
    await sub.scrollIntoViewIfNeeded();
    const clipped = await sub.evaluate(
      (n) => n.scrollHeight > n.clientHeight + 1 || n.scrollWidth > n.clientWidth + 1,
    );
    if (!clipped) ok('Dark Academia subtitle untruncated');
    else fail('Dark Academia subtitle still truncated');
    const presets = await page.screenshot();
    const picker = tid('dna-ornament-picker');
    await picker.scrollIntoViewIfNeeded();
    await tid('dna-orn-tab-grounded').click();
    await page.waitForTimeout(300);
    const chips = await page.locator('[data-testid^="dna-grammar-"]').count();
    if (chips === 8) ok('Ornament picker: 3 tabs, 8 chips on the Grounded tab');
    else fail(`Ornament picker chips ${chips}`);
    await picker.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    const tabs = await page.screenshot();
    await stitch(
      browser,
      [presets, tabs, ...readerShots],
      join(OUT, '05-04b-polish-verified.png'),
      1600,
    );
  } finally {
    await page.close();
    server.closeAllConnections();
    server.close();
  }
}

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] });
try {
  const readerShots = await readerPass(browser);
  await writerPass(browser, readerShots);
} catch (err) {
  fail(String(err).split('\n').slice(0, 4).join(' | '));
} finally {
  await browser.close();
}
if (errors.length) fail(`page errors:\n  ${[...new Set(errors)].join('\n  ')}`);
else ok('zero page / console errors');
process.exit(process.exitCode ?? 0);
