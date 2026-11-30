// The pinned `+ Insert` button of the docked bar and its small popover (Speaker line, Scene
// break, Interactive cue). The button refuses focus so the keyboard and caret survive the tap.
import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { StringKey } from '../i18n/i18n.ts';
import type { ToolId } from '../store/writer-prefs.ts';
import { MIN_TOUCH } from '../ui/a11y.ts';
import { Glyph, type GlyphName } from '../ui/Glyph.tsx';
import { tapFeedback } from '../ui/haptics.ts';
import { Press } from '../ui/Press.tsx';
import { makeStyles, useTheme } from '../ui/theme.tsx';
import { Txt } from '../ui/Txt.tsx';
import { lift, radius, space } from '../ui/tokens.ts';

export type InsertChoice = 'prose' | 'dialogue' | 'scene-break' | 'gimmick';

/** Insert popover entries, each routed through the existing add-block tool handler. */
export const INSERT_ITEMS: readonly {
  tool: ToolId;
  label: StringKey;
  icon: GlyphName;
  testID: string;
}[] = [
  {
    tool: 'addDialogue',
    label: 'editor.insert.speaker',
    icon: 'message-square',
    testID: 'insert-dialogue',
  },
  {
    tool: 'addScene',
    label: 'editor.insert.scene',
    icon: 'more-horizontal',
    testID: 'insert-scene-break',
  },
  { tool: 'addGimmick', label: 'editor.insert.cue', icon: 'zap', testID: 'insert-gimmick' },
];

const WIDTH = 210;
const ROW = 44;

const useStyles = makeStyles((t) => ({
  btn: {
    minHeight: MIN_TOUCH,
    paddingHorizontal: space.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  menu: {
    position: 'absolute',
    width: WIDTH,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    backgroundColor: t.colors.surfaceElevated,
    borderColor: t.colors.hairline,
  },
  item: {
    height: ROW,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.md,
    gap: space.sm,
  },
  rule: { borderTopWidth: 1, borderColor: t.colors.hairline },
  label: { flex: 1 },
}));

export interface InsertMenuProps {
  tools: readonly ToolId[];
  onTool(id: ToolId): void;
}

export function InsertMenu(p: InsertMenuProps): ReactNode {
  const s = useStyles();
  const { dark } = useTheme();
  const { t } = useI18n();
  const win = useWindowDimensions();
  const anchor = useRef<ComponentRef<typeof View>>(null);
  const [at, setAt] = useState<{ bottom: number; left: number } | null>(null);
  const items = INSERT_ITEMS.filter((i) => p.tools.includes(i.tool));
  if (items.length === 0) return null;
  const open = (): void => {
    tapFeedback();
    anchor.current?.measureInWindow((x, y, w) =>
      setAt({
        left: Math.min(Math.max(space.xs, x + w - WIDTH), win.width - WIDTH - space.xs),
        bottom: win.height - y + 4,
      }),
    );
  };
  return (
    <View ref={anchor} collapsable={false}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('editor.insertA11y')}
        accessibilityState={{ expanded: at !== null }}
        focusable={false}
        onPress={open}
        testID="insert-button"
        style={s.btn}
      >
        <Glyph name="plus" size={16} color="accent" />
        <Txt variant="meta" color="accent" style={{ fontWeight: '600' }}>
          {t('editor.insert')}
        </Txt>
      </Pressable>
      {at ? (
        <Modal visible transparent animationType="fade" onRequestClose={() => setAt(null)}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setAt(null)}
            accessibilityLabel={t('common.closeMenu')}
            testID="insert-backdrop"
          />
          <View
            accessibilityRole="menu"
            style={[s.menu, lift(dark, 2), { bottom: at.bottom, left: at.left }]}
          >
            {items.map((item, i) => (
              <Press
                key={item.tool}
                accessibilityRole="menuitem"
                accessibilityLabel={t(item.label)}
                testID={item.testID}
                onPress={() => {
                  setAt(null);
                  p.onTool(item.tool);
                }}
                style={[s.item, i > 0 && s.rule]}
              >
                <Txt variant="body" style={s.label} numberOfLines={1}>
                  {t(item.label)}
                </Txt>
                <Glyph name={item.icon} size={16} color="inkSecondary" />
              </Press>
            ))}
          </View>
        </Modal>
      ) : null}
    </View>
  );
}
