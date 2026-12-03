// One 20dp face box for every bar button: Feather glyphs and typographic marks share the same
// 2px-ish stroke weight, centre line and colour roles so the strip reads as a single family.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Glyph } from '../ui/Glyph.tsx';
import type { InkRole } from '../ui/Txt.tsx';
import { Txt } from '../ui/Txt.tsx';
import { makeStyles, useTheme } from '../ui/theme.tsx';
import type { Face } from './toolbar-faces.ts';

export const FACE_SIZE = 20;

const useStyles = makeStyles((t) => ({
  box: { width: FACE_SIZE + 4, height: FACE_SIZE, alignItems: 'center', justifyContent: 'center' },
  letter: {
    fontSize: 16,
    lineHeight: FACE_SIZE,
    fontWeight: '700',
    textAlign: 'center',
    includeFontPadding: false,
  },
  quote: { fontSize: 26, lineHeight: FACE_SIZE + 8, fontWeight: '700', textAlign: 'center' },
  badge: { fontSize: 13, lineHeight: FACE_SIZE, fontWeight: '700', letterSpacing: -0.2 },
  pill: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 3,
    bottom: 3,
    borderRadius: 4,
    backgroundColor: t.colors.warm,
    opacity: 0.55,
  },
  strike: {
    position: 'absolute',
    left: 1,
    right: 1,
    top: FACE_SIZE / 2 - 0.5,
    height: 1.75,
    borderRadius: 1,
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
        <Glyph name={face.icon} size={FACE_SIZE - 2} color={color} />
      </View>
    );
  }
  if ('mark' in face) {
    const mark = face.mark;
    return (
      <View style={s.box}>
        {mark === 'highlight' ? <View style={s.pill} /> : null}
        <Txt style={mark === 'quote' ? s.quote : s.letter} color={color}>
          {mark === 'quote' ? '“' : mark === 'strike' ? 'S' : 'A'}
        </Txt>
        {mark === 'strike' ? (
          <View style={[s.strike, { backgroundColor: colors[color] }]} />
        ) : null}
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
