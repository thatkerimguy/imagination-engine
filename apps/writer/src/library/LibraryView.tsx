// Library tab (root pager page 0): every novel on this phone as a literary shelf, plus new / settings entry points.
import { router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { shareJson } from '../export/share-json';
import { RecentStrip } from '../components/RecentStrip.tsx';
import { BackupPromptBanner } from './BackupPromptBanner.tsx';
import { ContinueCard } from './ContinueCard.tsx';
import { Fab } from '../components/Fab.tsx';
import { NovelCard } from './NovelCard.tsx';
import { NovelTile } from './NovelTile.tsx';
import { novelMenuItems } from './novel-menu.ts';
import {
  loadSettings,
  saveSettings,
  type LibraryView as ShelfView,
} from '../settings/app-settings.ts';
import { routes } from '../routes.ts';
import { DEMO_NOVEL_ID, loadDemoNovel } from '../store/demo.ts';
import { useRepoQuery, useRepository } from '../store/context.tsx';
import { moveToTrash } from '../store/trash.ts';
import { ActionButton } from '../ui/ActionButton.tsx';
import { useConfirm } from '../ui/ConfirmDialog.tsx';
import { IconBtn } from '../ui/IconBtn.tsx';
import { ScreenOptions } from '../ui/ScreenOptions.tsx';
import { Grid } from '../ui/Grid.tsx';
import { gridColumns } from '../ui/layout-class.ts';
import { useLayoutClass } from '../ui/use-layout-class.ts';
import { EmptyState, Page } from '../ui/Page.tsx';
import { Txt } from '../ui/Txt.tsx';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { space } from '../ui/tokens.ts';

const GRID_COLUMNS = 2;
const MAX_COVER = 168;

export function LibraryView(): ReactNode {
  const repo = useRepository();
  const { t } = useI18n();
  const confirm = useConfirm();
  const { data: novels, error } = useRepoQuery('shelf', (r) => r.listNovels());
  const cls = useLayoutClass();
  const { width: winWidth } = useWindowDimensions();
  const [view, setView] = useState<ShelfView>('grid');
  useEffect(() => {
    let live = true;
    void loadSettings(repo).then((st) => live && setView(st.libraryView));
    return () => {
      live = false;
    };
  }, [repo]);
  const toggleView = (): void => {
    const next: ShelfView = view === 'grid' ? 'list' : 'grid';
    setView(next);
    void saveSettings(repo, { libraryView: next });
  };
  const singleBook = novels?.length === 1;
  const totalWords = (novels ?? []).reduce((sum, n) => sum + n.words, 0);
  const columns = singleBook
    ? 1
    : view === 'grid'
      ? Math.max(GRID_COLUMNS, gridColumns(cls))
      : gridColumns(cls);
  const cover = Math.min(
    MAX_COVER,
    Math.floor((Math.min(winWidth, 960) - 2 * space.gutter) / columns - 2 * space.sm),
  );

  const remove = async (id: string, title: string): Promise<void> => {
    if (
      await confirm({
        title: t('library.trash.title', { title }),
        message: t('library.trash.message', { hint: t('trash.hint') }),
        confirmLabel: t('library.trash.confirm'),
      })
    )
      await moveToTrash(repo, { kind: 'novel', novelId: id });
  };

  const [note, setNote] = useState<{ text: string; error: boolean } | null>(null);
  const exportNovel = async (id: string): Promise<void> => {
    setNote(null);
    try {
      const filename = `${id}.json`;
      const result = await shareJson(filename, await repo.exportNovel(id));
      if (result === 'saved')
        setNote({ text: t('library.saved', { name: filename }), error: false });
    } catch (err) {
      setNote({
        text: err instanceof Error ? err.message : t('library.exportFailed'),
        error: true,
      });
    }
  };

  const loadDemo = async (): Promise<void> => {
    const exists = novels?.some((n) => n.id === DEMO_NOVEL_ID) ?? false;
    if (
      exists &&
      !(await confirm({
        title: t('library.demo.title'),
        message: t('library.demo.message'),
        confirmLabel: t('common.reset'),
        destructive: true,
      }))
    )
      return;
    await loadDemoNovel(repo);
  };

  const empty = novels?.length === 0;
  return (
    <View style={{ flex: 1 }}>
      <Page wide>
        <ScreenOptions
          options={{
            title: '',
            headerRight: () => (
              <View style={{ flexDirection: 'row' }}>
                {!singleBook ? (
                  <IconBtn
                    icon={view === 'grid' ? 'list' : 'grid'}
                    accessibilityLabel={t(
                      view === 'grid' ? 'library.viewList' : 'library.viewGrid',
                    )}
                    onPress={toggleView}
                    testID="library-view-toggle"
                  />
                ) : null}
                <IconBtn
                  icon="search"
                  accessibilityLabel={t('tab.search')}
                  onPress={() => router.push(routes.search)}
                  testID="open-search"
                />
              </View>
            ),
          }}
        />
        <Txt variant="display" accessibilityRole="header" style={{ paddingTop: space.xs }}>
          {t('library.title')}
        </Txt>
        <ContinueCard />
        <BackupPromptBanner totalWords={totalWords} />
        <RecentStrip />
        {note ? (
          <Txt
            variant="meta"
            color={note.error ? 'danger' : 'inkSecondary'}
            accessibilityLiveRegion="polite"
            testID="library-note"
          >
            {note.text}
          </Txt>
        ) : null}
        {error ? (
          <Txt variant="body" color="danger">
            {t('library.loadError')}
          </Txt>
        ) : null}
        {empty ? (
          <EmptyState
            icon="book-open"
            title={t('library.empty.title')}
            body={t('library.empty.body')}
            action={
              <View style={{ gap: space.xs, alignItems: 'center', paddingTop: space.sm }}>
                <ActionButton
                  variant="secondary"
                  label={t('library.loadDemo')}
                  onPress={() => void loadDemo()}
                  testID="load-demo"
                />
              </View>
            }
          />
        ) : null}
        <Grid columns={columns} testID="library-grid">
          {novels?.map((n) => {
            const open = (): void => router.push(routes.outline(n.id));
            const on = {
              onExport: () => void exportNovel(n.id),
              onSettings: () => router.push(routes.novelSettings(n.id)),
              onDelete: () => void remove(n.id, n.title),
            };
            return !singleBook && view === 'grid' ? (
              <NovelTile
                key={n.id}
                novel={n}
                items={novelMenuItems(t, n.id, on)}
                width={cover}
                onOpen={open}
              />
            ) : (
              <NovelCard key={n.id} novel={n} featured={singleBook} onOpen={open} {...on} />
            );
          })}
        </Grid>
      </Page>
      <Fab
        label={t('library.newBook')}
        onPress={() => router.push(routes.newNovel)}
        testID="new-novel"
      />
    </View>
  );
}
