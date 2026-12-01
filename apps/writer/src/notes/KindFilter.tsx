// Compact kind filter strip for the Notes workspace: All | Characters | Locations | Lore | Folders.
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { StringKey } from '../i18n/i18n.ts';
import { Glyph } from '../ui/Glyph.tsx';
import { PopoverMenu } from '../ui/PopoverMenu.tsx';
import { hitSlopFor } from '../ui/a11y.ts';
import { Press } from '../ui/Press.tsx';
import { Txt } from '../ui/Txt.tsx';
import { radius, space } from '../ui/tokens.ts';
import { useTheme } from '../ui/theme.tsx';
import { KIND_META } from './kind-meta.ts';
import { FILTER_VALUES, type BookFilterValue, type KindFilterValue } from './note-filter.ts';

export type { KindFilterValue };

const labelKey = (v: KindFilterValue): StringKey =>
  v === 'all' ? 'kinds.all' : v === 'folder' ? 'notes.filter.folders' : KIND_META[v].pluralKey;

const OPTIONS: readonly { value: KindFilterValue; labelKey: StringKey }[] = FILTER_VALUES.map(
  (value) => ({ value, labelKey: labelKey(value) }),
);

/** Pills are 32 dp tall; hitSlop grows the touch target to 48 dp without changing visuals. */
const PILL_SLOP = hitSlopFor(64, 32);

export function KindFilter(p: {
  value: KindFilterValue;
  onChange(v: KindFilterValue): void;
}): ReactNode {
  const { colors } = useTheme();
  const { t } = useI18n();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.strip}
      style={styles.scroll}
      testID="notes-kind-filter"
    >
      {OPTIONS.map((o) => {
        const on = o.value === p.value;
        const label = t(o.labelKey);
        return (
          <Press
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={t('kinds.show', { kind: label })}
            hitSlop={PILL_SLOP}
            onPress={() => p.onChange(o.value)}
            style={[
              styles.pill,
              {
                backgroundColor: on ? colors.surfaceTint : 'transparent',
                borderColor: colors.hairline,
              },
            ]}
            testID={`notes-kind-filter-${o.value}`}
          >
            <Txt variant="meta" color={on ? 'ink' : 'inkSecondary'} numberOfLines={1}>
              {label}
            </Txt>
          </Press>
        );
      })}
    </ScrollView>
  );
}

export function BookScopeChip(p: {
  value: BookFilterValue;
  books: readonly { id: string; title: string }[];
  onChange(v: BookFilterValue): void;
}): ReactNode {
  const { colors } = useTheme();
  const { t } = useI18n();
  if (p.books.length === 0) return null;
  const options: readonly { value: BookFilterValue; label: string }[] = [
    { value: 'all', label: t('notes.filter.allBooks') },
    { value: 'general', label: t('notes.filter.general') },
    ...p.books.map((n) => ({ value: n.id as BookFilterValue, label: n.title })),
  ];
  const label = options.find((o) => o.value === p.value)?.label ?? t('notes.filter.allBooks');
  const active = p.value !== 'all';
  return (
    <PopoverMenu
      accessibilityLabel={label}
      items={options.map((o) => ({
        label: o.label,
        icon: p.value === o.value ? 'check' : undefined,
        onPress: () => p.onChange(o.value),
        testID: `notes-book-filter-${o.value}`,
      }))}
      renderTrigger={(open) => (
        <Press
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={open}
          style={[
            styles.scopeChip,
            {
              backgroundColor: active ? colors.surfaceTint : 'transparent',
              borderColor: colors.hairline,
            },
          ]}
          testID="notes-book-filter"
        >
          <Txt
            variant="meta"
            color={active ? 'ink' : 'inkSecondary'}
            numberOfLines={1}
            style={styles.scopeLabel}
          >
            {label}
          </Txt>
          <Glyph name="chevron-down" size={14} color="inkMuted" />
        </Press>
      )}
    />
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0 },
  strip: { gap: space.xs, paddingVertical: space.xs, alignItems: 'center' },
  pill: {
    height: 32,
    justifyContent: 'center',
    paddingHorizontal: space.sm,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  scopeChip: {
    height: 32,
    maxWidth: 168,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: space.sm,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  scopeLabel: { flexShrink: 1 },
});
