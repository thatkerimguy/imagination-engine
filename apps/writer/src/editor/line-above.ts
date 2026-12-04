// Pure helpers for "Start a new line above" (3.1) and Smart Preview (2.3); no React Native.
import type { Block, ChapterDocument } from '@kn/core';
import type { EditorSegment } from './prose-runs.ts';

/** Inserts `block` at `index` (clamped); returns a new chapter. */
export function insertBlockAt(
  chapter: ChapterDocument,
  index: number,
  block: Block,
): ChapterDocument {
  const blocks = [...chapter.blocks];
  blocks.splice(Math.min(Math.max(0, index), blocks.length), 0, block);
  return { ...chapter, blocks };
}

/** True when segment `idx` is a non-prose card with no prose run directly above it. */
export function needsLineAbove(segments: readonly EditorSegment[], idx: number): boolean {
  const seg = segments[idx];
  if (!seg || seg.kind === 'prose-run') return false;
  const prev = segments[idx - 1];
  return !prev || prev.kind !== 'prose-run';
}

/** True when a card with an above strip sits before prose (or EOF), so bottom padding matches top. */
export function needsSpaceBelow(segments: readonly EditorSegment[], idx: number): boolean {
  return needsLineAbove(segments, idx) && !needsLineAbove(segments, idx + 1);
}

/** Block to start Preview from: the selected block only when it is not the first block. */
export function previewStartId(blocks: readonly Block[], selectedId: string | null): string | null {
  if (!selectedId) return null;
  return blocks.findIndex((b) => b.id === selectedId) > 0 ? selectedId : null;
}
