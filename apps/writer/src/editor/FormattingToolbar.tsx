// The ONE docked 48dp Folio bar shared by chapters and notes: scrollable formatting on the left, a
// hairline divider, then the pinned `+ Insert` popover and (Android, keyboard up) a Hide keyboard
// button. Buttons refuse focus so the keyboard and the TextInput selection survive a tap.
import { memo, type ReactNode } from 'react';
import { Keyboard, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { ToolId } from '../store/writer-prefs.ts';
import { MIN_TOUCH } from '../ui/a11y.ts';
import { Glyph, type GlyphName } from '../ui/Glyph.tsx';
import { Txt } from '../ui/Txt.tsx';
import { radius, space } from '../ui/tokens.ts';
import { makeStyles } from '../ui/theme.tsx';
import { InsertMenu } from './InsertBar.tsx';
import { toolbarBottomPad } from './keyboard-offset.ts';
import {
  ADD_TOOLS,
  FACES,
  LABELS,
  nextHeadingTool,
  stripTools,
  TEXT_TOOLS,
} from './toolbar-faces.ts';

type Align = 'left' | 'center' | 'right';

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
  text: { fontSize: 15, lineHeight: 20, fontWeight: '600' },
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
              face={{ text: 'H' }}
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
  face: { icon: GlyphName } | { text: string };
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
      {'icon' in p.face ? <Glyph name={p.face.icon} size={18} color={color} /> : null}
      {'text' in p.face ? (
        <Txt style={s.text} color={color}>
          {p.face.text}
        </Txt>
      ) : null}
    </Pressable>
  );
}

function ToolButton(p: FormattingToolbarProps & { id: ToolId }): ReactNode {
  const s = useStyles();
  const { id } = p;
  const face = FACES[id];
  const glyph: GlyphName | undefined =
    id === 'align' ? `align-${p.align}` : 'icon' in face ? face.icon : undefined;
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
      {glyph ? <Glyph name={glyph} size={18} color={color} /> : null}
      {'text' in face ? (
        <Txt style={s.text} color={color}>
          {face.text}
        </Txt>
      ) : null}
    </Pressable>
  );
}

export { COLOR_PRESETS, ColorSwatchRow } from './ColorSwatchRow.tsx';
