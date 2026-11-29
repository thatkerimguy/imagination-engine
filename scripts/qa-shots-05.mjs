// OVERHAUL-05/05A QA pack (5 uncropped PNGs) + gates. Needs `pnpm build`, `pnpm build:preview-bundle`,
// `pnpm writer:export` and `pnpm factory:critic` (Gate 5 sheets). Usage: node scripts/qa-shots-05.mjs
// [--shots <dir>]. 01/02 pack contact sheets · 03 Cue Picker More grid | FTS · 04 Packs | foia-memo
// preview · 05 DNA Studio preview + presets | ornament tabs | grounded light headers | felt plaque
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { dnaTruncationGate, shotAround, stitch } from './lib/qa-stitch.mjs';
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
    // Panel 3: cooled grounded light headers, both DNA rows (Literary Folio + Domestic Tension).
    await page.setViewportSize({ width: 1600, height: 1750 });
    await page.goto(`${BASE}sandbox/?sheet=grounded&theme=light&tier=high&dna=noir-rain`);
    await page.locator('body[data-ready]').waitFor({ timeout: 90000 });
    await page.waitForTimeout(1500);
    shots.push(await page.screenshot());
    await page.setViewportSize({ width: 1600, height: 900 });
    // Panel 4: lifted dark felt dice plaque, cropped around the plaque.
    await page.goto(`${BASE}sandbox/?sheet=arch&theme=dark&tier=high&dna=noir-rain`);
    await page.locator('body[data-ready]').waitFor({ timeout: 90000 });
    await page.waitForTimeout(1500);
    const plaque = page.locator('[data-plaque=felt]').first();
    const felt = (await plaque.count())
      ? await plaque.evaluate((n) => getComputedStyle(n).borderTopColor)
      : '';
    if (felt) ok(`dark felt plaque hairline border ${felt}`);
    else fail('no felt plaque on the arch sheet');
    shots.push(felt ? await shotAround(page, plaque, 40) : await page.screenshot());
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
    const sheetBox = await tid('catalog-sheet').boundingBox();
    const inside = async (id) => {
      const b = await tid(id).boundingBox();
      return b && b.x >= sheetBox.x - 0.5 && b.x + b.width <= sheetBox.x + sheetBox.width + 0.5;
    };
    const fixed = ['catalog-chip-all', 'catalog-chip-favorites', 'catalog-chip-more'];
    const clippedChips = [];
    for (const id of fixed) if (!(await inside(id))) clippedChips.push(id);
    if (!clippedChips.length)
      ok('All, Favorites and More (N) fully inside the sheet, 0 px clipped');
    else fail(`Cue Picker chips clipped: ${clippedChips.join(', ')}`);
    await tid('catalog-chip-more').click();
    await tid('catalog-more-genres').waitFor({ timeout: 3000 });
    const genreIds = await page
      .locator('[data-testid^="catalog-chip-"]')
      .evaluateAll((ns) => ns.map((n) => n.dataset.testid));
    const clippedOpen = [];
    for (const id of genreIds) if (!(await inside(id))) clippedOpen.push(id);
    if (!clippedOpen.length) ok(`expanded genre grid: ${genreIds.length} chips, 0 clipped`);
    else fail(`expanded genre chips clipped: ${clippedOpen.join(', ')}`);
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

    // 05: untruncated LIVE BOOK PREVIEW + preset subtitles (all 3 tabs, 390 dp), ornament tabs.
    await page.setViewportSize({ width: 390, height: 1100 });
    await page.goto(`${WRITER}novel/vertical-slice/visual-dna`);
    await tid('dna-studio').waitFor({ timeout: 15000 });
    await dnaTruncationGate(page, ok, fail);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    const studioTop = await tid('dna-studio').boundingBox();
    const academia = await tid('dna-archetype-dark-academia').boundingBox();
    const presets = await page.screenshot({
      fullPage: true,
      clip: {
        x: 0,
        y: 0,
        width: 390,
        height: Math.max(800, Math.ceil(academia.y + academia.height - studioTop.y + 80)),
      },
    });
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
