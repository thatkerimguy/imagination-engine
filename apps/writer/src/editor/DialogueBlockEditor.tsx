// Dialogue: a tracked uppercase speaker name with a 6px colour dot, the serif line beneath.
import { useRef, type ComponentRef, type ReactNode } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { Dot } from '../ui/Page.tsx';
import { useTheme } from '../ui/theme.tsx';
import { type as typeScale } from '../ui/type.ts';
import type { DialogueBlock, InlineEditorProps } from './block-types.ts';
import { shouldExitDialogue } from './flow.ts';
import type { RichEditorExtras } from './ProseBlockEditor.tsx';
import { RichProseInput } from './RichProseInput.tsx';

/** `undefined` = no accent. Stored hexes stay compatible; light themes map to >= 4.5:1 inks. */
const ACCENTS: readonly (string | undefined)[] = [
  undefined,
  '#e0a458',
  '#4fd1c5',
  '#e26d5a',
  '#8fa8ff',
  '#c792ea',
];

const LIGHT_ACCENT: Readonly<Record<string, string>> = {
  '#e0a458': '#8A5300',
  '#4fd1c5': '#00695F',
  '#e26d5a': '#A83228',
  '#8fa8ff': '#2E52A8',
  '#c792ea': '#6F3B96',
};

/** The dialogue block with its speaker accent advanced to the next preset. */
export function cycleAccent(block: DialogueBlock): DialogueBlock {
  const next = ACCENTS[(ACCENTS.indexOf(block.accentColor) + 1) % ACCENTS.length];
  const { id, kind, speaker, text, beatStop } = block;
  const base: DialogueBlock = { id, kind, speaker, text, ...(beatStop ? { beatStop } : {}) };
  return next ? { ...base, accentColor: next } : base;
}

export function DialogueBlockEditor(
  p: InlineEditorProps<DialogueBlock> &
    RichEditorExtras & { onExitDialogue?(id: string, cleanedText: string): void },
): ReactNode {
  const { colors, dark } = useTheme();
  const spokenRef = useRef<ComponentRef<typeof TextInput>>(null);
  const rawAccent = p.block.accentColor;
  const tint = rawAccent
    ? dark
      ? rawAccent
      : (LIGHT_ACCENT[rawAccent.toLowerCase()] ?? rawAccent)
    : colors.inkSecondary;
  const focusSpeaker = p.autoFocus && !p.block.speaker.trim();
  const focusLine = p.autoFocus && !!p.block.speaker.trim();
  return (
    <View>
      <View style={styles.head}>
        <Dot color={tint} />
        <TextInput
          disableFullscreenUI
          autoFocus={focusSpeaker}
          value={p.block.speaker}
          onFocus={p.onSelect}
          onChangeText={(speaker) => p.onChange({ ...p.block, speaker })}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => {
            p.onSelect();
            spokenRef.current?.focus();
          }}
          placeholder="SPEAKER"
          placeholderTextColor={colors.inkMuted}
          selectionColor={colors.accent}
          autoCapitalize="characters"
          accessibilityLabel="Speaker"
          style={[typeScale.overline, styles.speaker, { color: tint }]}
        />
      </View>
      <RichProseInput
        inputRef={spokenRef}
        text={p.block.text}
        blockStyle={p.blockStyle}
        focused={p.focused}
        autoFocus={focusLine}
        placeholder="Line…"
        samsungSafeIme={p.samsungSafeIme}
        selection={p.selection}
        onFocus={p.onSelect}
        onChangeText={(text) => {
          const exit = shouldExitDialogue(p.block.text, text);
          if (exit && p.onExitDialogue) return p.onExitDialogue(p.block.id, exit.cleanedText);
          p.onChange({ ...p.block, text });
        }}
        onSelectionChange={p.onSelectionChange}
        testID={`dialogue-text-${p.block.id}`}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 28 },
  speaker: { flex: 1, padding: 0, letterSpacing: 1.4 },
});
