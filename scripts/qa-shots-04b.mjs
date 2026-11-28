// OVERHAUL-04B QA pack (5 PNGs) with automated gates. Needs `pnpm build`, `pnpm build:preview-bundle`
// and `pnpm writer:export` first. Usage: node scripts/qa-shots-04b.mjs [--shots <dir>]
//   01 four physical archetypes (dark | light, 360 px cells)   reader sandbox ?sheet=arch
//   02 / 03 the 8 speculative / 8 grounded DNA matrices        reader sandbox ?sheet=speculative|grounded
//   04 Chrome Tide writer live preview: High | live Reduced    writer web export
//   05 Writer 22-DNA Studio: Genre tab | Grounded tab + "Saved", plus a tr / es zero-overflow gate
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { composite } from './lib/composite.mjs';
import { serveSpa } from './lib/spa-server.mjs';
import { skipOnboarding } from './lib/writer-fixtures.mjs';
import { startPreviewServer } from './smoke-server.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const at = process.argv.indexOf('--shots');
const OUT = at > 0 ? process.argv[at + 1] : 'qa-shots-overhaul04b';
mkdirSync(OUT, { recursive: true });
const BASE = 'http://localhost:4173/';
const WRITER = 'http://127.0.0.1:8099/';
const fail = (m) => ((process.exitCode = 1), console.error(`❌ ${m}`));
const ok = (m) => console.log(`✅ ${m}`);
const errors = [];

/** Cards that overflow their 360 px sheet cell (ornament layers and inner SVG excluded). */
const overflow = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-sheet-slot]')].flatMap((slot) => {
      const cell = slot.parentElement.getBoundingClientRect();
      const bad = [...slot.querySelectorAll('*')].some((n) => {
        if (n instanceof SVGElement && n.ownerSVGElement) return false;
        const r = n.getBoundingClientRect();
        return r.width > 0 && r.right > cell.right + 1 && !n.classList.contains('kn-e-orn');
      });
      return bad ? [slot.dataset.sheetSlot] : [];
    }),
  );

async function sheet(page, name, theme) {
  await page.goto(`${BASE}sandbox/?sheet=${name}&theme=${theme}&tier=high`);
  await page.locator('body[data-ready]').waitFor({ timeout: 90000 });
  await page.waitForTimeout(1500);
  const cards = await page.locator('[data-sheet-slot] [data-engine]').count();
  const bad = await overflow(page);
  if (bad.length) fail(`${name}/${theme}: overflow in ${bad.join(', ')}`);
  else ok(`${name}/${theme}: ${cards} cards, 0 overflow at 360 px`);
  return page.screenshot({ fullPage: true });
}

async function pair(page, a, b, path) {
  const tab = await page.context().browser().newPage({ deviceScaleFactor: 1 });
  await tab.setViewportSize({ width: 1600, height: 900 });
  const src = (buf) => `data:image/png;base64,${buf.toString('base64')}`;
  await tab.setContent(
    `<body style="margin:0;display:flex;gap:16px;background:#0b0c10;align-items:flex-start">` +
      `<img src="${src(a)}" style="width:50%"><img src="${src(b)}" style="width:50%"></body>`,
  );
  await tab.waitForTimeout(300);
  await tab.screenshot({ path, fullPage: true });
  await tab.close();
}

async function archFacts(page) {
  const f = await page.evaluate(() => ({
    arch: ['diegetic', 'artifact', 'frameless', 'stage'].map(
      (a) => document.querySelectorAll(`.kn-arch-${a}`).length,
    ),
    paperBrackets: document.querySelectorAll('.kn-arch-artifact .kn-e-orn--cyber-brackets').length,
    framelessBorders: [...document.querySelectorAll('.kn-arch-frameless')].filter(
      (n) => parseFloat(getComputedStyle(n).borderTopWidth) > 0,
    ).length,
    felt: document.querySelectorAll('[data-plaque=felt]').length,
  }));
  if (f.arch.every((n) => n > 0) && f.paperBrackets === 0 && f.framelessBorders === 0 && f.felt > 0)
    ok(`4 archetypes present ${JSON.stringify(f.arch)}, 0 brackets on paper, 0 frameless borders`);
  else fail(`archetype facts ${JSON.stringify(f)}`);
}

async function readerPass(browser) {
  const stop = await startPreviewServer(BASE);
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    for (const [name, file] of [
      ['arch', '01-four-archetypes-craft-360px.png'],
      ['speculative', '02-speculative-8-dna-matrix.png'],
      ['grounded', '03-grounded-8-dna-matrix.png'],
    ]) {
      const dark = await sheet(page, name, 'dark');
      if (name === 'arch') await archFacts(page);
      const light = await sheet(page, name, 'light');
      await pair(page, dark, light, `${OUT}/${file}`);
    }
    await page.close();
  } finally {
    stop();
  }
}

async function writerPass(browser) {
  const server = serveSpa(resolve(import.meta.dirname, '../apps/writer/dist-web'), 8099);
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    hasTouch: true,
    colorScheme: 'dark',
  });
  const tid = (id) => page.getByTestId(id);
  page.on('pageerror', (e) => errors.push(String(e)));
  try {
    await skipOnboarding(page);
    // 04: Chrome Tide live preview, KESTREL-9 log + EQ strip + felt dice, High then live Reduced.
    await page.goto(`${WRITER}preview?novel=vertical-slice&season=s01&chapter=ch01`);
    await tid('preview-screen').waitFor({ timeout: 20000 });
    const frame = page.frameLocator('iframe[title="Reader preview"]');
    await frame.getByRole('button', { name: 'Silent' }).click({ timeout: 15000 });
    const panels = [];
    for (const sel of ['chat-thread', 'audio-bed', 'bespoke-3d']) {
      const card = frame.locator(`[data-engine="${sel}"]`).first();
      await card.waitFor({ timeout: 20000 });
      await card.evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await page.waitForTimeout(sel === 'bespoke-3d' ? 2600 : 900);
      panels.push(await page.screenshot());
    }
    const facts = await frame.locator('body').evaluate(() => ({
      rows: document.querySelectorAll('[data-engine="chat-thread"] [class*="__msg"]').length,
      eq: document.querySelectorAll('[data-engine="audio-bed"] .kn-eq-bar').length,
      felt: document.querySelectorAll('[data-engine="bespoke-3d"][data-plaque="felt"]').length,
    }));
    if (facts.eq === 4 && facts.felt === 1) ok(`Chrome Tide: ${JSON.stringify(facts)}`);
    else fail(`Chrome Tide facts ${JSON.stringify(facts)}`);
    await tid('preview-tier-reduced').click();
    await page.waitForTimeout(600);
    panels.push(await page.screenshot());
    await composite(page, panels, `${OUT}/04-chrome-tide-upgraded-preview.png`);

    // 05: 22-DNA Studio with Core / Genre / Grounded tabs and the Saved confirmation.
    await page.goto(`${WRITER}novel/vertical-slice/visual-dna`);
    await tid('dna-studio').waitFor({ timeout: 15000 });
    const counts = {};
    for (const c of ['core', 'genre', 'grounded']) {
      await tid(`dna-cat-${c}`).click();
      await page.waitForTimeout(250);
      counts[c] = await page.locator('[data-testid^="dna-archetype-"]').count();
    }
    if (counts.core === 6 && counts.genre === 8 && counts.grounded === 8)
      ok(`DNA Studio tabs ${JSON.stringify(counts)}`);
    else fail(`DNA Studio tab counts ${JSON.stringify(counts)}`);
    await tid('dna-cat-genre').click();
    await page.waitForTimeout(300);
    const genre = await page.screenshot();
    await tid('dna-cat-grounded').click();
    await tid('dna-archetype-field-journal').click();
    await page.waitForTimeout(300);
    await tid('dna-save').click();
    await tid('dna-saved').waitFor({ timeout: 3000 });
    const saved = await page.screenshot();
    ok('DNA Studio: Saved confirmation shown');
    await composite(page, [genre, saved], `${OUT}/05-writer-22-dna-studio.png`);
    for (const lang of ['tr', 'es']) {
      await page.goto(`${WRITER}settings`);
      await tid(`settings-language-${lang}`).click({ timeout: 15000 });
      await page.goto(`${WRITER}novel/vertical-slice/visual-dna`);
      await tid('dna-studio').waitFor({ timeout: 15000 });
      for (const c of ['core', 'genre', 'grounded']) {
        await tid(`dna-cat-${c}`).click();
        const over = await page.evaluate(
          () => document.scrollingElement.scrollWidth - window.innerWidth,
        );
        if (over > 0) fail(`${lang}/${c}: DNA Studio overflow ${over}px`);
      }
      ok(`${lang}: DNA Studio tabs zero horizontal overflow`);
    }
    await page.goto(`${WRITER}settings`);
    await tid('settings-language-system').click();
  } finally {
    await page.close();
    server.closeAllConnections();
    server.close();
  }
}

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] });
try {
  if (!process.argv.includes('--writer-only')) await readerPass(browser);
  if (!process.argv.includes('--reader-only')) await writerPass(browser);
} catch (err) {
  fail(String(err).split('\n').slice(0, 4).join(' | '));
} finally {
  await browser.close();
}
if (errors.length) fail(`page errors:\n  ${[...new Set(errors)].join('\n  ')}`);
else ok('zero page / console errors');
process.exit(process.exitCode ?? 0);
