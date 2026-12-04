// The unified editor stream shared by chapters and notes: consecutive plain prose blocks edit as
// one continuous RichSurface run (single tap = caret), interleaved with atomic dialogue,
// scene-break and — in Interactive Studio — cue cards. Classic Novel hides cues without ever
// dropping them (see prose-runs.ts). Rows are memoized with id-taking, ref-stable handlers.
import type { Block } from '@kn/core';
import { memo, useMemo, useRef, type ReactNode } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import type { ChapterStyles } from '../store/chapter-styles.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { newBlockId } from '../store/ids.ts';
import { BlockStrip, LineAboveContext } from './BlockStrip.tsx';
import { needsLineAbove, needsSpaceBelow } from './line-above.ts';
import { BlockView, type BlockViewProps } from './BlockView.tsx';
import type { ProseBlock } from './block-types.ts';
import { isBridgingEmptyRun } from './flow.ts';
import type { Selection } from './inline-edit.ts';
import { ProseRun, type RunSegment } from './ProseRun.tsx';
import { blocksToSegments, type EditorSegment } from './prose-runs.ts';
import type { SurfaceTools } from './use-surface-tools.ts';

type RowHandlers = Pick<
  BlockViewProps,
  | 'onSelect'
  | 'onChange'
  | 'onOpenGimmick'
  | 'onExitDialogue'
  | 'onToggleBeat'
  | 'onMove'
  | 'onDelete'
  | 'onSelectionChange'
>;

export interface UnifiedBlocksProps extends RowHandlers {
  blocks: readonly Block[];
  selectedId: string | null;
  focusId: string | null;
  styles: ChapterStyles;
  /** Shows cue cards for chapters; notes keep cues hidden (not dropped). */
  includeCues: boolean;
  samsungSafeIme?: boolean;
  forcedSelection(blockId: string): Selection | undefined;
  onLayout(id: string, y: number): void;
  onRunChange(run: RunSegment, markdown: string): void;
  /** Inserts an empty prose block at this block index and focuses it (omitted: notes, no strip). */
  onInsertProseAt?(index: number): void;
  onBackspaceAtStart?(run: RunSegment): void;
  tools: SurfaceTools;
}

/** A prose block that keeps its own surface: block styles (heading, align, colour…) or a voice. */
export function isStandaloneProse(b: ProseBlock, styles: ChapterStyles): boolean {
  if (b.style && b.style !== 'body') return true;
  const s = styles[b.id];
  return !!s && Object.entries(s).some(([k, v]) => k !== 'raw' && v !== undefined);
}

const INSERT_STRIP = 6;

/** The segment wrapper owns `onLayout`, so y stays relative to the ScrollView. */
const AtomicRow = memo(function AtomicRow(p: BlockViewProps): ReactNode {
  return <BlockView {...p} />;
});

/** Quiet borderless 6dp strip above a card with no prose line above it (hitSlop widens the tap). */
function InsertAbove(p: { blockId: string; onPress(): void }): ReactNode {
  const { t } = useI18n();
  return (
    <Pressable
      onPress={p.onPress}
      hitSlop={{ top: 10, bottom: 6 }}
      accessibilityRole="button"
      accessibilityLabel={t('blocks.insertAbove')}
      testID={`insert-above-${p.blockId}`}
      style={{ height: INSERT_STRIP, backgroundColor: 'transparent' }}
    />
  );
}

export function UnifiedBlocks(p: UnifiedBlocksProps): ReactNode {
  const { blocks, styles, includeCues, tools } = p;
  // Blank means blank: with nothing to show, one empty run fills the screen. The first keystroke
  // creates the block under this same id, so the surface (and its focus) is never remounted.
  const blankId = useRef(newBlockId()).current;
  const { height } = useWindowDimensions();
  const real = useMemo(
    () =>
      blocksToSegments(blocks, { includeCues, standalone: (b) => isStandaloneProse(b, styles) }),
    [blocks, styles, includeCues],
  );
  const blank = real.length === 0;
  const emptyChapter =
    includeCues &&
    (blank || (blocks.length === 1 && blocks[0]?.kind === 'prose' && blocks[0].text.trim() === ''));
  const segments = useMemo<EditorSegment[]>(
    () => (blank ? [blankRun(blankId)] : real),
    [blank, blankId, real],
  );
  const runs = useMemo(
    () => segments.filter((s): s is RunSegment => s.kind === 'prose-run'),
    [segments],
  );
  tools.setRuns(runs);

  const trailingRun = runs[runs.length - 1];
  const focusTrailing = (): void => {
    if (!trailingRun) return;
    const lastBlockId = trailingRun.blockIds[trailingRun.blockIds.length - 1] ?? trailingRun.id;
    p.onSelect(lastBlockId);
    tools.focusBlock(lastBlockId);
  };

  const insertAbove = (id: string): void => {
    const at = blocks.findIndex((x) => x.id === id);
    if (at >= 0) p.onInsertProseAt?.(at);
  };

  return (
    <>
      {segments.map((seg, idx) => {
        if (seg.kind === 'prose-run') {
          const forcedBlockId = seg.blockIds.find((id) => p.forcedSelection(id));
          const selected =
            p.selectedId && seg.blockIds.includes(p.selectedId) ? p.selectedId : null;
          const block = selected ? blocks.find((b) => b.id === selected) : undefined;
          const bridging = isBridgingEmptyRun(segments, idx);
          const singleBlock = seg.single
            ? blocks.find((b): b is ProseBlock => b.id === seg.blockIds[0] && b.kind === 'prose')
            : undefined;
          return (
            <View
              key={seg.id}
              onLayout={(e) => seg.blockIds.forEach((id) => p.onLayout(id, e.nativeEvent.layout.y))}
            >
              <ProseRun
                run={seg}
                blockStyle={seg.single ? styles[seg.id] : undefined}
                proseStyle={singleBlock?.style}
                selectedId={selected}
                autoFocus={blank || seg.blockIds.some((id) => id === p.focusId)}
                bridging={bridging}
                emptyChapter={emptyChapter}
                samsungSafeIme={p.samsungSafeIme}
                forcedBlockId={forcedBlockId}
                forcedSel={forcedBlockId ? p.forcedSelection(forcedBlockId) : undefined}
                onRunChange={p.onRunChange}
                onSelect={p.onSelect}
                onSelectionChange={p.onSelectionChange}
                onBackspaceAtStart={p.onBackspaceAtStart}
                onHandle={tools.onHandle}
                onFocusRun={tools.onFocusRun}
                onActiveFormats={tools.onActiveFormats}
              />
              {block ? (
                <BlockStrip
                  block={block}
                  onChange={p.onChange}
                  onToggleBeat={p.onToggleBeat}
                  onMove={p.onMove}
                  onDelete={p.onDelete}
                />
              ) : null}
            </View>
          );
        }
        const b = seg.block;
        return (
          <View
            key={seg.id}
            onLayout={(e) => p.onLayout(b.id, e.nativeEvent.layout.y)}
            style={
              p.onInsertProseAt && needsSpaceBelow(segments, idx)
                ? { paddingBottom: INSERT_STRIP }
                : undefined
            }
          >
            {p.onInsertProseAt && needsLineAbove(segments, idx) ? (
              <InsertAbove blockId={b.id} onPress={() => insertAbove(b.id)} />
            ) : null}
            <LineAboveContext.Provider value={p.onInsertProseAt ? () => insertAbove(b.id) : null}>
              <AtomicRow
                block={b}
                selected={p.selectedId === b.id}
                autoFocus={p.focusId === b.id}
                blockStyle={styles[b.id]}
                samsungSafeIme={p.samsungSafeIme}
                selection={p.forcedSelection(b.id)}
                onSelect={p.onSelect}
                onChange={p.onChange}
                onOpenGimmick={p.onOpenGimmick}
                onExitDialogue={p.onExitDialogue}
                onToggleBeat={p.onToggleBeat}
                onMove={p.onMove}
                onDelete={p.onDelete}
                onSelectionChange={p.onSelectionChange}
              />
            </LineAboveContext.Provider>
          </View>
        );
      })}
      {trailingRun ? (
        <Pressable
          onPress={focusTrailing}
          accessible={false}
          testID="trailing-canvas-spacer"
          style={{
            minHeight: Math.round(height * 0.35),
            flexGrow: 1,
            backgroundColor: 'transparent',
          }}
        />
      ) : null}
    </>
  );
}

/** The empty canvas' stand-in run (see `useUnifiedEditing.onRunChange` for how it becomes real). */
export const blankRun = (id: string): RunSegment => ({
  kind: 'prose-run',
  id,
  blockIds: [id],
  markdown: '',
  single: true,
});
