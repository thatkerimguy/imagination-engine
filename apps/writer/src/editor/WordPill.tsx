// The top bar's word-count pill (`118 words ▾`): the ONLY toggle for the metrics ribbon. The
// chevron flips while the ribbon is open. Save state shows only while saving or failed.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { SaveStatus as SaveState } from '../store/autosave.ts';
import { Glyph } from '../ui/Glyph.tsx';
import { Press } from '../ui/Press.tsx';
import { Txt } from '../ui/Txt.tsx';
import { space } from '../ui/tokens.ts';
import { SaveStatus } from './SaveStatus.tsx';

export interface WordPillProps {
  words: number;
  status: SaveState;
  /** Ribbon open state; omit when the ribbon is switched off (the pill then opens analysis). */
  ribbonOpen?: boolean;
  onToggleRibbon?(): void;
  onStats(): void;
}

export function WordPill(p: WordPillProps): ReactNode {
  const { t, tn, formatNumber } = useI18n();
  const toggles = p.onToggleRibbon !== undefined;
  const label = tn('editor.words', p.words, { n: formatNumber(p.words) });
  return (
    <View style={styles.row}>
      <Press
        onPress={toggles ? p.onToggleRibbon : p.onStats}
        wash={null}
        style={styles.pill}
        accessibilityRole="button"
        accessibilityLabel={toggles ? t('editor.pillA11y', { label }) : label}
        accessibilityState={toggles ? { expanded: !!p.ribbonOpen } : undefined}
        testID="stats-pill"
      >
        <Txt variant="meta" color="inkMuted" numberOfLines={1} style={styles.label}>
          {label}
        </Txt>
        {toggles ? (
          <View style={p.ribbonOpen ? styles.flip : undefined}>
            <Glyph name="chevron-down" size={14} color="inkMuted" />
          </View>
        ) : null}
      </Press>
      <SaveStatus status={p.status} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs, alignSelf: 'flex-start', flexShrink: 1 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 44, flexShrink: 1 },
  label: { flexShrink: 1 },
  flip: { transform: [{ rotate: '180deg' }] },
});
