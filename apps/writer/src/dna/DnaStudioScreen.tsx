// Book Studio › Look: live preview, 22 preset cards in Core / Genre / Grounded tabs and seven-axis
// fine tuning. Every change autosaves (debounced); a 2 s "Saved" toast is pinned to the bottom.
import { DNA_ARCHETYPES, type BookVisualDna, type DnaCategory } from '@kn/core/dna';
import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { isDnaTuningUnlocked, isDnaUnlocked } from '../billing/entitlement.ts';
import { useBilling } from '../billing/BillingProvider.tsx';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { StringKey } from '../i18n/i18n.ts';
import { useAutosave } from '../library/use-autosave.ts';
import { Page, SectionLabel } from '../ui/Page.tsx';
import { Glyph } from '../ui/Glyph.tsx';
import { Txt } from '../ui/Txt.tsx';
import { radius, space } from '../ui/tokens.ts';
import { useTheme } from '../ui/theme.tsx';
import { DnaAxes } from './dna-axes.tsx';
import { initialCategory, presetsIn } from './dna-categories.ts';
import { CategoryBar, PresetCard } from './dna-presets.tsx';
import { cloneDna, matchingArchetype } from './dna-store.ts';
import { DnaPreviewCard } from './dna-preview.tsx';
import { useBookDna } from './use-book-dna.ts';
import { useTimedFlag } from './use-timed-flag.ts';

export function DnaStudioScreen({ novelId }: { novelId: string }): ReactNode {
  const { t } = useI18n();
  const { colors } = useTheme();
  const { unlocked, openUpgrade } = useBilling();
  const book = useBookDna(novelId);
  const [draft, setDraft] = useState<BookVisualDna | null>(null);
  const [category, setCategory] = useState<DnaCategory | null>(null);
  const [saved, showSaved, hideSaved] = useTimedFlag(2000);
  const autosave = useAutosave<BookVisualDna>((next) => void book.save(next).then(showSaved));
  useEffect(() => {
    if (book.dna && !draft) setDraft(cloneDna(book.dna));
  }, [book.dna, draft]);
  if (!draft || !book.dna) return <Page />;
  const cat = category ?? initialCategory(draft);
  const archetype = matchingArchetype(draft);
  const edit = (next: BookVisualDna): void => {
    hideSaved();
    setDraft(next);
    autosave.push(next);
  };
  return (
    <View style={styles.screen}>
      <Page testID="dna-studio">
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
              locked={!isDnaUnlocked(id, unlocked)}
              onPick={() =>
                isDnaUnlocked(id, unlocked)
                  ? edit(cloneDna(DNA_ARCHETYPES[id]))
                  : openUpgrade('dna')
              }
            />
          ))}
        </View>
        <SectionLabel trailing={unlocked ? undefined : <Glyph name="lock" size={12} color="inkMuted" />}>
          {t('dna.tuning')}
        </SectionLabel>
        <DnaAxes
          dna={draft}
          onChange={(next) => (isDnaTuningUnlocked(unlocked) ? edit(next) : openUpgrade('dna-tuning'))}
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
