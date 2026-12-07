// Folio book cover: styled with the book's Visual DNA ground, accent spine/rule, and serif title
// typography — or the book's cover art, via its cached 240 × 360 thumbnail.
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Txt } from '../ui/Txt.tsx';
import { radius } from '../ui/tokens.ts';
import { useTheme } from '../ui/theme.tsx';
import { CoverImage } from './CoverImage.tsx';

export function BookCoverThumb({
  title,
  author,
  accent,
  coverBg,
  coverBgLight,
  coverInk,
  coverInkLight,
  coverUri,
  width = 44,
}: {
  title: string;
  author?: string;
  /** Spine & rule colour; defaults to the book's DNA accent or app accent. */
  accent?: string;
  /** Visual DNA ground colour for typographic covers (dark / light). */
  coverBg?: string;
  coverBgLight?: string;
  /** Visual DNA ink colour for typographic cover text (dark / light). */
  coverInk?: string;
  coverInkLight?: string;
  /** Cover art; the cached `.thumb.jpg` is preferred. */
  coverUri?: string;
  /** Cover width in dp (default 44); height keeps the 44 × 62 ratio. */
  width?: number;
}): ReactNode {
  const { colors, dark } = useTheme();
  const [failed, setFailed] = useState<string | null>(null);
  const art = coverUri && failed !== coverUri ? coverUri : null;
  const bg = (dark ? coverBg : (coverBgLight ?? coverBg)) ?? colors.surface;
  const ink = (dark ? coverInk : (coverInkLight ?? coverInk)) ?? colors.ink;
  const spine = accent ?? colors.accent;
  const height = Math.round((width * 62) / 44);
  const large = width >= 96;
  const medium = width >= 64;
  return (
    <View
      style={[
        styles.page,
        { width, height, backgroundColor: bg, borderColor: colors.hairline },
      ]}
      accessible={false}
    >
      {art ? (
        <CoverImage uri={art} style={StyleSheet.absoluteFill} onFail={() => setFailed(art)} />
      ) : (
        <View style={[styles.typo, { paddingLeft: large ? 14 : medium ? 10 : 7, paddingRight: large ? 10 : 5 }]}>
          <View style={[styles.rule, { backgroundColor: spine, width: large ? 22 : 12 }]} />
          <Txt
            variant={large ? 'heading' : 'caption'}
            numberOfLines={large ? 3 : 2}
            style={[
              styles.title,
              {
                color: ink,
                fontSize: large ? 16 : medium ? 11 : 8,
                lineHeight: large ? 20 : medium ? 14 : 10,
              },
            ]}
          >
            {title.trim() || '?'}
          </Txt>
          {large && author ? (
            <Txt
              variant="caption"
              numberOfLines={1}
              style={[styles.author, { color: ink }]}
            >
              {author}
            </Txt>
          ) : null}
        </View>
      )}
      <View style={[styles.spine, { backgroundColor: spine }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    borderRadius: radius.xs,
    borderWidth: 1,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  typo: { flex: 1, justifyContent: 'center', gap: 5 },
  rule: { height: 2, borderRadius: 1, opacity: 0.9 },
  title: { fontWeight: '600', letterSpacing: 0.2 },
  author: { fontSize: 10, lineHeight: 13, opacity: 0.72, marginTop: 2 },
  spine: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
});
