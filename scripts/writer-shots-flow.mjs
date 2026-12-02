// Writer QA: new-novel flow pass (split out of writer-shots.mjs to keep it under 250 lines).
// New novel → write a paragraph → auto-save survives a reload; Classic Novel hides Insert Cue.
export async function flowPass(page, { WRITER, tid, ok, fail }) {
  await page.goto(`${WRITER}new-novel`);
  await tid('novel-title').fill('Flow Test');
  await tid('novel-author').fill('QA');
  await page.getByText('Arc', { exact: true }).click();
  await page.getByRole('button', { name: 'Create' }).click();
  // OVERHAUL-07B: a single-part book is a flat chapter list (no "Arc 1" header yet).
  await page.locator('[data-testid^="outline-chapter-"]').first().waitFor();
  if ((await page.getByText('Arc 1', { exact: true }).count()) === 0)
    ok('single-part book shows a flat chapter list (no part header)');
  else fail('single-part book still shows an "Arc 1" header');
  await page.locator('[data-testid^="outline-chapter-"]').first().getByText('Chapter 1').click();
  // OVERHAUL-07B: an empty chapter is already a live canvas (no blank-page wall, no Add prose).
  const prose = page
    .getByPlaceholder('Start writing… tap + Insert anytime for dialogue or story effects.')
    .last();
  await prose.fill('A paragraph typed on the train.');
  await page.waitForTimeout(1000);
  await page.getByTestId('save-status').waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
  await page.reload();
  try {
    await page.getByText('A paragraph typed on the train.').first().waitFor({ timeout: 10000 });
    ok('auto-save persisted a new paragraph');
  } catch {
    fail('auto-save lost the new paragraph');
  }
  // OVERHAUL-07C-1: WorkspaceMode dissolved; every book exposes Insert Cue inside + Insert.
  await tid('insert-button').click();
  await tid('insert-dialogue').waitFor({ timeout: 3000 });
  const cueCount = await tid('insert-gimmick').count();
  await page.getByTestId('insert-backdrop').click({ position: { x: 8, y: 8 } });
  if (cueCount > 0) ok('every book exposes Insert Cue in + Insert (WorkspaceMode dissolved)');
  else fail('Insert Cue missing from + Insert menu');
}
