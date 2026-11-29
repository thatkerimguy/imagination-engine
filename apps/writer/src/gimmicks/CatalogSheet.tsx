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
import { Glyph } from '../ui/Glyph.tsx';
import { Press } from '../ui/Press.tsx';
import { Txt } from '../ui/Txt.tsx';
import { radius, space, withAlpha } from '../ui/tokens.ts';
import { useTheme } from '../ui/theme.tsx';
import {
  backAction,
  backRoute,
  canGoBack,
  defaultCategory,
  headerTitleKey,
  recallRoute,
  rememberRoute,
  type CatalogRoute,
} from './catalog-nav.ts';
import { CatalogHub } from './CatalogHub.tsx';
import { CuePreviewDrawer } from './CuePreviewDrawer.tsx';
import { CatalogListPage } from './CatalogListPage.tsx';
import { CatalogSearchView } from './CatalogSearchView.tsx';
import { useCatalog } from './use-catalog.ts';
import { PackManagerSheet } from '../packs/PackManagerSheet.tsx';

export interface CatalogSheetProps {
  visible: boolean;
  novelId: string;
  onPick(bp: GimmickBlueprint): void;
  onClose(): void;
}

export function CatalogSheet(p: CatalogSheetProps): ReactNode {
  const { t, tn } = useI18n();
  const { colors, dark } = useTheme();
  const insets = useSafeAreaInsets();
  const cat = useCatalog(p.visible);
  const [packsOpen, setPacksOpen] = useState(false);
  const [preview, setPreview] = useState<GimmickBlueprint | null>(null);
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
  // Back clears a search first (landing on the exact sub-page it started from), then pops.
  const back = useCallback(() => {
    const act = backAction(route, cat.text);
    if (act === 'clear-search') cat.setText('');
    else if (act === 'hub') go(backRoute());
    else p.onClose();
  }, [cat, route, go, p]);
  const showBack = searching || canGoBack(route);
  const listProps = {
    dna,
    look,
    onInsert: insert,
    onToggleFavorite: toggleFavorite,
    onPreview: setPreview,
  };
  const atHub = route.page === 'hub' && !searching;
  const title = atHub
    ? `${t('picker.insertCue')} · ${tn('picker.cues', cat.total)}`
    : t(headerTitleKey(route, cat.text));
  const subtitle = searching
    ? tn('catalog.searchResults', cat.searchResults.length)
    : tn('catalog.items', pageCount);

  return (
    <Modal visible={p.visible} transparent animationType="slide" onRequestClose={back}>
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
            {showBack ? (
              <IconBtn
                icon="arrow-left"
                accessibilityLabel={t('catalog.back')}
                onPress={back}
                testID="catalog-back"
              />
            ) : null}
            <View style={[styles.title, showBack ? null : styles.titleFirst]}>
              <Txt
                variant="heading"
                numberOfLines={2}
                accessibilityRole="header"
                testID="catalog-title"
              >
                {title}
              </Txt>
              {atHub ? null : (
                <Txt variant="meta" color="inkSecondary" numberOfLines={1}>
                  {subtitle}
                </Txt>
              )}
            </View>
            <Press
              accessibilityRole="button"
              accessibilityLabel={t('picker.packsA11y')}
              onPress={() => setPacksOpen(true)}
              style={[styles.packs, { borderColor: colors.hairline }]}
              testID="catalog-packs-pill"
            >
              <Glyph name="package" size={14} color="inkSecondary" />
              <Txt variant="meta" color="inkSecondary">
                {t('picker.packs', { n: cat.verifiedPacks })}
              </Txt>
            </Press>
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
              list={listProps}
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
      <CuePreviewDrawer
        blueprint={preview}
        dna={dna}
        look={look}
        onClose={() => setPreview(null)}
        onInsert={(bp) => {
          setPreview(null);
          insert(bp);
        }}
      />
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
  packs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 32,
    paddingHorizontal: space.sm,
    borderWidth: 1,
    borderRadius: radius.pill,
    marginRight: space.xxs,
  },
  clear: { position: 'absolute', right: space.xs },
});
