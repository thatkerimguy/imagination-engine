// Shared fixtures for the writer QA packs (block ids, rich prose, a synthetic Growth history).
import { enableQa, initSetting } from './writer-v2.mjs';
export const ID = {
  dialogue: '01M7WD7TG4T9804M170B4T81MM',
  chat: '01M7WD7TG3C1Z266E87HFD27KR',
  dice: '01M7WD7TG54FMBWYMZM8XKD1V7',
  snake: '01M7WD7TG6R6734B03YH123PFY',
};
export const RICH =
  '**Snake eyes.** The room *exhaled*, the ++felt++ went ~~quiet~~ still, and ==nobody breathed==.';
/** Synthetic 40-day history so the Growth charts have a curve to draw (QA fixture only). */
export const GROWTH_SEED = (() => {
  const day = 86400000;
  const now = Date.now();
  const points = [];
  for (let i = 40; i >= 1; i--) {
    const ts = now - i * day;
    const d = new Date(ts);
    const words = Math.round(40 + (40 - i) * 2 + 8 * Math.sin(i / 3));
    points.push({
      dayKey: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
      ts,
      chars: words * 5,
      words,
      sentences: Math.round(words / 8),
      paragraphs: Math.round(words / 20),
    });
  }
  return JSON.stringify({ data: { points }, updatedAt: now });
})();

/**
 * DIRECTIVE-06: keeps the first-run Welcome tour out of every regression gate (each Playwright
 * context is a fresh workspace). The Dir-06 pass shoots the tour in its own clean context.
 */
export async function skipOnboarding(target) {
  await enableQa(target);
  await initSetting(target, 'setting/onboarding', { dismissedAt: 1 });
}

/** Seeds one plain note straight into the v2 schema (each Playwright context is a fresh DB). */
export const seedNote = (page, noteId) =>
  page.evaluate(async (id) => {
    const now = new Date().toISOString();
    const text = 'Fog on the river, lamps low.';
    const node = {
      id,
      kind: 'note',
      parentId: null,
      bookId: null,
      title: 'Fog',
      subtitle: null,
      position: 0,
      workspaceMode: null,
      coverAssetId: null,
      locked: false,
      deletedAt: null,
      wordCount: 6,
      createdAt: now,
      updatedAt: now,
      metaJson: null,
    };
    const blocks = [{ id: '01M7WD7TGC00000000000OV061', kind: 'prose', text }];
    const body = {
      nodeId: id,
      blocksJson: JSON.stringify(blocks),
      plainText: text,
      updatedAt: now,
    };
    await globalThis.__knWriterDb.putNodes([{ node, body, links: [] }]);
  }, noteId);
