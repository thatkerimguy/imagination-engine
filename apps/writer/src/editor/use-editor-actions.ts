import type { Block } from '@kn/core';
import { useCallback, useRef, useState } from 'react';
import type { GimmickBlueprint } from '@kn/core/gimmicks';
import { buildCueBlock } from '../gimmicks/cue.ts';
import {
  createBlock,
  moveBlock,
  replaceBlock,
  toggleBeatStop,
} from '../store/chapter-ops.ts';
import type { ChapterDraft } from '../store/use-chapter-draft.ts';
import { useConfirm } from '../ui/ConfirmDialog.tsx';
import {
  exitDialogueInFlow,
  isAttachmentEmpty,
  precedingAttachment,
  removeBlockInFlow,
  splitRunAtCaret,
} from './flow.ts';
import type { Selection } from './inline-edit.ts';
import type { InsertChoice } from './InsertBar.tsx';
import type { RunSegment } from './ProseRun.tsx';

export interface EditorActionHooks {
  blocks: readonly Block[];
  getCaret(): { blockId: string; sel: Selection } | null;
  focusProse(blockId: string, sel?: Selection): void;
}

/** Selection, sheet state and every block mutation for the editor screen. */
export function useEditorActions(update: ChapterDraft['update'], hooks: EditorActionHooks) {
  const confirm = useConfirm();
  const live = useRef(hooks);
  live.current = hooks;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [sheetId, setSheetId] = useState<string | null>(null);
  /** Non-null while the gimmick picker is open; value = insert-after id. */
  const [pickerAfter, setPickerAfter] = useState<{ afterId: string | null } | null>(null);

  const focusAfter = useCallback((blockId: string, sel?: Selection) => {
    setSelectedId(blockId);
    setFocusId(blockId);
    live.current.focusProse(blockId, sel);
  }, []);

  const insertAttachment = useCallback(
    (block: Block, afterId: string | null, focusNextProse: boolean) => {
      const caret = live.current.getCaret();
      const targetId = afterId ?? caret?.blockId ?? null;
      const sel = caret && caret.blockId === targetId ? caret.sel : null;
      let nextProseId = '';
      update((c) => {
        const res = splitRunAtCaret(c.blocks, targetId, sel, block);
        nextProseId = res.afterProseId;
        return { ...c, blocks: res.blocks };
      });
      if (focusNextProse && nextProseId) {
        focusAfter(nextProseId, { start: 0, end: 0 });
      } else {
        setSelectedId(block.id);
        setFocusId(block.id);
      }
    },
    [update, focusAfter],
  );

  const pick = useCallback(
    (choice: InsertChoice, afterId: string | null) => {
      if (choice === 'gimmick') return setPickerAfter({ afterId });
      const block = createBlock(choice);
      insertAttachment(block, afterId, choice === 'scene-break');
    },
    [insertAttachment],
  );

  /** Inserts a cue from the Catalog at the caret and opens its form. */
  const pickBlueprint = useCallback(
    (bp: GimmickBlueprint) => {
      const afterId = pickerAfter?.afterId ?? null;
      setPickerAfter(null);
      const block = buildCueBlock(bp);
      insertAttachment(block, afterId, false);
      setSheetId(block.id);
    },
    [insertAttachment, pickerAfter],
  );

  /** Double-Enter or Enter on empty spoken line: commits dialogue & focuses prose beneath. */
  const exitDialogue = useCallback(
    (dialogueId: string, cleanedText: string) => {
      let nextProseId = '';
      update((c) => {
        const res = exitDialogueInFlow(c.blocks, dialogueId, cleanedText);
        nextProseId = res.afterProseId;
        return { ...c, blocks: res.blocks };
      });
      if (nextProseId) focusAfter(nextProseId, { start: 0, end: 0 });
    },
    [update, focusAfter],
  );

  const removeNow = useCallback(
    (id: string) => {
      let nextFocus = '';
      update((c) => {
        const res = removeBlockInFlow(c.blocks, id);
        nextFocus = res.focusBlockId;
        return { ...c, blocks: res.blocks };
      });
      if (nextFocus) {
        setSelectedId(nextFocus);
        setFocusId(nextFocus);
        live.current.focusProse(nextFocus);
      } else {
        setSelectedId((s) => (s === id ? null : s));
      }
    },
    [update],
  );

  const remove = useCallback(
    async (id: string) => {
      const target = live.current.blocks.find((b) => b.id === id);
      if (target && isAttachmentEmpty(target)) return removeNow(id);
      const ok = await confirm({
        title: 'Delete block?',
        message: 'You can restore it with Undo.',
        confirmLabel: 'Delete',
        destructive: true,
      });
      if (!ok) return;
      removeNow(id);
    },
    [confirm, removeNow],
  );

  const backspaceAtStart = useCallback(
    (run: RunSegment) => {
      const firstId = run.blockIds[0];
      if (!firstId) return;
      const prev = precedingAttachment(live.current.blocks, firstId);
      if (!prev) return;
      if (isAttachmentEmpty(prev)) return removeNow(prev.id);
      setSelectedId(prev.id);
    },
    [removeNow],
  );

  return {
    selectedId,
    focusId,
    sheetId,
    pickerOpen: pickerAfter !== null,
    select: setSelectedId,
    focusAfter,
    openSheet: setSheetId,
    closePicker: () => setPickerAfter(null),
    pick,
    pickBlueprint,
    exitDialogue,
    backspaceAtStart,
    remove,
    /** Text edits coalesce in undo history (800 ms, same block); other changes are boundaries. */
    change: (block: Block) =>
      update((c) => replaceBlock(c, block), { kind: 'typing', blockId: block.id }),
    toggleBeat: (id: string) => update((c) => toggleBeatStop(c, id)),
    move: (id: string, delta: -1 | 1) => update((c) => moveBlock(c, id, delta)),
  };
}
