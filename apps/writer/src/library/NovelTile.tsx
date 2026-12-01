// A novel as a grid tile on the shelf: cover, two-line serif title, one meta line and the ⋯ menu.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { BookCoverThumb } from '../components/BookCoverThumb.tsx';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { NovelSummary } from '../store/repository.ts';
import { PopoverMenu, type MenuItem } from '../ui/PopoverMenu.tsx';
import { Press } from '../ui/Press.tsx';
import { Txt } from '../ui/Txt.tsx';
import { space } from '../ui/tokens.ts';
import { relativeTime } from './relative-time.ts';

export function NovelTile({
  novel,
  items,
  width,
  onOpen,
}: {
  novel: NovelSummary;
  items: MenuItem[];
  width: number;
  onOpen(): void;
}): ReactNode {
  const { t, locale, formatNumber } = useI18n();
  const meta = `${t('library.words', { n: formatNumber(novel.words) })} · ${relativeTime(novel.updatedAt, Date.now(), locale)}`;
  return (
    <View style={styles.tile}>
      <Press
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={t('library.openNovel', { title: novel.title })}
        testID={`novel-card-${novel.id}`}
        style={styles.body}
      >
        <BookCoverThumb
          title={novel.title}
          author={novel.author}
          width={width}
          {...(novel.accent ? { accent: novel.accent } : {})}
          {...(novel.coverBg ? { coverBg: novel.coverBg } : {})}
          {...(novel.coverInk ? { coverInk: novel.coverInk } : {})}
          {...(novel.coverUri ? { coverUri: novel.coverUri } : {})}
        />
        <Txt variant="bodyStrong" numberOfLines={2}>
          {novel.title}
        </Txt>
        <Txt
          variant="caption"
          color="inkMuted"
          numberOfLines={1}
          testID={`novel-edited-${novel.id}`}
        >
          {meta}
        </Txt>
      </Press>
      <View style={styles.menu}>
        <PopoverMenu
          items={items}
          accessibilityLabel={t('library.options', { title: novel.title })}
          testID={`novel-menu-${novel.id}`}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { paddingVertical: space.xs },
  body: { gap: space.xxs },
  menu: { position: 'absolute', top: space.xs, right: 0 },
});
