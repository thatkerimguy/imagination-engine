// One part of the outline. Single-part books render `flat` (just the chapters and a New chapter
// button); multi-part books get a collapsible header: `Part 1 · 4 ch · 9,420 words` + `+ Ch`.
import type { ChapterDocument, SeasonManifest } from '@kn/core';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { chapterWords } from '../store/word-count.ts';
import { ActionButton } from '../ui/ActionButton.tsx';
import { Glyph } from '../ui/Glyph.tsx';
import { PopoverMenu } from '../ui/PopoverMenu.tsx';
import { Press } from '../ui/Press.tsx';
import { Txt } from '../ui/Txt.tsx';
import { space } from '../ui/tokens.ts';
import { useTheme } from '../ui/theme.tsx';
import { ChapterRow, type ChapterRowProps } from './ChapterRow.tsx';
import { InlineRename } from './InlineRename.tsx';
import { partHeading } from './outline-model.ts';

export interface SeasonSectionProps {
  season: SeasonManifest;
  chapters: ChapterDocument[];
  index: number;
  count: number;
  /** Already localised part label (`Part`, `Volume`, `Arc`). */
  sectionLabel: string;
  /** One-part book: no header, no accordion. */
  flat: boolean;
  onRename(title: string): void;
  onMove(delta: -1 | 1): void;
  onAddChapter(): void;
  /** Soft-delete (30-day Trash); unavailable for a book's only season. */
  onTrash(): void;
  chapterProps(chapter: ChapterDocument): Omit<ChapterRowProps, 'chapter'>;
}

export function SeasonSection(p: SeasonSectionProps): ReactNode {
  const { colors } = useTheme();
  const { t, formatNumber } = useI18n();
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(true);
  const heading = partHeading(p.sectionLabel, p.index, p.season.title);
  const words = p.chapters.reduce((sum, c) => sum + chapterWords(c), 0);
  const summary = `${p.sectionLabel} ${p.index + 1} · ${t('outline.summary', {
    ch: p.chapters.length,
    words: formatNumber(words),
  })}`;
  const showChapters = p.flat || open;
  const menu = (
    <PopoverMenu
      accessibilityLabel={`${p.sectionLabel} options`}
      items={[
        { label: 'Rename', icon: 'edit-2', onPress: () => setEditing(true) },
        {
          label: 'Move up',
          icon: 'arrow-up',
          disabled: p.index === 0,
          onPress: () => p.onMove(-1),
        },
        {
          label: 'Move down',
          icon: 'arrow-down',
          disabled: p.index >= p.count - 1,
          onPress: () => p.onMove(1),
        },
        {
          label: 'Move to Trash',
          icon: 'trash-2',
          destructive: true,
          disabled: p.count <= 1,
          onPress: p.onTrash,
          testID: `season-trash-${p.season.id}`,
        },
      ]}
    />
  );
  return (
    <View testID={`outline-season-${p.season.id}`}>
      {p.flat ? null : editing ? (
        <InlineRename
          initial={p.season.title}
          label={`${p.sectionLabel} title`}
          testID={`rename-season-${p.season.id}`}
          onSave={(title) => {
            setEditing(false);
            p.onRename(title);
          }}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <View style={[styles.header, { borderColor: colors.hairline }]}>
          <Press
            onPress={() => setOpen((o) => !o)}
            accessibilityRole="button"
            accessibilityLabel={t(open ? 'outline.collapse' : 'outline.expand', { part: heading })}
            accessibilityState={{ expanded: open }}
            style={styles.toggle}
            testID={`season-toggle-${p.season.id}`}
          >
            <Glyph name={open ? 'chevron-down' : 'chevron-right'} size={16} color="inkMuted" />
            <View style={styles.titles}>
              {heading !== `${p.sectionLabel} ${p.index + 1}` ? (
                <Txt variant="bodyStrong" numberOfLines={1}>
                  {heading}
                </Txt>
              ) : null}
              <Txt variant="meta" color="inkSecondary" numberOfLines={1}>
                {summary}
              </Txt>
            </View>
          </Press>
          <ActionButton
            label={t('outline.addChapterShort')}
            accessibilityLabel={t('outline.addChapterA11y', { part: heading })}
            variant="ghost"
            compact
            onPress={p.onAddChapter}
            testID={`add-chapter-${p.season.id}`}
          />
          {menu}
        </View>
      )}
      {showChapters
        ? p.chapters.map((c, i) => (
            <ChapterRow
              key={c.id}
              chapter={c}
              isFirst={i === 0}
              isLast={i === p.chapters.length - 1}
              {...p.chapterProps(c)}
            />
          ))
        : null}
      {p.flat ? (
        <View style={styles.add}>
          <ActionButton
            label="New chapter"
            accessibilityLabel="Add chapter"
            icon="plus"
            variant="ghost"
            onPress={p.onAddChapter}
            testID={`add-chapter-${p.season.id}`}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, minHeight: 52 },
  toggle: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: 48 },
  titles: { flex: 1 },
  add: { alignItems: 'flex-start', paddingTop: space.xxs },
});
