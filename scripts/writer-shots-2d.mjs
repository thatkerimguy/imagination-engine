// Directive 02D shot pack + gates: offline live preview (no server), collapsible toolbar halves,
// App Settings (preview mode + haptics) and the Book Compiler .knbook tile. Called from
// writer-shots.mjs.
import { composite } from './lib/composite.mjs';

/** Runs right after the live preview has rendered the unsaved draft in the srcdoc iframe. */
export async function offlinePreviewShot(page, ctx) {
  const { frame, reader, tid, shot, ok, fail, blocked, RICH } = ctx;
  const edited = await frame
    .locator('strong', { hasText: 'Snake eyes.' })
    .first()
    .isVisible()
    .catch(() => false);
  const plain = RICH.replace(/\*\*|\*|\+\+|~~|==/g, '');
  const text = (await reader.evaluate(() => document.body.textContent)) ?? '';
  if (edited && text.includes(plain.slice(0, 40)))
    ok('offline preview renders the edited, unsaved line inside the srcdoc reader');
  else fail('edited line missing from the offline srcdoc reader');
  const hasAa = (await tid('preview-settings').count()) === 1;
  const noTierBar = (await tid('preview-tier').count()) === 0;
  if (hasAa && noTierBar) ok('preview chrome shows Restart + Aa with no 4-tab developer tier bar');
  else fail(`preview chrome mismatch (hasAa=${hasAa}, noTierBar=${noTierBar})`);
  if (blocked.length) fail(`offline preview tried the network: ${blocked.slice(0, 3).join(', ')}`);
  else ok('offline preview made zero external requests (reader server never started)');
  await page.waitForTimeout(300);
  await shot('03-offline-live-preview-no-server');
}

/** OVERHAUL-07B: ONE docked bar (formatting strip + pinned Insert popover), no collapse halves. */
export async function toolbarPass(page, { tid, editor, shotsAt, ok, fail }) {
  await editor();
  for (const gone of ['toolbar-collapse-format', 'toolbar-collapse-add', 'metrics-collapse'])
    if ((await tid(gone).count()) > 0) return fail(`removed toggle still rendered: ${gone}`);
  await tid('insert-button').click();
  await tid('insert-dialogue').waitFor({ timeout: 3000 });
  await tid('insert-scene-break').waitFor();
  await page.waitForTimeout(300);
  if (shotsAt) await page.screenshot({ path: `${shotsAt}/02-docked-bar-insert-menu.png` });
  await page.getByTestId('insert-backdrop').click({ position: { x: 8, y: 8 } });
  ok('one docked bar: formatting strip + Insert popover (Speaker line, Scene break)');
}

/** 04 App Settings (haptics on the root, preview selector on Web Publishing & API) and 05 the
 * compiler export grid (.knbook tile). */
export async function settingsAndCompilerShots(page, { WRITER, tid, shotsAt, ok, fail }) {
  const shot = (name) => shotsAt && page.screenshot({ path: `${shotsAt}/${name}.png` });
  await page.goto(`${WRITER}settings`);
  await tid('settings-haptics').waitFor({ timeout: 15000 });
  await tid('settings-haptics-test').evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(300);
  const root = await page.screenshot();
  await tid('open-publishing').click();
  await tid('settings-preview-mode').waitFor({ timeout: 15000 });
  await tid('settings-preview-mode').evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(300);
  if (shotsAt)
    await composite(page, [root, await page.screenshot()], `${shotsAt}/04-settings-offline-and-haptics.png`);
  ok(
    'Settings shows Haptics + Test vibration; Web Publishing & API hosts the Live preview selector',
  );

  await page.goto(`${WRITER}novel/vertical-slice/compile`);
  await tid('export-knbook').waitFor({ timeout: 10000 });
  await tid('export-knbook').evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(300);
  const hint = tid('export-knbook').getByText('Portable book archive');
  if (!(await hint.count())) fail('.knbook tile does not say "Portable book archive"');
  else {
    const clipped = await hint.first().evaluate((el) => el.scrollWidth > el.clientWidth + 1);
    if (clipped) fail('.knbook subtitle is truncated');
    else ok('.knbook subtitle "Portable book archive" renders untruncated');
  }
  await shot('05-compiler-knbook-fixed');
}
