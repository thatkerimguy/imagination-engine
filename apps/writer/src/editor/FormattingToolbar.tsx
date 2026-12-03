// The ONE docked 48dp Folio bar shared by chapters and notes: scrollable formatting on the left, a
// hairline divider, then the pinned `+ Insert` popover and (Android, keyboard up) a Hide keyboard
// button. Buttons refuse focus so the keyboard and the TextInput selection survive a tap.
import { memo, type ReactNode } from 'react';
import { Keyboard, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { ToolId } from '../store/writer-prefs.ts';
import { MIN_TOUCH } from '../ui/a11y.ts';
import type { GlyphName } from '../ui/Glyph.tsx';
import { radius, space } from '../ui/tokens.ts';
import { makeStyles } from '../ui/theme.tsx';
import { InsertMenu } from './InsertBar.tsx';
import { ToolbarFace } from './ToolbarFace.tsx';
import { toolbarBottomPad } from './keyboard-offset.ts';
import {
  ADD_TOOLS,
  FACES,
  type Face,
  LABELS,
  nextHeadingTool,
  stripTools,
  TEXT_TOOLS,
} from './toolbar-faces.ts';

type Align = 'left' | 'center' | 'right';

/** The single heading button shows the live level (H1/H2/H3) and a plain `H` while off. */
const HEADING_FACES: Record<'h0' | 'h1' | 'h2' | 'h3', Face> = {
  h0: { text: 'H', badge: true },
  h1: FACES.h1,
  h2: FACES.h2,
  h3: FACES.h3,
};
const activeHeading = (a: Partial<Record<ToolId, boolean>>): 'h0' | 'h1' | 'h2' | 'h3' =>
  a.h1 ? 'h1' : a.h2 ? 'h2' : a.h3 ? 'h3' : 'h0';

export interface FormattingToolbarProps {
  order: ToolId[];
  hidden: ToolId[];
  active: Partial<Record<ToolId, boolean>>;
  align: Align;
  disabledText?: boolean;
  onTool(id: ToolId): void;
  /** Shows the `@` Story Bible button (chapters only). */
  onMention?(): void;
  /** Extra bottom margin so the bar rides on the keyboard (from useKeyboardDock). */
  keyboardOffset?: number;
  /** While open the keyboard covers the nav bar, so the safe-area padding is dropped. */
  keyboardOpen?: boolean;
}

export const toolLabel = (id: ToolId): string => LABELS[id];

const useStyles = makeStyles((t) => ({
  bar: {
    minHeight: MIN_TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: t.colors.surface,
    borderTopWidth: 1,
    borderColor: t.colors.hairline,
  },
  scroll: { flex: 1 },
  content: { paddingLeft: space.xxs, paddingRight: 12, alignItems: 'center' },
  divider: { width: 1, height: 24, backgroundColor: t.colors.hairline },
  btn: {
    minWidth: MIN_TOUCH,
    height: MIN_TOUCH,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  on: { backgroundColor: t.colors.surfaceTint },
  off: { opacity: 0.38 },
}));

function FormattingToolbarImpl(p: FormattingToolbarProps): ReactNode {
  const s = useStyles();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const strip = stripTools(p.order, p.hidden, p.onMention !== undefined);
  const addTools = p.order.filter((id) => ADD_TOOLS.has(id) && !p.hidden.includes(id));
  const headingOn = !!(p.active.h1 || p.active.h2 || p.active.h3);
  return (
    <View
      style={[
        s.bar,
        {
          paddingBottom: toolbarBottomPad(Platform.OS, insets.bottom, !!p.keyboardOpen),
          marginBottom: p.keyboardOffset ?? 0,
        },
      ]}
      testID="formatting-toolbar"
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="always"
        style={s.scroll}
        contentContainerStyle={s.content}
      >
        {strip.map((id) =>
          id === 'heading' ? (
            <Btn
              key={id}
              testID="tool-heading"
              label={t('editor.heading')}
              face={HEADING_FACES[activeHeading(p.active)]}
              on={headingOn}
              disabled={!!p.disabledText}
              onPress={() => p.onTool(nextHeadingTool(p.active))}
            />
          ) : id === 'mention' ? (
            <Btn
              key={id}
              testID="tool-mention"
              label={t('editor.mention')}
              face={{ text: '@' }}
              on={false}
              onPress={() => p.onMention?.()}
            />
          ) : (
            <ToolButton key={id} id={id} {...p} />
          ),
        )}
      </ScrollView>
      <View style={s.divider} />
      <InsertMenu tools={addTools} onTool={p.onTool} />
      {Platform.OS === 'android' && p.keyboardOpen ? (
        <Btn
          testID="hide-keyboard"
          label={t('editor.hideKeyboard')}
          face={{ icon: 'chevron-down' }}
          on={false}
          onPress={() => Keyboard.dismiss()}
        />
      ) : null}
    </View>
  );
}

export const FormattingToolbar = memo(FormattingToolbarImpl);

interface BtnProps {
  label: string;
  face: Face;
  on: boolean;
  disabled?: boolean;
  testID: string;
  onPress(): void;
}

function Btn(p: BtnProps): ReactNode {
  const s = useStyles();
  const color = p.on ? 'accent' : 'inkSecondary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={p.label}
      accessibilityState={{ selected: p.on, disabled: !!p.disabled }}
      disabled={p.disabled}
      focusable={false}
      onPress={p.onPress}
      testID={p.testID}
      style={({ pressed }) => [s.btn, (p.on || pressed) && s.on, p.disabled && s.off]}
    >
      <ToolbarFace face={p.face} color={color} />
    </Pressable>
  );
}

function ToolButton(p: FormattingToolbarProps & { id: ToolId }): ReactNode {
  const s = useStyles();
  const { id } = p;
  const face = FACES[id];
  const shown: Face = id === 'align' ? { icon: `align-${p.align}` as GlyphName } : face;
  const on = !!p.active[id];
  const disabled = !!p.disabledText && TEXT_TOOLS.has(id);
  const color = on ? 'accent' : 'inkSecondary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={LABELS[id]}
      accessibilityState={{ selected: on, disabled }}
      disabled={disabled}
      focusable={false}
      onPress={() => p.onTool(id)}
      testID={`tool-${id}`}
      style={({ pressed }) => [s.btn, (on || pressed) && s.on, disabled && s.off]}
    >
      <ToolbarFace face={shown} color={color} />
    </Pressable>
  );
}

export { COLOR_PRESETS, ColorSwatchRow } from './ColorSwatchRow.tsx';
