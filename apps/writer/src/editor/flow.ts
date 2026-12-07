// Pure continuous-prose flow model: normalization invariants, atomic caret-split insertion,
// `---` + Enter auto scene-break detection, Gboard-safe double-Enter dialogue exit, and
// safe attachment deletion. Zero react-native imports; every operation is one undo step.
import type { Block, SceneBreakBlock } from '@kn/core';
import { newBlockId } from '../store/ids.ts';
import type { ProseBlock } from './block-types.ts';
import type { Selection } from './inline-edit.ts';
import { restoreHidden, runToBlocks, type EditorSegment } from './prose-runs.ts';

export const createProse = (text = '', newId: () => string = newBlockId): ProseBlock => ({
  id: newId(),
  kind: 'prose',
  text,
});

const isPlainEmptyProse = (b: Block): b is ProseBlock =>
  b.kind === 'prose' && b.text === '' && !b.style && !b.beatStop;

/**
 * Enforces the three continuous-flow invariants:
 * 1. Never empty: `[]` → `[prose('')]`.
 * 2. Always-live trailing canvas: a trailing attachment gets an empty prose block beneath it.
 * 3. Collapses duplicate adjacent empty plain prose blocks.
 * Referentially stable when already normalized so mounted surfaces never remount.
 */
export function normalizeFlow(
  blocks: readonly Block[],
  newId: () => string = newBlockId,
): Block[] {
  if (blocks.length === 0) return [createProse('', newId)];
  let changed = false;
  const out: Block[] = [];
  for (const b of blocks) {
    const prev = out[out.length - 1];
    if (prev && isPlainEmptyProse(prev) && isPlainEmptyProse(b)) {
      changed = true;
      continue;
    }
    out.push(b);
  }
  const last = out[out.length - 1];
  if (!last || last.kind !== 'prose') {
    out.push(createProse('', newId));
    changed = true;
  }
  return changed ? out : (blocks as Block[]);
}

/** True for an empty prose run sitting strictly between two consecutive non-prose attachments. */
export function isBridgingEmptyRun(segments: readonly EditorSegment[], index: number): boolean {
  const seg = segments[index];
  if (!seg || seg.kind !== 'prose-run' || seg.markdown !== '') return false;
  if (index <= 0 || index >= segments.length - 1) return false;
  return segments[index - 1]!.kind !== 'prose-run' && segments[index + 1]!.kind !== 'prose-run';
}

export interface SplitResult {
  blocks: Block[];
  attachmentId: string;
  afterProseId: string;
}

/**
 * Splits the active prose block at `{ start, end }` into `[beforeProse, attachment, afterProse]`
 * in one atomic block list update, or inserts right after a non-prose target.
 */
export function splitRunAtCaret(
  blocks: readonly Block[],
  targetBlockId: string | null,
  selection: Selection | null,
  attachment: Block,
  newId: () => string = newBlockId,
): SplitResult {
  const idx = targetBlockId ? blocks.findIndex((b) => b.id === targetBlockId) : -1;
  if (idx >= 0 && blocks[idx]!.kind === 'prose') {
    const block = blocks[idx] as ProseBlock;
    const len = block.text.length;
    const start = selection ? Math.max(0, Math.min(len, selection.start)) : len;
    const end = selection ? Math.max(start, Math.min(len, selection.end)) : start;
    const before = block.text.slice(0, start);
    const after = block.text.slice(end);
    let inserted: Block[];
    let afterProseId: string;
    if (before === '' && after === '' && !block.style && !block.beatStop) {
      const afterProse = createProse('', newId);
      afterProseId = afterProse.id;
      inserted = [attachment, afterProse];
    } else if (before === '' && !block.style && !block.beatStop) {
      const afterProse: ProseBlock = { ...block, text: after };
      afterProseId = afterProse.id;
      inserted = [attachment, afterProse];
    } else {
      const beforeProse: ProseBlock = { ...block, text: before };
      const afterProse = createProse(after, newId);
      afterProseId = afterProse.id;
      inserted = [beforeProse, attachment, afterProse];
    }
    const next = [...blocks.slice(0, idx), ...inserted, ...blocks.slice(idx + 1)];
    return { blocks: normalizeFlow(next, newId), attachmentId: attachment.id, afterProseId };
  }
  if (idx >= 0) {
    const following = blocks[idx + 1];
    const afterProse = following?.kind === 'prose' ? following : createProse('', newId);
    const inserted = following?.kind === 'prose' ? [attachment] : [attachment, afterProse];
    const next = [...blocks.slice(0, idx + 1), ...inserted, ...blocks.slice(idx + 1)];
    return {
      blocks: normalizeFlow(next, newId),
      attachmentId: attachment.id,
      afterProseId: afterProse.id,
    };
  }
  const last = blocks[blocks.length - 1];
  if (last && isPlainEmptyProse(last)) {
    const next = [...blocks.slice(0, -1), attachment, last];
    return { blocks: normalizeFlow(next, newId), attachmentId: attachment.id, afterProseId: last.id };
  }
  const afterProse = createProse('', newId);
  const next = [...blocks, attachment, afterProse];
  return {
    blocks: normalizeFlow(next, newId),
    attachmentId: attachment.id,
    afterProseId: afterProse.id,
  };
}

const AUTO_RULE_RE = /(?:^|\n)[ \t]*---[ \t]*\n/;

/** Detects typing `---` + Enter on its own line inside a prose run. */
export function detectAutoSceneBreak(
  prevMarkdown: string,
  nextMarkdown: string,
): { before: string; after: string } | null {
  if (nextMarkdown.length <= prevMarkdown.length) return null;
  if (AUTO_RULE_RE.test(prevMarkdown)) return null;
  const m = AUTO_RULE_RE.exec(nextMarkdown);
  if (!m) return null;
  const before = nextMarkdown.slice(0, m.index).replace(/\n+$/, '');
  const after = nextMarkdown.slice(m.index + m[0].length);
  return { before, after };
}

/** Splits a prose run around an auto-detected `---` scene break in one atomic update. */
export function splitRunAtRule(
  blocks: readonly Block[],
  run: { blockIds: readonly string[]; single?: boolean },
  before: string,
  after: string,
  sceneBreak: SceneBreakBlock,
  newId: () => string = newBlockId,
): SplitResult {
  const ids = new Set(run.blockIds);
  const first = blocks.findIndex((b) => ids.has(b.id));
  const last = blocks.findLastIndex((b) => ids.has(b.id));
  const prev = blocks.filter((b): b is ProseBlock => ids.has(b.id) && b.kind === 'prose');
  const beforeBlocks =
    before === ''
      ? []
      : run.single && prev[0]
        ? [{ ...prev[0], text: before }]
        : runToBlocks(before, prev, newId);
  const afterBlocks = after === '' ? [createProse('', newId)] : runToBlocks(after, [], newId);
  const inserted: Block[] = [...beforeBlocks, sceneBreak, ...afterBlocks];
  const raw =
    first < 0
      ? [...blocks, ...inserted]
      : [...blocks.slice(0, first), ...inserted, ...blocks.slice(last + 1)];
  const next = restoreHidden(raw, blocks);
  return {
    blocks: normalizeFlow(next, newId),
    attachmentId: sceneBreak.id,
    afterProseId: afterBlocks[0]!.id,
  };
}

/**
 * Gboard-safe exit out of a speaker line: Double-Enter (`\n\n`) or Enter on an empty spoken line
 * strips the trailing newline(s) and signals focus transfer to the prose block beneath.
 */
export function shouldExitDialogue(
  prevText: string,
  nextText: string,
): { exit: true; cleanedText: string } | null {
  if (nextText.length <= prevText.length) return null;
  if (prevText.trim() === '' && nextText === '\n') return { exit: true, cleanedText: '' };
  if (nextText.endsWith('\n\n') && !prevText.endsWith('\n\n')) {
    return { exit: true, cleanedText: nextText.slice(0, -2) };
  }
  return null;
}

/** Commits cleaned dialogue text and returns the prose block directly beneath it. */
export function exitDialogueInFlow(
  blocks: readonly Block[],
  dialogueId: string,
  cleanedText: string,
  newId: () => string = newBlockId,
): { blocks: Block[]; afterProseId: string } {
  const idx = blocks.findIndex((b) => b.id === dialogueId);
  if (idx < 0) {
    const normalized = normalizeFlow(blocks, newId);
    return { blocks: normalized, afterProseId: normalized[normalized.length - 1]!.id };
  }
  const current = blocks[idx]!;
  const updated = current.kind === 'dialogue' ? { ...current, text: cleanedText } : current;
  const following = blocks[idx + 1];
  const afterProse = following?.kind === 'prose' ? following : createProse('', newId);
  const next =
    following?.kind === 'prose'
      ? [...blocks.slice(0, idx), updated, ...blocks.slice(idx + 1)]
      : [...blocks.slice(0, idx), updated, afterProse, ...blocks.slice(idx + 1)];
  return { blocks: normalizeFlow(next, newId), afterProseId: afterProse.id };
}

/** True for an empty speaker line or unlabelled scene break (deletable with zero modal). */
export function isAttachmentEmpty(block: Block): boolean {
  if (block.kind === 'scene-break') return !block.label?.trim() && !block.timestamp?.trim();
  if (block.kind === 'dialogue') return !block.speaker.trim() && !block.text.trim();
  return false;
}

/** Removes a block, normalizes flow, and returns the best prose block to focus next. */
export function removeBlockInFlow(
  blocks: readonly Block[],
  id: string,
  newId: () => string = newBlockId,
): { blocks: Block[]; focusBlockId: string } {
  const idx = blocks.findIndex((b) => b.id === id);
  const remaining = blocks.filter((b) => b.id !== id);
  const normalized = normalizeFlow(remaining, newId);
  const prev = idx > 0 ? normalized[Math.min(idx - 1, normalized.length - 1)] : undefined;
  const at = normalized[Math.min(Math.max(0, idx), normalized.length - 1)];
  const focusBlockId = prev?.kind === 'prose' ? prev.id : (at ?? normalized[0]!).id;
  return { blocks: normalized, focusBlockId };
}

/** Returns the non-prose attachment immediately preceding `firstBlockId`, or null. */
export function precedingAttachment(
  blocks: readonly Block[],
  firstBlockId: string,
): Block | null {
  const idx = blocks.findIndex((b) => b.id === firstBlockId);
  if (idx <= 0) return null;
  const prev = blocks[idx - 1]!;
  return prev.kind === 'prose' ? null : prev;
}
