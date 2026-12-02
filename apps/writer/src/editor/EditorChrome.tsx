// Chapter editor chrome: the slim 52dp top bar (Back, `118 words ▾` ribbon pill, Undo, Redo, Play,
// ⋯ menu), the colour popover above the toolbar, and the comment sheet.
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { SaveStatus as SaveState } from '../store/autosave.ts';
import { ActionButton } from '../ui/ActionButton.tsx';
import { hitSlopFor } from '../ui/a11y.ts';
import { Field } from '../ui/Field.tsx';
import { Glyph } from '../ui/Glyph.tsx';
import { IconBtn } from '../ui/IconBtn.tsx';
import { PopoverMenu, type MenuItem } from '../ui/PopoverMenu.tsx';
import { Press } from '../ui/Press.tsx';
import { Sheet } from '../ui/Sheet.tsx';
import { TopBar } from '../ui/TopBar.tsx';
import { useLayoutClass } from '../ui/use-layout-class.ts';
import { Txt } from '../ui/Txt.tsx';
import { radius, space } from '../ui/tokens.ts';
import { makeStyles, useTheme } from '../ui/theme.tsx';
import { ColorSwatchRow } from './FormattingToolbar.tsx';
import { WordPill } from './WordPill.tsx';

export interface EditorTopBarProps {
  words: number;
  status: SaveState;
  scrolled: boolean;
  canUndo: boolean;
  canRedo: boolean;
  menu: readonly MenuItem[];
  onBack(): void;
  onStats(): void;
  /** Word pill toggle for the metrics ribbon; omitted when the ribbon is switched off. */
  ribbonOpen?: boolean;
  onToggleRibbon?(): void;
  onUndo(): void;
  onRedo(): void;
  /** Live Preview; omitted (Classic Novel) hides the play button. */
  onPreview?(): void;
  /** Toggles the split-pane reference drawer (button shown on Expanded windows only). */
  onReference(): void;
  referenceOpen: boolean;
}

const useStyles = makeStyles((t) => ({
  popover: {
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    backgroundColor: t.colors.surface,
    borderTopWidth: 1,
    borderColor: t.colors.hairline,
    gap: space.xxs,
  },
}));

export function EditorTopBar(p: EditorTopBarProps): ReactNode {
  const expanded = useLayoutClass() === 'expanded';
  const { colors } = useTheme();
  const { t } = useI18n();
  return (
    <TopBar
      scrolled={p.scrolled}
      onBack={p.onBack}
      testID="editor-top-bar"
      titleSlot={
        <WordPill
          words={p.words}
          status={p.status}
          ribbonOpen={p.ribbonOpen}
          onToggleRibbon={p.onToggleRibbon}
          onStats={p.onStats}
        />
      }
      actions={
        <View style={styles.actions}>
          <IconBtn
            icon="rotate-ccw"
            box={38}
            accessibilityLabel="Undo"
            onPress={p.onUndo}
            disabled={!p.canUndo}
            testID="undo-button"
          />
          <IconBtn
            icon="rotate-cw"
            box={38}
            accessibilityLabel="Redo"
            onPress={p.onRedo}
            disabled={!p.canRedo}
            testID="redo-button"
          />
          {expanded ? (
            <IconBtn
              icon="sidebar"
              box={38}
              accessibilityLabel={p.referenceOpen ? 'Close reference pane' : 'Open reference pane'}
              active={p.referenceOpen}
              onPress={p.onReference}
              testID="reference-toggle"
            />
          ) : null}
          {p.onPreview ? (
            <Press
              accessibilityRole="button"
              accessibilityLabel={t('nav.preview')}
              onPress={p.onPreview}
              hitSlop={hitSlopFor(78, 32)}
              testID="preview-button"
              style={[
                styles.previewPill,
                { backgroundColor: colors.accentSoft, borderColor: colors.accent },
              ]}
            >
              <Glyph name="play" size={14} color="accent" />
              <Txt variant="label" color="accent" numberOfLines={1}>
                {t('nav.preview')}
              </Txt>
            </Press>
          ) : null}
          <PopoverMenu items={p.menu} accessibilityLabel="More" testID="editor-menu" />
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  previewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 32,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    borderWidth: 1,
    marginHorizontal: 2,
  },
});

type MenuAction =
  | 'analysis'
  | 'growth'
  | 'find'
  | 'outline'
  | 'versions'
  | 'focus'
  | 'layout'
  | 'publish'
  | 'shortcuts'
  | 'exportJson'
  | 'trash'
  | 'readAloud'
  | 'storyBible'
  | 'teaser';

const MENU: readonly (Omit<MenuItem, 'onPress'> & { action: MenuAction })[] = [
  { action: 'analysis', label: 'Text Analysis', icon: 'bar-chart-2', testID: 'menu-analysis' },
  { action: 'growth', label: 'Growth', icon: 'trending-up', testID: 'menu-growth' },
  { action: 'find', label: 'Find & Replace', icon: 'search', testID: 'menu-find' },
  { action: 'outline', label: 'Outline', icon: 'list', testID: 'menu-outline' },
  { action: 'readAloud', label: 'Read aloud', icon: 'volume-2', testID: 'menu-read-aloud' },
  { action: 'storyBible', label: 'Story Bible', icon: 'book-open', testID: 'menu-story-bible' },
  {
    action: 'teaser',
    label: 'Create 9:16 teaser',
    icon: 'smartphone',
    testID: 'menu-create-teaser',
  },
  { action: 'versions', label: 'Version History', icon: 'clock', testID: 'menu-versions' },
  { action: 'focus', label: 'Focus Mode', icon: 'maximize', testID: 'menu-focus' },
  { action: 'layout', label: 'Appearance & Layout', icon: 'sliders', testID: 'menu-layout' },
  { action: 'publish', label: 'Publish…', icon: 'upload-cloud', testID: 'menu-publish' },
  { action: 'shortcuts', label: 'Keyboard shortcuts', icon: 'command', testID: 'menu-shortcuts' },
  { action: 'exportJson', label: 'Export Chapter JSON', icon: 'share', testID: 'export-chapter' },
  {
    action: 'trash',
    label: 'Move Chapter to Trash',
    icon: 'trash-2',
    destructive: true,
    testID: 'menu-trash',
  },
];

/** Items only some editors offer (the Chapter Editor's Read aloud / Story Bible). */
type OptionalAction = 'readAloud' | 'storyBible' | 'teaser';
type MenuHandlers = Record<Exclude<MenuAction, OptionalAction>, () => void> &
  Partial<Record<OptionalAction, () => void>>;

/** The editor's ⋯ menu items, bound to handlers (optional items without a handler are left out). */
export function editorMenu(on: MenuHandlers): MenuItem[] {
  return MENU.flatMap(({ action, ...item }) => {
    const onPress = on[action];
    return onPress ? [{ ...item, onPress }] : [];
  });
}

type SheetAction = 'analysis' | 'outline' | 'versions' | 'layout' | 'publish' | 'shortcuts';

/** editorMenu with every sheet-opening item routed to `openSheet`. */
export function chapterMenu(
  openSheet: (sheet: SheetAction) => void,
  on: Omit<MenuHandlers, SheetAction>,
): MenuItem[] {
  const sheet = (s: SheetAction) => () => openSheet(s);
  return editorMenu({
    ...on,
    analysis: sheet('analysis'),
    outline: sheet('outline'),
    versions: sheet('versions'),
    layout: sheet('layout'),
    publish: sheet('publish'),
    shortcuts: sheet('shortcuts'),
  });
}

export function ColorPopover(p: {
  channel: 'fg' | 'bg';
  onPick(hex: string): void;
  onClose(): void;
}): ReactNode {
  const s = useStyles();
  return (
    <View style={s.popover} testID="color-popover">
      <View style={popoverHead.row}>
        <Txt variant="overline" color="inkSecondary" style={popoverHead.label}>
          {p.channel === 'fg' ? 'Text colour' : 'Background colour'} · writer only
        </Txt>
        <IconBtn icon="x" size={18} accessibilityLabel="Close colours" onPress={p.onClose} />
      </View>
      <ColorSwatchRow onPick={p.onPick} />
    </View>
  );
}

const popoverHead = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { flex: 1 },
});

export function CommentSheet(p: {
  visible: boolean;
  onAdd(note: string): void;
  onClose(): void;
}): ReactNode {
  const [note, setNote] = useState('');
  const add = (): void => {
    p.onAdd(note);
    setNote('');
  };
  return (
    <Sheet
      visible={p.visible}
      title="Add comment"
      subtitle="Private note, never published to readers."
      onClose={p.onClose}
      footer={
        <ActionButton
          label="Add"
          onPress={add}
          disabled={!note.trim()}
          style={{ marginLeft: 'auto' }}
        />
      }
      testID="comment-sheet"
    >
      <Field label="Note" value={note} onChangeText={setNote} multiline autoFocus />
    </Sheet>
  );
}
