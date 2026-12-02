// Directive 06 writer shots (phone, run last by writer-shots.mjs; pack root):
//   02 offline Help & Legal center (Gimmick Guide · shortcuts · legal/licenses; no WelcomeTour),
//   03 Chapter Editor with the Read-Aloud bar + @mention Story Bible popover | peek card,
//   04 Trash with danger-red Delete forever / Empty trash | Settings › Diagnostics
//      (Anonymous crash reports off by default + Help & Legal row).
import { seedKv } from './lib/writer-v2.mjs';

const NOTE_ID = 'qa-bible-harbour';

/** Side-by-side composite of 390×844 @2× panels, rendered in a scratch tab. */
async function composite(page, panels, path) {
  const tab = await page.context().browser().newPage({ deviceScaleFactor: 2 });
  await tab.setViewportSize({ width: 390 * panels.length + 12 * (panels.length + 1), height: 868 });
  const imgs = panels.map((b) => `data:image/png;base64,${b.toString('base64')}`);
  await tab.setContent(
    `<body style="margin:0;padding:12px;display:flex;gap:12px;background:#0b0c10">${imgs
      .map((src) => `<img src="${src}" style="width:390px;height:844px">`)
      .join('')}</body>`,
  );
  await tab.waitForTimeout(200);
  await tab.screenshot({ path });
  await tab.close();
}

const bg = (loc) => loc.evaluate((el) => getComputedStyle(el).backgroundColor);
const fg = (loc) =>
  loc.evaluate((el) => getComputedStyle(el.querySelector('div[dir], div') ?? el).color);

export async function dir06Pass(page, { WRITER, packAt, tid, ok, fail, editor }) {
  const path = (name) => `${packAt}/${name}.png`;

  // 02 — Settings › Help & Legal, the offline Help center.
  await page.goto(`${WRITER}settings`);
  await tid('card-privacy').waitFor({ timeout: 15000 });
  const crash = tid('settings-crash-reports');
  const crashOn = await crash.evaluate((el) => el.getAttribute('aria-checked'));
  if (crashOn === 'false') ok('Anonymous crash reports is off by default');
  else fail(`crash reports toggle default: ${crashOn}`);
  await tid('card-privacy').evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(300);
  const privacy = await page.screenshot();
  if ((await tid('open-doctor').count()) === 1) {
    await tid('open-doctor').click();
    await tid('doctor-summary').waitFor({ timeout: 10000 });
    ok('Settings opens Library Repair (Document Doctor)');
    await page.goto(`${WRITER}settings`);
    await tid('open-help').waitFor({ timeout: 15000 });
  } else {
    fail('Settings is missing open-doctor');
  }
  await tid('open-help').click();
  await tid('help-screen').waitFor({ timeout: 15000 });
  // OVERHAUL-07B: the guide is a 3-line summary card; the full list lives in its modal.
  await tid('help-view-cue-types').click();
  await tid('help-cue-types').waitFor({ timeout: 5000 });
  const modules = await page.locator('[data-testid^="help-module-"]').count();
  await tid('sheet-close').last().click();
  if (modules === 28) ok('Gimmick Guide lists all 28 starter blueprints');
  else fail(`Gimmick Guide lists ${modules} modules`);
  for (const id of ['help-open-shortcuts', 'help-licenses'])
    if ((await tid(id).count()) !== 1) fail(`Help is missing ${id}`);
  if ((await tid('help-open-doctor').count()) === 0)
    ok('Help omits duplicate Library Repair row');
  else fail('Help still renders duplicate help-open-doctor row');
  await page.waitForTimeout(300);
  const helpTop = await page.screenshot();
  await tid('help-licenses').evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(300);
  const helpBottom = await page.screenshot();
  if (packAt) await composite(page, [helpTop, helpBottom], path('02-help-legal-center'));
  await tid('help-licenses').click();
  if (await page.getByText('SIL Open Font License', { exact: false }).first().isVisible())
    ok('Licenses sheet lists SIL OFL 1.1 fonts offline');
  else fail('Licenses sheet has no SIL OFL notice');
  await page.getByRole('button', { name: 'Close sheet' }).last().click();

  // 03 — Chapter Editor: Read aloud bar + Story Bible popover, then the peek card.
  const now = Date.now();
  const note = {
    id: NOTE_ID,
    parentFolderId: null,
    title: 'Harbour District',
    blocks: [{ id: 'qa-b1', kind: 'prose', text: 'Rain-slick quays, **neon** over the cranes.' }],
    createdAt: now,
    updatedAt: now,
  };
  await seedKv(page, [[`doc/${NOTE_ID}`, JSON.stringify({ data: note, updatedAt: now })]]);
  await editor();
  await tid('editor-menu').click();
  await tid('menu-read-aloud').click();
  await tid('read-aloud-bar').waitFor({ timeout: 10000 });
  ok('⋯ › Read aloud opens the Read-Aloud bar');
  await tid('editor-menu').click();
  await tid('menu-story-bible').click();
  await tid(`story-bible-item-${NOTE_ID}`).waitFor({ timeout: 10000 });
  ok('⋯ › Story Bible lists non-trashed Notes');
  await page.waitForTimeout(300);
  const qol = await page.screenshot();
  await tid(`story-bible-peek-${NOTE_ID}`).click();
  await tid('story-bible-open-note').waitFor({ timeout: 10000 });
  ok('Story Bible peek card opens with "Open full note"');
  await page.waitForTimeout(400);
  const peek = await page.screenshot();
  if (packAt) await composite(page, [qol, peek], path('03-editor-read-aloud-and-bible'));
  await page.getByRole('button', { name: 'Close sheet' }).last().click();
  await tid('read-aloud-close').click();
  await page.evaluate((id) => globalThis.__knWriterDb.deleteNodes([id]), NOTE_ID);

  // 04 — Trash: destructive actions in danger red, beside Settings › Privacy & integrity.
  await tid('editor-menu').click();
  await tid('menu-trash').click();
  await tid('dialog-confirm').click();
  await page.waitForURL(/\/novel\/vertical-slice$/, { timeout: 10000 });
  await page.goto(`${WRITER}trash`);
  await tid('trash-row-ch01').waitFor({ timeout: 10000 });
  const restoreBg = await bg(tid('trash-restore-ch01'));
  const deleteBg = await bg(tid('trash-delete-ch01'));
  const emptyBg = await bg(tid('trash-empty'));
  const deleteFg = await fg(tid('trash-delete-ch01'));
  const tinted = (c) => c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent';
  if (tinted(deleteBg) && deleteBg === emptyBg && deleteBg !== restoreBg)
    ok(`Delete forever + Empty trash use the danger surface (${deleteBg}, ink ${deleteFg})`);
  else fail(`Trash danger styling: delete ${deleteBg}, empty ${emptyBg}, restore ${restoreBg}`);
  await page.waitForTimeout(300);
  const trash = await page.screenshot();
  if (packAt) await composite(page, [trash, privacy], path('04-trash-danger-and-privacy-optin'));
  await tid('trash-restore-ch01').click();
  await tid('trash-row-ch01').waitFor({ state: 'detached', timeout: 10000 });
  ok('chapter restored after the Trash shot');
}
