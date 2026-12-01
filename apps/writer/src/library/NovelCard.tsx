// A novel as a literary book row on the shelf: cover, serif title, italic subtitle, quiet meta.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { BookCoverThumb } from '../components/BookCoverThumb.tsx';
import type { NovelSummary } from '../store/repository.ts';
import { Press } from '../ui/Press.tsx';
import { PopoverMenu } from '../ui/PopoverMenu.tsx';
import { Txt } from '../ui/Txt.tsx';
import { radius, space } from '../ui/tokens.ts';
import { useTheme } from '../ui/theme.tsx';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { novelMenuItems } from './novel-menu.ts';
import { relativeTime } from './relative-time.ts';

export function NovelCard({
  novel,
  featured = false,
  onOpen,
  onExport,
  onSettings,
  onDelete,
}: {
  novel: NovelSummary;
  featured?: boolean;
  onOpen(): void;
  onExport(): void;
  onSettings(): void;
  onDelete(): void;
}): ReactNode {
  const { colors } = useTheme();
  const { t, tn, locale, formatNumber } = useI18n();
  const items = novelMenuItems(t, novel.id, { onExport, onSettings, onDelete });
  const meta = [
    tn(`count.${novel.sectionLabel}`, novel.seasonCount),
    tn('count.chapter', novel.chapterCount),
    t('library.words', { n: formatNumber(novel.words) }),
  ].join(' · ');
  const edited = t('library.edited', { when: relativeTime(novel.updatedAt, Date.now(), locale) });
  return (
    <View
      style={[
        featured ? styles.featured : styles.row,
        {
          borderColor: colors.hairline,
          ...(featured ? { backgroundColor: colors.surface } : null),
        },
      ]}
    >
      <Press
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={t('library.openNovel', { title: novel.title })}
        testID={`novel-card-${novel.id}`}
        style={[styles.body, featured && styles.featuredBody]}
      >
        <BookCoverThumb
          title={novel.title}
          author={novel.author}
          width={featured ? 80 : 48}
          {...(novel.accent ? { accent: novel.accent } : {})}
          {...(novel.coverBg ? { coverBg: novel.coverBg } : {})}
          {...(novel.coverInk ? { coverInk: novel.coverInk } : {})}
          {...(novel.coverUri ? { coverUri: novel.coverUri } : {})}
        />
        <View style={styles.text}>
          <Txt variant="heading" style={styles.title} numberOfLines={2}>
            {novel.title}
          </Txt>
          {novel.subtitle ? (
            <Txt variant="body" color="inkSecondary" style={styles.italic} numberOfLines={1}>
              {novel.subtitle}
            </Txt>
          ) : null}
          <Txt variant="meta" color="inkMuted" numberOfLines={1}>
            {meta}
          </Txt>
          <Txt
            variant="meta"
            color="inkMuted"
            numberOfLines={1}
            testID={`novel-edited-${novel.id}`}
          >
            {edited}
          </Txt>
        </View>
      </Press>
      <PopoverMenu
        items={items}
        accessibilityLabel={t('library.options', { title: novel.title })}
        testID={`novel-menu-${novel.id}`}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1 },
  featured: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
  },
  body: { flex: 1, flexDirection: 'row', gap: space.md, paddingVertical: space.md },
  featuredBody: { alignItems: 'center' },
  text: { flex: 1, gap: 3, justifyContent: 'center' },
  title: { fontSize: 19, lineHeight: 24 },
  italic: { fontStyle: 'italic' },
});
