// Unified editing wiring shared by ChapterEditor and NoteEditor: prose-run edits (coalesced in
// undo history like typing), `---` auto scene-break splits, native-surface routing, and note-only
// cue suppression.
import { useCallback, useMemo, useRef } from 'react';
import type { Block, SceneBreakBlock } from '@kn/core';
import { createBlock } from '../store/chapter-ops.ts';
import type { ChapterDraft } from '../store/use-chapter-draft.ts';
import type { ToolId } from '../store/writer-prefs.ts';
import { detectAutoSceneBreak, normalizeFlow, splitRunAtRule } from './flow.ts';
import type { Selection } from './inline-edit.ts';
import type { RunSegment } from './ProseRun.tsx';
import { applyRunEdit } from './prose-runs.ts';
import { useEditorActions } from './use-editor-actions.ts';
import { useFormatActions } from './use-format-actions.ts';
import { useSurfaceTools } from './use-surface-tools.ts';

export function useUnifiedEditing(input: {
  isNote?: boolean;
  update: ChapterDraft['update'];
  hiddenTools: readonly ToolId[];
  selectedId: string | null;
  onTool(id: ToolId): void;
  active: Partial<Record<ToolId, boolean>>;
  onFocusProse(blockId: string, sel?: Selection): void;
}) {
  const { isNote = false, update, onFocusProse } = input;
  const hiddenTools = useMemo<ToolId[]>(
    () => (isNote ? [...input.hiddenTools, 'addGimmick'] : [...input.hiddenTools]),
    [input.hiddenTools, isNote],
  );
  const onRunChange = useCallback(
    (run: RunSegment, markdown: string) => {
      const rule = detectAutoSceneBreak(run.markdown, markdown);
      if (rule) {
        const sceneBreak = createBlock('scene-break') as SceneBreakBlock;
        let nextProseId = '';
        update(
          (c) => {
            const res = splitRunAtRule(c.blocks, run, rule.before, rule.after, sceneBreak);
            nextProseId = res.afterProseId;
            return { ...c, blocks: res.blocks };
          },
          { kind: 'boundary' },
        );
        if (nextProseId) onFocusProse(nextProseId, { start: 0, end: 0 });
        return;
      }
      update(
        (c) => ({
          ...c,
          blocks: normalizeFlow(
            c.blocks.some((b) => run.blockIds.includes(b.id))
              ? applyRunEdit(c.blocks, run, markdown)
              : markdown === ''
                ? c.blocks
                : [...c.blocks, { id: run.id, kind: 'prose' as const, text: markdown }],
          ),
        }),
        { kind: 'typing', blockId: run.id },
      );
    },
    [update, onFocusProse],
  );
  const surface = useSurfaceTools({
    selectedId: input.selectedId,
    onTool: input.onTool,
    active: input.active,
  });
  return { includeCues: !isNote, hiddenTools, onRunChange, ...surface };
}

/** Block actions + format actions + unified-editing wiring, as both editors need them. */
export function useEditorCore(i: {
  blocks: readonly Block[];
  draft: ChapterDraft;
  isNote?: boolean;
  hiddenTools: readonly ToolId[];
  defaultAlign: 'left' | 'center' | 'right';
}) {
  const { draft } = i;
  const caretRef = useRef<{ blockId: string; sel: Selection } | null>(null);
  const focusSurfaceRef = useRef<(blockId: string, sel?: Selection) => void>(() => undefined);
  const a = useEditorActions(draft.update, {
    blocks: i.blocks,
    getCaret: () => caretRef.current,
    focusProse: (blockId, sel) => focusSurfaceRef.current(blockId, sel),
  });
  const f = useFormatActions({
    blocks: i.blocks,
    styles: draft.styles,
    selectedId: a.selectedId,
    defaultAlign: i.defaultAlign,
    update: draft.update,
    updateStyles: draft.updateStyles,
    pick: a.pick,
    // Next frame: the style split has re-rendered, so focus lands on (or queues for) the new run.
    onStyleBlock: (id) => requestAnimationFrame(() => focusSurfaceRef.current(id)),
  });
  caretRef.current = f.selection;
  const u = useUnifiedEditing({
    isNote: i.isNote,
    update: draft.update,
    hiddenTools: i.hiddenTools,
    selectedId: a.selectedId,
    onTool: f.onTool,
    active: f.active,
    onFocusProse: a.focusAfter,
  });
  focusSurfaceRef.current = (blockId, sel) => {
    if (sel) f.forceSelection(blockId, sel);
    u.focusBlock(blockId);
  };
  return { a, f, u };
}
