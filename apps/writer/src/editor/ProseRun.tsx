// One continuous prose run on a RichSurface. The run reports caret moves in run coordinates;
// this maps them onto (block id, offset in that block) so toolbar formatting, Story Bible
// mentions and find & replace keep working per block, and maps forced selections back.
import { memo, useCallback, useMemo, type ReactNode } from 'react';
import { StyleSheet, Text, View, type TextStyle } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { BlockStyle } from '../store/chapter-styles.ts';
import { useTheme } from '../ui/theme.tsx';
import { space } from '../ui/tokens.ts';
import { useEditorTypography } from '../ui/typography.ts';
import type { ProseBlock } from './block-types.ts';
import type { Selection } from './inline-edit.ts';
import { blockTextStyle, InlineRichText } from './InlineRichText.tsx';
import { locateInRun, PARA, paragraphStarts, type EditorSegment } from './prose-runs.ts';
import { RichSurface } from './RichSurface';
import type { ActiveFormats, RichSurfaceHandle } from './rich-surface-types.ts';

export type RunSegment = Extract<EditorSegment, { kind: 'prose-run' }>;

export interface ProseRunProps {
  run: RunSegment;
  /** Block styles of a standalone (single) run: heading, align, quote, bullet, colours. */
  blockStyle?: BlockStyle;
  /** Voice of a standalone run (whisper / emphasis). */
  proseStyle?: ProseBlock['style'];
  /** The block under the caret when it sits in this run (gets the accent rail). */
  selectedId: string | null;
  autoFocus: boolean;
  /** Empty prose between two attachments collapses to a compact 28 dp tap-slot unless focused. */
  bridging?: boolean;
  /** True on a brand-new empty chapter so the placeholder shows the quiet first-time hint. */
  emptyChapter?: boolean;
  samsungSafeIme?: boolean;
  /** Forced selection of one of the run's blocks, in that block's coordinates. */
  forcedBlockId?: string;
  forcedSel?: Selection;
  onRunChange(run: RunSegment, markdown: string): void;
  onSelect(blockId: string): void;
  onSelectionChange?(blockId: string, sel: Selection): void;
  onBackspaceAtStart?(run: RunSegment): void;
  onHandle(runId: string, handle: RichSurfaceHandle | null): void;
  onFocusRun(runId: string): void;
  onActiveFormats(formats: ActiveFormats): void;
}

/** Run offset → the block it falls in and the offset inside that block. Pure. */
export function toBlockSelection(
  run: RunSegment,
  sel: Selection,
): { blockId: string; sel: Selection } {
  if (run.single || run.blockIds.length === 1) return { blockId: run.blockIds[0]!, sel };
  const a = locateInRun(run.markdown, sel.start);
  const b = locateInRun(run.markdown, sel.end);
  const end =
    b.index === a.index ? b.local : (run.markdown.split('\n\n')[a.index]?.length ?? a.local);
  return { blockId: run.blockIds[a.index] ?? run.blockIds[0]!, sel: { start: a.local, end } };
}

/** A block-local selection → run coordinates (undefined when the block is not in the run). */
export function toRunSelection(
  run: RunSegment,
  blockId: string,
  sel: Selection,
): Selection | undefined {
  const i = run.blockIds.indexOf(blockId);
  if (i < 0) return undefined;
  const base = run.single ? 0 : (paragraphStarts(run.markdown)[i] ?? 0);
  return { start: base + sel.start, end: base + sel.end };
}

function ProseRunImpl(p: ProseRunProps): ReactNode {
  const typo = useEditorTypography();
  const { colors } = useTheme();
  const { t } = useI18n();
  const { run } = p;
  const forced = useMemo(
    () =>
      p.forcedBlockId && p.forcedSel
        ? toRunSelection(run, p.forcedBlockId, p.forcedSel)
        : undefined,
    // Only a NEW forced selection re-targets the caret; later typing must not replay it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [p.forcedBlockId, p.forcedSel],
  );
  const report = useCallback(
    (sel: Selection) => {
      const at = toBlockSelection(run, sel);
      p.onSelect(at.blockId);
      p.onSelectionChange?.(at.blockId, at.sel);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [run, p.onSelect, p.onSelectionChange],
  );
  const bs = p.blockStyle;
  const baseText = blockTextStyle(bs, typo);
  const voiceStyle = useMemo<TextStyle>(
    () => ({
      ...(p.proseStyle === 'whisper' ? { fontStyle: 'italic', color: colors.inkSecondary } : null),
      ...(p.proseStyle === 'emphasis' ? { fontWeight: '700' } : null),
      ...(bs?.quote ? { fontStyle: 'italic', color: bs.fgColor ?? colors.inkSecondary } : null),
      ...(bs?.fgColor ? { color: bs.fgColor } : null),
    }),
    [bs, p.proseStyle, colors],
  );
  const rest = useMemo(() => {
    // The wrapper below draws the quote bar, bullet and fill once; the text must not repeat them.
    const inner: BlockStyle | undefined = bs
      ? { ...bs, quote: undefined, list: undefined, bgColor: undefined }
      : undefined;
    return (
      <View style={{ gap: typo.lineHeight }}>
        {run.markdown
          .split(PARA)
          .map((text, i) =>
            text ? (
              <InlineRichText
                key={i}
                text={text}
                style={inner}
                typography={typo}
                baseStyle={voiceStyle}
              />
            ) : (
              <View key={i} style={{ height: typo.lineHeight }} />
            ),
          )}
      </View>
    );
  }, [run.markdown, typo, bs, voiceStyle]);
  const inRun = p.selectedId !== null && run.blockIds.includes(p.selectedId);
  const compactBridge = !!p.bridging && !inRun;
  return (
    <View style={compactBridge ? styles.bridge : styles.run} testID={`run-${run.id}`}>
      {inRun ? (
        <View style={[styles.rail, { backgroundColor: colors.accent }]} pointerEvents="none" />
      ) : null}
      {wrapChrome(
        <RichSurface
          value={run.markdown}
          rest={rest}
          {...(forced ? { selection: forced } : null)}
          placeholder={
            compactBridge ? '' : t(p.emptyChapter ? 'editor.emptyChapterHint' : 'editor.writeHere')
          }
          autoFocus={p.autoFocus}
          samsungSafeIme={p.samsungSafeIme}
          minHeight={compactBridge ? 28 : (baseText.lineHeight ?? typo.lineHeight)}
          textStyle={[baseText, voiceStyle]}
          plainOnly={
            !!(bs?.quote || p.proseStyle === 'whisper' || (bs?.align && bs.align !== 'left'))
          }
          testID={`prose-text-${run.id}`}
          onChangeText={(md) => p.onRunChange(run, md)}
          onSelectionChange={report}
          onFocus={() => {
            if (!inRun && run.blockIds[0]) p.onSelect(run.blockIds[0]);
            p.onFocusRun(run.id);
          }}
          onBackspaceAtStart={() => p.onBackspaceAtStart?.(run)}
          onActiveFormatsChange={p.onActiveFormats}
          onHandle={(h) => p.onHandle(run.id, h)}
        />,
        bs,
        baseText,
        colors,
      )}
    </View>
  );
}

/** Block-level chrome around the surface: fill, bullet, quote bar (drawn once, outside the text). */
function wrapChrome(
  surface: ReactNode,
  bs: BlockStyle | undefined,
  baseText: TextStyle,
  colors: { ink: string; accent: string },
): ReactNode {
  if (!bs) return surface;
  let out = bs.bgColor ? (
    <View style={{ backgroundColor: bs.bgColor, borderRadius: 4, paddingHorizontal: 4 }}>
      {surface}
    </View>
  ) : (
    surface
  );
  if (bs.list === 'bullet') {
    out = (
      <View style={{ flexDirection: 'row' }}>
        <Text style={[baseText, { color: bs.fgColor ?? colors.ink }]}>{'•  '}</Text>
        <View style={{ flex: 1 }}>{out}</View>
      </View>
    );
  }
  return bs.quote ? (
    <View style={{ borderLeftWidth: 3, borderLeftColor: colors.accent, paddingLeft: space.md }}>
      {out}
    </View>
  ) : (
    out
  );
}

const sameRun = (a: RunSegment, b: RunSegment): boolean =>
  a === b ||
  (a.id === b.id &&
    a.markdown === b.markdown &&
    a.single === b.single &&
    a.blockIds.join() === b.blockIds.join());

/** Memoized by run content (segments are rebuilt per edit): typing re-renders that run only. */
export const ProseRun = memo(ProseRunImpl, (a, b) => {
  const keys = Object.keys(b) as (keyof ProseRunProps)[];
  return keys.every((k) => (k === 'run' ? sameRun(a.run, b.run) : a[k] === b[k]));
});

const styles = StyleSheet.create({
  run: { paddingVertical: 2, backgroundColor: 'transparent', borderWidth: 0 },
  bridge: { paddingVertical: 0, backgroundColor: 'transparent', borderWidth: 0 },
  rail: { position: 'absolute', left: -9, top: 2, bottom: 2, width: 2, borderRadius: 1 },
});
