// Inside a note: a borderless title (`Untitled`), an inline entity-kind chip and a quiet
// collapsible `N links ▾` chip (hidden entirely at 0 links) over the expanding backlinks list.
import { useState, type ReactNode } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { getDoc, saveDoc } from '../store/folders.ts';
import { useRepoQuery, useRepository } from '../store/context.tsx';
import type { Backlink } from '../store/backlinks.ts';
import { Glyph, type GlyphName } from '../ui/Glyph.tsx';
import { PopoverMenu } from '../ui/PopoverMenu.tsx';
import { Press } from '../ui/Press.tsx';
import { useTheme } from '../ui/theme.tsx';
import { Txt } from '../ui/Txt.tsx';
import { radius, space } from '../ui/tokens.ts';
import { useEditorTypography } from '../ui/typography.ts';
import { BacklinkRows, useBacklinks } from './BacklinksSection.tsx';
import { KIND_META, STORY_KINDS, isStoryKind } from './kind-meta.ts';

export interface NoteHeaderProps {
  docId: string;
  title: string;
  titleA11y: string;
  onTitle(title: string): void;
  onOpenBacklink(b: Backlink): void;
  showLinks: boolean;
}

export function NoteHeader(p: NoteHeaderProps): ReactNode {
  const { colors } = useTheme();
  const { t, tn } = useI18n();
  const repo = useRepository();
  const typo = useEditorTypography();
  const [open, setOpen] = useState(false);
  const doc = useRepoQuery(`doc-kind:${p.docId}`, (r) => getDoc(r, p.docId));
  const novels = useRepoQuery('note-header-books', (r) => r.listNovels());
  const curKind = doc.data && isStoryKind(doc.data.kind) ? doc.data.kind : 'note';
  const kind = KIND_META[curKind];
  const bookList = novels.data ?? [];
  const activeBook = doc.data?.bookId ? bookList.find((b) => b.id === doc.data?.bookId) : null;
  const links = useBacklinks(p.docId);
  const label = tn('editor.links', links.length);
  return (
    <View style={styles.wrap} testID="note-header">
      <TextInput
        value={p.title}
        onChangeText={p.onTitle}
        placeholder={t('editor.untitled')}
        placeholderTextColor={colors.inkMuted}
        selectionColor={colors.accent}
        accessibilityLabel={p.titleA11y}
        returnKeyType="done"
        disableFullscreenUI
        testID="note-title"
        style={[styles.title, { color: colors.ink, fontFamily: typo.fontFamily }]}
      />
      <View style={styles.chips}>
        {doc.data ? (
          <PopoverMenu
            accessibilityLabel={t(kind.labelKey)}
            items={STORY_KINDS.map((k) => ({
              label: t(KIND_META[k].labelKey),
              icon: curKind === k ? 'check' : KIND_META[k].icon,
              onPress: () => void saveDoc(repo, p.docId, { kind: k }),
              testID: `note-kind-${k}`,
            }))}
            renderTrigger={(openMenu) => (
              <Press
                accessibilityRole="button"
                accessibilityLabel={t(kind.labelKey)}
                onPress={openMenu}
                style={[styles.chip, { backgroundColor: colors.surfaceTint }]}
                testID="note-kind-chip"
              >
                <Glyph name={kind.icon} size={13} color="inkSecondary" />
                <Txt variant="caption" color="inkSecondary">
                  {t(kind.labelKey)}
                </Txt>
                <Glyph name="chevron-down" size={11} color="inkMuted" />
              </Press>
            )}
          />
        ) : null}
        {doc.data && bookList.length > 0 ? (
          <PopoverMenu
            accessibilityLabel={activeBook ? activeBook.title : t('notes.filter.general')}
            items={[
              {
                label: t('notes.filter.general'),
                icon: !activeBook ? 'check' : undefined,
                onPress: () => void saveDoc(repo, p.docId, { bookId: undefined }),
                testID: 'note-book-general',
              },
              ...bookList.map((b) => ({
                label: b.title,
                icon: (activeBook?.id === b.id ? 'check' : 'book') as GlyphName,
                onPress: () => void saveDoc(repo, p.docId, { bookId: b.id }),
                testID: `note-book-${b.id}`,
              })),
            ]}
            renderTrigger={(openMenu) => (
              <Press
                accessibilityRole="button"
                accessibilityLabel={activeBook ? activeBook.title : t('notes.filter.general')}
                onPress={openMenu}
                style={[styles.chip, { backgroundColor: colors.surfaceTint }]}
                testID="note-book-chip"
              >
                <Glyph name="book" size={12} color="inkSecondary" />
                <Txt variant="caption" color="inkSecondary" numberOfLines={1}>
                  {activeBook ? activeBook.title : t('notes.filter.general')}
                </Txt>
                <Glyph name="chevron-down" size={11} color="inkMuted" />
              </Press>
            )}
          />
        ) : null}
        {p.showLinks && links.length > 0 ? (
          <Press
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            accessibilityLabel={label}
            onPress={() => setOpen((o) => !o)}
            style={styles.chip}
            testID="backlinks-toggle"
          >
            <Txt variant="caption" color="inkMuted">
              {label}
            </Txt>
            <Glyph name={open ? 'chevron-up' : 'chevron-down'} size={13} color="inkMuted" />
          </Press>
        ) : null}
      </View>
      {open && links.length > 0 ? (
        <View testID="backlinks-section">
          <BacklinkRows links={links} onOpen={p.onOpenBacklink} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xxs },
  title: { fontSize: 26, lineHeight: 34, paddingVertical: 0, paddingHorizontal: 0 },
  chips: { flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: 28 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: space.xs,
    height: 28,
    borderRadius: radius.pill,
  },
});
