// The Notes workspace for one level (root or a folder): title, breadcrumbs, sort, hairline rows
// for folders and notes, and the sheets behind the per-item ⋯ menu.
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { ItemMetaSheet } from '../components/ItemMetaSheet.tsx';
import { folderHref, routes } from '../routes.ts';
import { useRepoQuery, useRepository } from '../store/context.tsx';
import { createDoc, createFolder, listAllFolders } from '../store/folders.ts';
import { SORT_LABELS, type SortMode } from '../store/item-meta.ts';
import { IconBtn } from '../ui/IconBtn.tsx';
import { ScreenOptions } from '../ui/ScreenOptions.tsx';
import { pickAndImport } from '../import/pick-import.ts';
import { Grid } from '../ui/Grid.tsx';
import { gridColumns } from '../ui/layout-class.ts';
import { useLayoutClass } from '../ui/use-layout-class.ts';
import { EmptyState, Page } from '../ui/Page.tsx';
import { PopoverMenu } from '../ui/PopoverMenu.tsx';
import { Txt } from '../ui/Txt.tsx';
import { space } from '../ui/tokens.ts';
import { BookScopeChip, KindFilter, type KindFilterValue } from './KindFilter.tsx';
import { KIND_META, STORY_KINDS, isStoryKind, type StoryKind } from './kind-meta.ts';
import { filterNotes, type BookFilterValue } from './note-filter.ts';
import { ActionButton } from '../ui/ActionButton.tsx';
import { Fab } from '../components/Fab.tsx';
import { Breadcrumbs } from './Breadcrumbs.tsx';
import { MoveSheet } from './MoveSheet.tsx';
import { NameSheet } from './NameSheet.tsx';
import { NoteRow } from './NoteRow.tsx';
import { usePromote } from './promote.ts';
import { PromoteSheet } from './PromoteSheet.tsx';
import { useItemMenu } from './use-item-menu.ts';
import { useNotesData, type NoteItem } from './use-notes-data.ts';

const SORTS = Object.keys(SORT_LABELS) as SortMode[];

export function NotesWorkspace({ folderId }: { folderId: string | null }): ReactNode {
  const repo = useRepository();
  const { t } = useI18n();
  const data = useNotesData(folderId);
  const allFolders = useRepoQuery('notes-all-folders', listAllFolders);
  const novels = useRepoQuery('notes-books', (r) => r.listNovels());
  const menu = useItemMenu();
  const promote = usePromote();
  const [newFolder, setNewFolder] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [filter, setFilter] = useState<KindFilterValue>('all');
  const [bookFilter, setBookFilter] = useState<BookFilterValue>('all');
  const { items: all = [], meta, crumbs = [], folder, sort = 'date-edited' } = data.data ?? {};
  const items = filterNotes(all, filter, bookFilter);
  const showFilters = all.length > 0 || filter !== 'all' || bookFilter !== 'all';
  const title = folderId ? (folder?.title ?? '') : t('tab.notes');

  const open = (item: NoteItem): void =>
    router.push(
      item.kind === 'folder' ? folderHref(item.id, folderId) : routes.note(item.id, folderId),
    );
  const addDoc = async (forcedKind?: StoryKind): Promise<void> => {
    const scopedBook =
      bookFilter !== 'all' && bookFilter !== 'general' ? bookFilter : undefined;
    const kind: StoryKind = forcedKind ?? (isStoryKind(filter) ? filter : 'note');
    const doc = await createDoc(repo, folderId, {
      kind,
      ...(scopedBook ? { bookId: scopedBook } : {}),
    });
    router.push(routes.note(doc.id, folderId));
  };
  const importDoc = async (): Promise<void> => {
    setImportError(null);
    try {
      const id = await pickAndImport(repo, { folderId });
      if (id) router.push(routes.note(id, folderId));
    } catch (err) {
      setImportError(err instanceof Error ? err.message : t('notes.tryAgain'));
    }
  };
  const picked = menu.target;
  const columns = gridColumns(useLayoutClass());

  return (
    <View style={{ flex: 1 }}>
      <Page wide>
        <ScreenOptions
          options={{
            title: '',
            headerRight: () => (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                {all.length > 0 ? (
                  <IconBtn
                    icon="search"
                    accessibilityLabel={t('tab.search')}
                    onPress={() => router.push(routes.search)}
                    testID="notes-search"
                  />
                ) : null}
                <IconBtn
                  icon="folder-plus"
                  accessibilityLabel={t('notes.newFolder')}
                  onPress={() => setNewFolder(true)}
                  testID="notes-new-folder"
                />
                <IconBtn
                  icon="download"
                  accessibilityLabel={t('notes.import')}
                  onPress={() => void importDoc()}
                  testID="notes-import"
                />
                {all.length > 0 ? (
                  <PopoverMenu
                    icon="sliders"
                    accessibilityLabel={t('notes.sort', { order: t(`notes.sort.${sort}`) })}
                    testID="notes-sort"
                    items={SORTS.map((m) => ({
                      label: t(`notes.sort.${m}`),
                      icon: m === sort ? 'check' : undefined,
                      onPress: () => void data.setSort(m),
                      testID: `sort-${m}`,
                    }))}
                  />
                ) : null}
              </View>
            ),
          }}
        />
        <View style={bookStyles.headerRow}>
          <Txt
            variant="display"
            accessibilityRole="header"
            style={bookStyles.title}
            numberOfLines={1}
          >
            {title}
          </Txt>
          {showFilters ? (
            <BookScopeChip
              value={bookFilter}
              books={novels.data ?? []}
              onChange={setBookFilter}
            />
          ) : null}
        </View>
        {folderId ? <Breadcrumbs crumbs={crumbs} /> : null}
        {showFilters ? <KindFilter value={filter} onChange={setFilter} /> : null}
        {importError ? (
          <Txt variant="meta" color="danger" testID="notes-import-error">
            {`${t('notes.importFailed')}: ${importError}`}
          </Txt>
        ) : null}
        {data.data && items.length === 0 ? (
          <EmptyState
            icon={folderId ? 'folder' : 'edit-3'}
            title={
              filter !== 'all'
                ? t('notes.empty.filtered')
                : folderId
                  ? t('notes.empty.folder')
                  : t('notes.empty.none')
            }
            body={t('notes.empty.body')}
            action={
              all.length === 0 ? (
                <View style={bookStyles.quickRow}>
                  {STORY_KINDS.map((k) => (
                    <ActionButton
                      key={k}
                      compact
                      variant="secondary"
                      icon={KIND_META[k].icon}
                      label={t(KIND_META[k].labelKey)}
                      onPress={() => void addDoc(k)}
                      testID={`notes-quick-${k}`}
                    />
                  ))}
                </View>
              ) : undefined
            }
          />
        ) : null}
        <Grid columns={columns} testID="notes-grid">
          {items.map((item) => (
            <NoteRow
              key={`${item.kind}:${item.id}`}
              item={item}
              meta={meta?.get(item.id)}
              menu={menu.menuFor(item, meta?.get(item.id))}
              onOpen={() => open(item)}
            />
          ))}
        </Grid>

        <NameSheet
          visible={newFolder}
          title={t('notes.newFolder')}
          initial=""
          confirmLabel={t('common.create')}
          onClose={() => setNewFolder(false)}
          onSubmit={(name) => {
            setNewFolder(false);
            void createFolder(repo, name, folderId);
          }}
        />
        <NameSheet
          visible={picked?.sheet === 'rename'}
          title={t('common.rename')}
          initial={picked?.item.title ?? ''}
          confirmLabel={t('common.save')}
          onClose={menu.close}
          onSubmit={(name) => picked && void menu.rename(picked.item, name)}
        />
        <MoveSheet
          visible={picked?.sheet === 'move'}
          itemTitle={picked?.item.title ?? ''}
          folders={allFolders.data ?? []}
          movingFolderId={picked?.item.kind === 'folder' ? picked.item.id : null}
          currentParentId={picked?.item.parentId ?? null}
          onPick={(id) => picked && void menu.move(picked.item, id)}
          onClose={menu.close}
        />
        <ItemMetaSheet
          visible={picked?.sheet === 'meta'}
          itemId={picked?.item.id ?? ''}
          title={picked?.item.title ?? ''}
          onClose={menu.close}
        />
        <PromoteSheet
          visible={picked?.sheet === 'promote'}
          noteTitle={picked?.item.title ?? ''}
          onClose={menu.close}
          onPick={(n, s) => {
            const id = picked?.item.id;
            menu.close();
            if (id) void promote(id, n, s);
          }}
        />
      </Page>
      <Fab label={t('notes.new')} onPress={() => void addDoc()} testID="notes-new" />
    </View>
  );
}

const bookStyles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
    paddingTop: space.xs,
  },
  title: { flex: 1, minWidth: 0 },
  quickRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.xs },
});
