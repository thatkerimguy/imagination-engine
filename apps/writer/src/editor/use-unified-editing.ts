// Unified editing wiring shared by ChapterEditor and NoteEditor: prose-run edits (coalesced in
// undo history like typing), native-surface routing, and note-only cue suppression.
import { useCallback, useMemo } from 'react';
import type { Block } from '@kn/core';
import type { ChapterDraft } from '../store/use-chapter-draft.ts';
import type { ToolId } from '../store/writer-prefs.ts';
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
}) {
  const { isNote = false, update } = input;
  const hiddenTools = useMemo<ToolId[]>(
    () => (isNote ? [...input.hiddenTools, 'addGimmick'] : [...input.hiddenTools]),
    [input.hiddenTools, isNote],
  );
  const onRunChange = useCallback(
    (run: RunSegment, markdown: string) =>
      update(
        (c) => ({
          ...c,
          blocks: c.blocks.some((b) => run.blockIds.includes(b.id))
            ? applyRunEdit(c.blocks, run, markdown)
            : markdown === ''
              ? c.blocks
              : [...c.blocks, { id: run.id, kind: 'prose' as const, text: markdown }],
        }),
        { kind: 'typing', blockId: run.id },
      ),
    [update],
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
  const a = useEditorActions(draft.update);
  const f = useFormatActions({
    blocks: i.blocks,
    styles: draft.styles,
    selectedId: a.selectedId,
    defaultAlign: i.defaultAlign,
    update: draft.update,
    updateStyles: draft.updateStyles,
    pick: a.pick,
  });
  const u = useUnifiedEditing({
    isNote: i.isNote,
    update: draft.update,
    hiddenTools: i.hiddenTools,
    selectedId: a.selectedId,
    onTool: f.onTool,
    active: f.active,
  });
  return { a, f, u };
}
