// Book Visual DNA Studio: live preview, 22 preset cards in Core / Genre / Grounded tabs, seven-axis
// fine tuning and a 2 s "Saved" toast pinned to the bottom of the screen (visible at any scroll).
import { DNA_ARCHETYPES, type BookVisualDna, type DnaCategory } from '@kn/core/dna';
import { Stack } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { StringKey } from '../i18n/i18n.ts';
import { ActionButton } from '../ui/ActionButton.tsx';
import { Page, SectionLabel } from '../ui/Page.tsx';
import { Glyph } from '../ui/Glyph.tsx';
import { Txt } from '../ui/Txt.tsx';
import { radius, space } from '../ui/tokens.ts';
import { useTheme } from '../ui/theme.tsx';
import { DnaAxes } from './dna-axes.tsx';
import { initialCategory, presetsIn } from './dna-categories.ts';
import { CategoryBar, PresetCard } from './dna-presets.tsx';
import { cloneDna, matchingArchetype, sameDna } from './dna-store.ts';
import { DnaPreviewCard } from './dna-preview.tsx';
import { useBookDna } from './use-book-dna.ts';
import { useTimedFlag } from './use-timed-flag.ts';

export function DnaStudioScreen({ novelId }: { novelId: string }): ReactNode {
  const { t } = useI18n();
  const { colors } = useTheme();
  const book = useBookDna(novelId);
  const [draft, setDraft] = useState<BookVisualDna | null>(null);
  const [category, setCategory] = useState<DnaCategory | null>(null);
  const [saved, showSaved, hideSaved] = useTimedFlag(2000);
  useEffect(() => {
    if (book.dna && !draft) setDraft(cloneDna(book.dna));
  }, [book.dna, draft]);
  if (!draft || !book.dna) return <Page />;
  const cat = category ?? initialCategory(draft);
  const dirty = !sameDna(draft, book.dna);
  const archetype = matchingArchetype(draft);
  const edit = (next: BookVisualDna): void => {
    hideSaved();
    setDraft(next);
  };
  const save = async (): Promise<void> => {
    await book.save(draft);
    showSaved();
  };
  return (
    <View style={styles.screen}>
      <Page testID="dna-studio">
        <Stack.Screen
          options={{
            title: t('dna.title'),
            headerRight: () => (
              <ActionButton
                label={t('dna.save')}
                variant="ghost"
                disabled={!dirty}
                onPress={() => void save()}
                testID="dna-save"
              />
            ),
          }}
        />
        <SectionLabel>{t('dna.live')}</SectionLabel>
        <DnaPreviewCard dna={draft} />
        <Txt variant="meta" color="inkSecondary">
          {archetype ? t(`dna.arch.${archetype}` as StringKey) : t('dna.custom')}
        </Txt>
        <SectionLabel>{t('dna.presets')}</SectionLabel>
        <CategoryBar value={cat} onPick={setCategory} />
        <View style={styles.presets} accessibilityRole="radiogroup">
          {presetsIn(cat).map((id) => (
            <PresetCard
              key={id}
              id={id}
              selected={archetype === id}
              onPick={() => edit(cloneDna(DNA_ARCHETYPES[id]))}
            />
          ))}
        </View>
        <SectionLabel>{t('dna.tuning')}</SectionLabel>
        <DnaAxes dna={draft} onChange={edit} />
        <ActionButton
          label={t('dna.save')}
          disabled={!dirty}
          onPress={() => void save()}
          testID="dna-save-bottom"
        />
      </Page>
      {saved ? (
        <View
          style={[styles.toast, { backgroundColor: colors.accentSoft, borderColor: colors.accent }]}
          accessibilityLiveRegion="polite"
          accessibilityRole="alert"
          testID="dna-saved"
        >
          <Glyph name="check" color="accent" />
          <Txt variant="bodyStrong" color="accent">
            {t('dna.saved')}
          </Txt>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  screen: { flex: 1 },
  toast: {
    position: 'absolute',
    left: space.md,
    right: space.md,
    bottom: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
});
