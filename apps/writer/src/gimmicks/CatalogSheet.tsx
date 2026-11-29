// Cue Picker shell (OVERHAUL-06): Hub -> collection sub-page navigator with a persistent search
// field. Opens from Interactive Studio's Insert Cue; one tap on a card inserts the cue.
import type { GimmickBlueprint } from '@kn/core/gimmicks';
import { resolveVisualDna } from '@kn/core/dna';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dnaFromNovel } from '../dna/dna-store.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { useRepoQuery } from '../store/context.tsx';
import { Field } from '../ui/Field.tsx';
import { IconBtn } from '../ui/IconBtn.tsx';
import { Txt } from '../ui/Txt.tsx';
import { radius, space, withAlpha } from '../ui/tokens.ts';
import type { StringKey } from '../i18n/i18n.ts';
import { useTheme } from '../ui/theme.tsx';
import {
  backRoute,
  canGoBack,
  defaultCategory,
  recallRoute,
  rememberRoute,
  type CatalogRoute,
} from './catalog-nav.ts';
import { CatalogHub } from './CatalogHub.tsx';
import { CatalogListPage } from './CatalogListPage.tsx';
import { CatalogSearchView } from './CatalogSearchView.tsx';
import { familyById } from './effect-families.ts';
import { useCatalog } from './use-catalog.ts';
import { PackManagerSheet } from '../packs/PackManagerSheet.tsx';

export interface CatalogSheetProps {
  visible: boolean;
  novelId: string;
  onPick(bp: GimmickBlueprint): void;
  onClose(): void;
}

function pageTitle(route: CatalogRoute): StringKey {
  switch (route.page) {
    case 'genre':
      return `catalog.genreTitle.${route.genre}` as StringKey;
    case 'family':
      return familyById(route.familyId).labelKey;
    case 'favorites':
      return 'catalog.hub.favorites';
    case 'recent':
      return 'catalog.hub.recent';
    case 'all':
      return 'catalog.hub.all';
    default:
      return 'catalog.title';
  }
}

export function CatalogSheet(p: CatalogSheetProps): ReactNode {
  const { t, tn } = useI18n();
  const { colors, dark } = useTheme();
  const insets = useSafeAreaInsets();
  const cat = useCatalog(p.visible);
  const [packsOpen, setPacksOpen] = useState(false);
  const { data: novel } = useRepoQuery(`catalog-dna:${p.novelId}`, (r) =>
    r.requireNovel(p.novelId),
  );
  const dna = useMemo(() => dnaFromNovel(novel ?? { id: p.novelId }), [novel, p.novelId]);
  const look = useMemo(() => resolveVisualDna(dna, dark ? 'dark' : 'light'), [dna, dark]);
  const { pushRecent, toggleFavorite } = cat;
  const insert = useCallback(
    (bp: GimmickBlueprint) => {
      pushRecent(bp.id);
      p.onPick(bp);
    },
    [pushRecent, p],
  );
  const [route, setRoute] = useState<CatalogRoute>(recallRoute);
  const [pageCount, setPageCount] = useState(0);
  const go = useCallback((r: CatalogRoute) => {
    rememberRoute(r);
    setRoute(r);
  }, []);
  useEffect(() => {
    if (p.visible) setRoute(recallRoute());
  }, [p.visible]);
  const searching = cat.text.trim().length > 0;
  const back = useCallback(() => {
    cat.setText('');
    go(backRoute());
  }, [cat, go]);
  const onRequestClose = useCallback(() => {
    if (searching) cat.setText('');
    else if (canGoBack(route)) go(backRoute());
    else p.onClose();
  }, [searching, cat, route, go, p]);
  const listProps = { dna, look, onInsert: insert, onToggleFavorite: toggleFavorite };
  const subtitle = searching
    ? tn('catalog.searchResults', cat.searchResults.length)
    : tn('catalog.items', route.page === 'hub' ? cat.total : pageCount);

  return (
    <Modal visible={p.visible} transparent animationType="slide" onRequestClose={onRequestClose}>
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: withAlpha(colors.scrim, dark ? 0.5 : 0.28) },
          ]}
          onPress={p.onClose}
          accessibilityRole="button"
          accessibilityLabel={t('catalog.close')}
          focusable={false}
        />
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.surface, paddingBottom: Math.max(insets.bottom, space.xs) },
          ]}
          testID="catalog-sheet"
        >
          <View style={styles.header}>
            {canGoBack(route) ? (
              <IconBtn
                icon="arrow-left"
                accessibilityLabel={t('catalog.back')}
                onPress={back}
                testID="catalog-back"
              />
            ) : null}
            <View style={[styles.title, canGoBack(route) ? null : styles.titleFirst]}>
              <Txt variant="heading" numberOfLines={2} accessibilityRole="header">
                {t(pageTitle(route))}
              </Txt>
              <Txt variant="meta" color="inkSecondary" numberOfLines={1}>
                {subtitle}
              </Txt>
            </View>
            <IconBtn
              icon="x"
              accessibilityLabel={t('catalog.close')}
              onPress={p.onClose}
              testID="catalog-close"
            />
          </View>
          <View style={styles.search}>
            <Field
              dense
              value={cat.text}
              onChangeText={cat.setText}
              placeholder={t('catalog.search')}
              accessibilityLabel={t('catalog.search')}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              testID="catalog-search"
            />
            {cat.text ? (
              <View style={styles.clear}>
                <IconBtn
                  icon="x"
                  size={16}
                  accessibilityLabel={t('catalog.clearSearch')}
                  onPress={() => cat.setText('')}
                  testID="catalog-search-clear"
                />
              </View>
            ) : null}
          </View>
          {!cat.ready ? (
            <Txt color="inkSecondary" style={styles.pad}>
              {t('catalog.loading')}
            </Txt>
          ) : searching ? (
            <CatalogSearchView
              results={cat.searchResults}
              favorites={cat.favorites}
              {...listProps}
            />
          ) : route.page === 'hub' ? (
            <CatalogHub
              cat={cat}
              initialCategory={defaultCategory(novel?.visualDna)}
              onGo={go}
              onOpenPacks={() => setPacksOpen(true)}
            />
          ) : (
            <CatalogListPage
              route={route}
              cat={cat}
              onRoute={go}
              onCount={setPageCount}
              {...listProps}
            />
          )}
        </View>
      </KeyboardAvoidingView>
      <PackManagerSheet
        visible={packsOpen}
        onClose={() => setPacksOpen(false)}
        onChanged={cat.reload}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    height: '90%',
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    overflow: 'hidden',
    paddingTop: space.xs,
  },
  header: { flexDirection: 'row', alignItems: 'center', paddingRight: space.xxs },
  title: { flex: 1, gap: 1 },
  titleFirst: { paddingLeft: space.lg },
  pad: { paddingHorizontal: space.lg, gap: space.xs },
  search: { paddingHorizontal: space.lg, justifyContent: 'center' },
  clear: { position: 'absolute', right: space.xs },
});
