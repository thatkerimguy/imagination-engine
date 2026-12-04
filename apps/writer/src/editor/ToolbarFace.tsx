// One 24×22dp face box for every bar button: Feather glyphs and typographic marks share the same
// 2px-ish stroke weight, centre line and colour roles so the strip reads as a single family.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Glyph } from '../ui/Glyph.tsx';
import type { InkRole } from '../ui/Txt.tsx';
import { Txt } from '../ui/Txt.tsx';
import { makeStyles, useTheme } from '../ui/theme.tsx';
import type { Face } from './toolbar-faces.ts';

export const FACE_SIZE = 22;
/** Feather glyph size; typographic marks are sized to match its optical cap-height. */
const ICON_SIZE = 18;

const useStyles = makeStyles((t) => ({
  box: { minWidth: 24, height: FACE_SIZE, alignItems: 'center', justifyContent: 'center' },
  letter: {
    fontSize: 19,
    lineHeight: 22,
    fontWeight: '700',
    textAlign: 'center',
    includeFontPadding: false,
  },
  quote: {
    fontSize: 22,
    lineHeight: 24,
    marginTop: 4,
    fontWeight: '700',
    textAlign: 'center',
    includeFontPadding: false,
  },
  badge: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.2,
    includeFontPadding: false,
  },
  pill: {
    position: 'absolute',
    left: 1,
    right: 1,
    top: 1,
    bottom: 1,
    borderRadius: 5,
    backgroundColor: t.colors.warm,
    opacity: 0.55,
  },
  strike: {
    position: 'absolute',
    left: 3,
    right: 3,
    top: 10.5,
    height: 1.8,
    borderRadius: 1,
  },
  // fgColor `A` sits above the 2.5px accent bar so the two never collide.
  colorLetter: {
    fontSize: 18,
    lineHeight: 20,
    marginBottom: 2,
    fontWeight: '700',
    textAlign: 'center',
    includeFontPadding: false,
  },
  bar: {
    position: 'absolute',
    left: 3,
    right: 3,
    bottom: 0,
    height: 2.5,
    borderRadius: 1,
    backgroundColor: t.colors.accent,
  },
}));

export function ToolbarFace(p: { face: Face; color: InkRole }): ReactNode {
  const s = useStyles();
  const { colors } = useTheme();
  const { face, color } = p;
  if ('icon' in face) {
    return (
      <View style={s.box}>
        <Glyph name={face.icon} size={ICON_SIZE} color={color} />
      </View>
    );
  }
  if ('mark' in face) {
    const mark = face.mark;
    return (
      <View style={s.box}>
        {mark === 'highlight' ? <View style={s.pill} /> : null}
        <Txt
          style={mark === 'quote' ? s.quote : mark === 'fgColor' ? s.colorLetter : s.letter}
          color={color}
        >
          {mark === 'quote' ? '“' : mark === 'strike' ? 'S' : 'A'}
        </Txt>
        {mark === 'strike' ? <View style={[s.strike, { backgroundColor: colors[color] }]} /> : null}
        {mark === 'fgColor' ? <View style={s.bar} /> : null}
      </View>
    );
  }
  return (
    <View style={s.box}>
      <Txt style={face.badge ? s.badge : s.letter} color={color}>
        {face.text}
      </Txt>
    </View>
  );
}
