// Chapter editing screen (bar, metrics, blocks, toolbar, sheets); Focus Mode leaves page + Exit.
import type { ChapterDocument } from '@kn/core';
import { useCallback, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { TeaserSheet } from '../teaser/TeaserSheet.tsx';
import { createBlock } from '../store/chapter-ops.ts';
import { shareJson } from '../export/share-json';
import type { ChapterDraft } from '../store/use-chapter-draft.ts';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { handleBackPress } from '../ui/back-layers.ts';
import { Txt } from '../ui/Txt.tsx';
import { useWriterPrefs } from '../ui/theme.tsx';
import { useBackIntercept } from '../ui/use-back-intercept.ts';
import { useLayoutClass } from '../ui/use-layout-class.ts';
import { useEditorTypography } from '../ui/typography.ts';
import { FOCUS_BOTTOM_PAD, useStyles } from './chapter-editor-styles.ts';
import { ChapterFooter } from './ChapterFooter.tsx';
import { chapterMenu, ColorPopover, EditorTopBar } from './EditorChrome.tsx';
import { EditorQol } from './EditorQol.tsx';
import { EditorSheets, type EditorSheet } from './EditorSheets.tsx';
import { FindReplaceBar } from './FindReplaceBar.tsx';
import { FormattingToolbar } from './FormattingToolbar.tsx';
import { FOCUS_EXIT_CLEARANCE, FocusExitPill } from './LayoutPrefsSheet.tsx';
import { insertBlockAt, previewStartId } from './line-above.ts';
import { MetricsRibbon } from './MetricsRibbon.tsx';
import { ReferencePane } from './ReferencePane.tsx';
import { useBlockHandlers } from './use-block-handlers.ts';
import { formatShortcuts, useEditorShortcuts } from './use-editor-shortcuts.ts';
import { useKeyboardDock } from './use-keyboard-dock';
import { useLiveMetrics } from './use-live-metrics.ts';
import { useRibbonCollapse } from './use-ribbon-collapse.ts';
import { useScrolledFlag } from './use-scrolled-flag.ts';
import { useStoryBible } from './use-story-bible.ts';
import { useEditorCore } from './use-unified-editing.ts';
import { UnifiedBlocks } from './UnifiedBlocks.tsx';

export interface ChapterEditorProps {
  novelId?: string;
  chapter: ChapterDocument;
  draft: ChapterDraft;
  onBack(): void;
  /** Starts Preview, at the selected block when there is one. */
  onPreview(blockId: string | null): void;
  onGrowth(): void;
  onAppearance(): void;
  onTrash(): void;
  /** Scrolls to and selects this block once laid out (Search deep links). */
  initialBlockId?: string;
}
export function ChapterEditor(p: ChapterEditorProps): ReactNode {
  const { chapter, draft } = p;
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const typo = useEditorTypography();
  const [prefs] = useWriterPrefs();
  const { a, f, u } = useEditorCore({
    blocks: chapter.blocks,
    draft,
    hiddenTools: prefs.hiddenTools,
    defaultAlign: typo.defaultAlign,
  });
  const fromId = previewStartId(chapter.blocks, a.selectedId);
  const preview = () => p.onPreview(fromId);
  const insertProseAt = (index: number): void => {
    const block = createBlock('prose');
    draft.update((c) => insertBlockAt(c, index, block));
    a.focusAfter(block.id, { start: 0, end: 0 });
  };
  const [sheet, setSheet] = useState<EditorSheet>(null);
  const [findOpen, setFindOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [scrolled, onScroll, scrollY] = useScrolledFlag();
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const cls = useLayoutClass();
  const [refOpen, setRefOpen] = useState(false);
  const [reading, setReading] = useState(false);
  const [teaserOpen, setTeaserOpen] = useState(false);
  const bible = useStoryBible(f, chapter.blocks, a.selectedId, draft.update, p.novelId);
  const pane = refOpen && cls === 'expanded';
  const metrics = useLiveMetrics(chapter.blocks);
  const dock = useKeyboardDock();
  const ribbon = useRibbonCollapse(dock.keyboardOpen);
  const layers = [
    { open: f.colorFor !== null, close: f.closeColor },
    { open: findOpen, close: () => setFindOpen(false) },
    { open: bible.visible, close: bible.close },
    { open: reading, close: () => setReading(false) },
    { open: pane, close: () => setRefOpen(false) },
    { open: focusMode, close: () => setFocusMode(false) },
  ];
  useBackIntercept(layers);
  const h = useBlockHandlers(a, scroller, p.initialBlockId, scrollY);
  useEditorShortcuts({
    ...formatShortcuts(u.onTool, draft),
    find: () => setFindOpen((o) => !o),
    preview,
    shortcuts: () => setSheet('shortcuts'),
    escape: () => (sheet ? setSheet(null) : void handleBackPress(layers, false)),
  });
  const openAnalysis = useCallback(() => setSheet('analysis'), []);
  const openMetrics = useCallback(() => setSheet('metrics'), []);
  const chrome = !focusMode;
  return (
    <View style={s.screen} onLayout={dock.onRootLayout}>
      {chrome ? (
        <EditorTopBar
          words={metrics.words}
          status={draft.status}
          scrolled={scrolled}
          canUndo={draft.canUndo}
          canRedo={draft.canRedo}
          onBack={p.onBack}
          onStats={() => setSheet('analysis')}
          ribbonOpen={!ribbon.collapsed}
          onToggleRibbon={prefs.showMetricsRibbon ? ribbon.toggle : undefined}
          onUndo={draft.undo}
          onRedo={draft.redo}
          onPreview={preview}
          onPreviewFromHere={fromId ? () => p.onPreview(fromId) : undefined}
          onPreviewFromStart={() => p.onPreview(null)}
          referenceOpen={refOpen}
          onReference={() => setRefOpen((o) => !o)}
          menu={chapterMenu(setSheet, {
            growth: p.onGrowth,
            find: () => setFindOpen(true),
            focus: () => setFocusMode(true),
            exportJson: () => void shareJson(`${chapter.id}.json`, chapter),
            trash: p.onTrash,
            readAloud: () => setReading(true),
            storyBible: bible.open,
            teaser: () => setTeaserOpen(true),
          })}
        />
      ) : null}
      {chrome && prefs.showMetricsRibbon ? (
        <MetricsRibbon
          metrics={metrics}
          visible={prefs.visibleMetrics}
          collapsed={ribbon.collapsed}
          onOpenAnalysis={openAnalysis}
          onCustomize={openMetrics}
        />
      ) : null}
      {chrome ? (
        <EditorQol
          blocks={chapter.blocks}
          reading={reading}
          onStopReading={() => setReading(false)}
          onActiveBlock={(i) => chapter.blocks[i] && h.jump(chapter.blocks[i].id)}
          bible={bible}
        />
      ) : null}
      {findOpen && chrome ? (
        <FindReplaceBar
          chapter={chapter}
          onApply={(next) => draft.update(() => next)}
          onJump={h.jump}
          onClose={() => setFindOpen(false)}
        />
      ) : null}
      <View style={[s.flex, s.row]}>
        <View style={s.flex}>
          <ScrollView
            ref={scroller}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[
              s.content,
              { paddingHorizontal: typo.margin },
              cls !== 'compact' && s.measure,
              focusMode && {
                paddingTop: insets.top + FOCUS_EXIT_CLEARANCE,
                paddingBottom: FOCUS_BOTTOM_PAD,
              },
            ]}
            scrollEventThrottle={32}
            onScroll={onScroll}
            testID="chapter-stream"
          >
            <Txt
              variant="title"
              style={[s.title, { fontFamily: typo.fontFamily }]}
              accessibilityRole="header"
            >
              {chapter.title}
            </Txt>
            <UnifiedBlocks
              {...h}
              blocks={chapter.blocks}
              selectedId={a.selectedId}
              focusId={a.focusId}
              styles={draft.styles}
              includeCues={u.includeCues}
              samsungSafeIme={prefs.samsungSafeIme}
              forcedSelection={f.forcedSelection}
              onSelectionChange={f.onSelectionChange}
              onRunChange={u.onRunChange}
              onInsertProseAt={insertProseAt}
              tools={u.tools}
            />
            <ChapterFooter hidden={focusMode} onOutline={() => setSheet('outline')} />
          </ScrollView>
          {chrome && f.colorFor ? (
            <ColorPopover channel={f.colorFor} onPick={f.pickColor} onClose={f.closeColor} />
          ) : null}
          {chrome ? (
            <FormattingToolbar
              order={prefs.toolbarOrder}
              hidden={u.hiddenTools}
              active={u.active}
              align={f.align}
              disabledText={!f.textSelected}
              onTool={u.onTool}
              onMention={bible.open}
              keyboardOpen={dock.keyboardOpen}
            />
          ) : null}
          <dock.Spacer />
        </View>
        {pane && chrome ? (
          <ReferencePane
            blocks={chapter.blocks}
            styles={draft.styles}
            onJump={h.jump}
            onClose={() => setRefOpen(false)}
          />
        ) : null}
      </View>
      {focusMode ? <FocusExitPill onExit={() => setFocusMode(false)} /> : null}
      <TeaserSheet
        visible={teaserOpen}
        chapter={chapter}
        recordMode
        onClose={() => setTeaserOpen(false)}
      />
      <EditorSheets
        sheet={sheet}
        setSheet={setSheet}
        chapter={chapter}
        draft={draft}
        metrics={metrics}
        jump={h.jump}
        focusMode={focusMode}
        setFocusMode={setFocusMode}
        onAppearance={p.onAppearance}
        actions={a}
        format={f}
      />
    </View>
  );
}
