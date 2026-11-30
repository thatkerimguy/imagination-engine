// `Continue writing`: one tap back into the most recently edited chapter, pinned atop the Library.
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { latestChapter } from '../components/recent-items.ts';
import { readChapterInputs } from '../components/RecentStrip.tsx';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { routes } from '../routes.ts';
import { useRepoQuery } from '../store/context.tsx';
import { Glyph } from '../ui/Glyph.tsx';
import { Press } from '../ui/Press.tsx';
import { Txt } from '../ui/Txt.tsx';
import { radius, space } from '../ui/tokens.ts';
import { useTheme } from '../ui/theme.tsx';
import { relativeTime } from './relative-time.ts';

export function ContinueCard(): ReactNode {
  const { colors } = useTheme();
  const { t, locale } = useI18n();
  const { data } = useRepoQuery('continue-card', async (r) =>
    latestChapter(await readChapterInputs(r)),
  );
  if (!data?.novelId || !data.seasonId) return null;
  const { novelId, seasonId } = data;
  return (
    <Press
      onPress={() => router.push(routes.chapter(novelId, seasonId, data.id))}
      accessibilityRole="button"
      accessibilityLabel={t('library.continueA11y', { chapter: data.title, book: data.book })}
      testID="continue-writing"
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.hairline }]}
    >
      <View style={styles.text}>
        <Txt variant="overline" color="accent">
          {t('library.continue')}
        </Txt>
        <Txt variant="heading" numberOfLines={1}>
          {data.title}
        </Txt>
        <Txt variant="meta" color="inkSecondary" numberOfLines={1}>
          {[data.book, t('library.edited', { when: relativeTime(data.at, Date.now(), locale) })]
            .filter(Boolean)
            .join(' · ')}
        </Txt>
      </View>
      <Glyph name="arrow-right" size={20} color="accent" />
    </Press>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  text: { flex: 1, gap: 2 },
});
