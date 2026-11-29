// OVERHAUL-06 web QA pack + gates. Needs `pnpm build:preview-bundle` and `pnpm writer:export`.
// Usage: node scripts/qa-shots-06.mjs [--shots <dir>]   (default qa-shots-overhaul06/)
//   01 Cue Picker: Hub (Speculative) | Grounded toggle | Mystery & Noir sub-page | FTS "barometer"
//   02 Türkçe + Español Help body paragraphs and NoteTopBar (0 px overflow)
// Gates: hub tiles inside the sheet, ≥48 dp targets, 0 px overflow in en/tr/es at 360 dp, family
// sub-filter narrows, Back returns to the hub, no English Help body left in tr/es, 0 page errors.
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { stitch } from './lib/qa-stitch.mjs';
import { serveSpa } from './lib/spa-server.mjs';
import { seedNote, skipOnboarding } from './lib/writer-fixtures.mjs';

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
const OUT = at > 0 ? process.argv[at + 1] : 'qa-shots-overhaul06';
mkdirSync(OUT, { recursive: true });
const WRITER = 'http://127.0.0.1:8099/';
const fail = (m) => ((process.exitCode = 1), console.error(`❌ ${m}`));
const ok = (m) => console.log(`✅ ${m}`);
const errors = [];
const helpSrc = (loc) =>
  import(
    pathToFileURL(resolve(import.meta.dirname, `../apps/writer/src/i18n/${loc}-help.ts`)).href
  );
const { enHelp } = await helpSrc('en');
const NOTE = 'ov06-fog-note';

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

function helpers(page) {
  const tid = (id) => page.getByTestId(id);
  const overflow = () =>
    page.evaluate(() => document.scrollingElement.scrollWidth - window.innerWidth);
  // IconBtn draws a 44 dp box and grows it to 48 dp with hitSlopFor (invisible to the DOM).
  const SLOP = /^catalog-(close|back|search-clear)$/;
  const small = async (sel) =>
    page.locator(sel).evaluateAll(
      (ns, slop) =>
        ns
          .filter((n) => n.offsetParent !== null)
          .map((n) => ({ id: n.dataset.testid, r: n.getBoundingClientRect() }))
          .filter(({ id, r }) => {
            const min = new RegExp(slop).test(id) ? 43.5 : 47.5;
            return r.height < min || r.width < min;
          })
          .map(({ id, r }) => `${id} ${Math.round(r.width)}x${Math.round(r.height)}`),
      SLOP.source,
    );
  return { tid, overflow, small };
}

async function openPicker(page, tid) {
  await page.goto(`${WRITER}novel/vertical-slice/chapter/s01/ch01`);
  const last = page.locator('textarea[data-testid^="prose-text-"]').last();
  await last.waitFor({ timeout: 20000 });
  await last.scrollIntoViewIfNeeded();
  await last.click();
  await tid('tool-addGimmick').click();
  await tid('catalog-hub').waitFor({ timeout: 15000 });
  await page.waitForTimeout(500);
}

async function hubGates(page, h, lang) {
  const sheet = await h.tid('catalog-sheet').boundingBox();
  const ids = await page
    .locator(
      '[data-testid^="catalog-genre-card-"], [data-testid^="catalog-family-card-"], [data-testid^="catalog-hub-"]',
    )
    .evaluateAll((ns) => ns.map((n) => n.dataset.testid));
  const clipped = [];
  for (const id of ids) {
    const b = await h.tid(id).first().boundingBox();
    if (b && (b.x < sheet.x - 0.5 || b.x + b.width > sheet.x + sheet.width + 0.5)) clipped.push(id);
  }
  const over = await h.overflow();
  if (!clipped.length && over <= 0)
    ok(`${lang}: hub ${ids.length} tiles inside sheet, 0 px overflow`);
  else fail(`${lang}: hub clipped [${clipped.join(', ')}], overflow ${over}px`);
  const tiny = await h.small(
    '[data-testid^="catalog-genre-card-"], [data-testid^="catalog-family-card-"], [data-testid="catalog-hub-all"], [data-testid="catalog-hub-packs"], [data-testid="catalog-hub-favorites"], [data-testid="catalog-hub-recent"], [data-testid="catalog-close"]',
  );
  if (!tiny.length) ok(`${lang}: every hub target ≥ 48 dp`);
  else fail(`${lang}: targets under 48 dp: ${tiny.join(', ')}`);
}

async function pickerPass(browser) {
  const page = await mobilePage(browser, 390, 860, 'dark');
  const h = helpers(page);
  const { tid } = h;
  await skipOnboarding(page);
  await openPicker(page, tid);
  const cards = await page.locator('[data-testid^="catalog-family-card-"]').count();
  if (cards === 6) ok('hub: 6 Effect Family cards');
  else fail(`hub family cards ${cards}`);
  await hubGates(page, h, 'en');
  const hub = await page.screenshot();
  await tid('catalog-hub-category-grounded').click();
  await tid('catalog-genre-card-mystery').waitFor({ timeout: 3000 });
  ok('Grounded segment shows the grounded genre cards');
  const grounded = await page.screenshot();
  await tid('catalog-genre-card-mystery').click();
  await tid('catalog-page-genre').waitFor({ timeout: 5000 });
  await page.getByText('12 gimmicks').first().waitFor({ timeout: 5000 });
  await tid('blueprint-card-foia-memo').waitFor({ timeout: 5000 });
  ok('Mystery & Noir page: 12 gimmicks, foia-memo listed');
  const tinyPage = await h.small(
    '[data-testid="catalog-back"], [data-testid^="catalog-subfilter-"], [data-testid^="blueprint-fav-"]',
  );
  if (!tinyPage.length) ok('sub-page Back / sub-filter / star targets ≥ 48 dp');
  else fail(`sub-page targets under 48 dp: ${tinyPage.slice(0, 6).join(', ')}`);
  const genre = await page.screenshot();
  await tid('catalog-back').click();
  await tid('catalog-hub').waitFor({ timeout: 3000 });
  ok('Back returns to the hub');
  await tid('catalog-family-card-documents').click();
  await tid('catalog-page-family').waitFor({ timeout: 5000 });
  const rows = async () => {
    await page.waitForTimeout(400);
    const txt = await tid('catalog-sheet')
      .getByText(/^\d+ gimmicks$/)
      .first()
      .innerText();
    return Number(txt.split(' ')[0]);
  };
  const all = await rows();
  await tid('catalog-subfilter-grounded').click();
  const gr = await rows();
  await tid('catalog-subfilter-speculative').click();
  const sp = await rows();
  if (all > 0 && gr > 0 && sp > 0 && gr + sp === all)
    ok(`Documents & Seals: All ${all} | Grounded ${gr} | Speculative ${sp}`);
  else fail(`family sub-filter counts all ${all} grounded ${gr} speculative ${sp}`);
  await tid('catalog-search').fill('barometer');
  await tid('catalog-search-results').waitFor({ timeout: 5000 });
  await page.getByText('Aneroid Barometer').first().waitFor({ timeout: 5000 });
  ok('FTS "barometer" → Aneroid Barometer');
  const head = await tid('catalog-title').innerText();
  if (head === 'Search all gimmicks') ok('sub-page search header: "Search all gimmicks"');
  else fail(`sub-page search header "${head}"`);
  const search = await page.screenshot();
  await tid('catalog-search-clear').click();
  await tid('catalog-page-family').waitFor({ timeout: 3000 });
  ok('clearing search returns to the same sub-page');
  await stitch(
    browser,
    [hub, grounded, genre, search],
    join(OUT, '01-cue-picker-hub-and-subpages.png'),
    1720,
  );
  for (const lang of ['tr', 'es']) {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(`${WRITER}settings`);
    await tid(`settings-language-${lang}`).click({ timeout: 15000 });
    await openPicker(page, tid);
    await hubGates(page, h, lang);
  }
  await page.goto(`${WRITER}settings`);
  await tid('settings-language-system').click();
  await page.close();
}

async function i18nPass(browser) {
  const page = await mobilePage(browser, 360, 800, 'light');
  const { tid, overflow } = helpers(page);
  await skipOnboarding(page);
  const shots = [];
  await page.goto(`${WRITER}settings`);
  await page.waitForFunction(() => '__knWriterDb' in globalThis, null, { timeout: 20000 });
  await seedNote(page, NOTE);
  const english = Object.values(enHelp).filter((s) => s.length > 40);
  for (const lang of ['tr', 'es']) {
    await page.goto(`${WRITER}settings`);
    await tid(`settings-language-${lang}`).click({ timeout: 15000 });
    await page.goto(`${WRITER}help`);
    await tid('help-screen').waitFor({ timeout: 15000 });
    await page.waitForTimeout(500);
    const text = await tid('help-screen').innerText();
    const left = english.filter((s) => text.includes(s));
    if (!left.length) ok(`${lang}: Help has 0 English body paragraphs`);
    else fail(`${lang}: ${left.length} English Help paragraphs: ${left[0].slice(0, 60)}…`);
    if ((await overflow()) > 0) fail(`${lang}: Help overflow`);
    // Frame the translated formatting / backup body paragraphs, not the blueprint list.
    await tid('help-replay-tour').evaluate((el) => el.scrollIntoView({ block: 'end' }));
    await page.waitForTimeout(300);
    shots.push(await page.screenshot());
    await page.goto(`${WRITER}folders/note/${NOTE}`);
    await tid('editor-top-bar').waitFor({ timeout: 15000 });
    const undo = await tid('undo-button').getAttribute('aria-label');
    if (undo && undo !== 'Undo') ok(`${lang}: NoteTopBar Undo = "${undo}"`);
    else fail(`${lang}: NoteTopBar Undo label is "${undo}"`);
    if ((await overflow()) > 0) fail(`${lang}: note editor overflow`);
    shots.push(await page.screenshot());
  }
  await page.goto(`${WRITER}settings`);
  await tid('settings-language-system').click();
  await stitch(browser, shots, join(OUT, '02-help-and-notes-full-i18n.png'), 1600);
  await page.close();
}

const server = serveSpa(resolve(import.meta.dirname, '../apps/writer/dist-web'), 8099);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] });
try {
  await pickerPass(browser);
  await i18nPass(browser);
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
