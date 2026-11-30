// Genre-page sub-filter: ONE row of equal icon pills (All + the effect families present), so up to
// seven options fit 360 dp without scrolling. Each pill keeps a 48dp touch height and a full label.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { StringKey } from '../i18n/i18n.ts';
import { Glyph } from '../ui/Glyph.tsx';
import { Press } from '../ui/Press.tsx';
import { Txt } from '../ui/Txt.tsx';
import { MIN_TOUCH } from '../ui/a11y.ts';
import { radius, space } from '../ui/tokens.ts';
import { useTheme } from '../ui/theme.tsx';
import { familyById, type EffectFamilyId } from './effect-families.ts';

export interface CatalogFamilyPillsProps {
  families: readonly EffectFamilyId[];
  value: string;
  onChange(value: string): void;
}

export function CatalogFamilyPills(p: CatalogFamilyPillsProps): ReactNode {
  const { t } = useI18n();
  const { colors } = useTheme();
  const pill = (value: string, label: string, body: ReactNode): ReactNode => {
    const on = p.value === value;
    return (
      <Press
        key={value}
        accessibilityRole="radio"
        accessibilityLabel={label}
        accessibilityState={{ selected: on, checked: on }}
        testID={`catalog-subfilter-${value}`}
        onPress={() => on || p.onChange(value)}
        style={[
          styles.pill,
          {
            borderColor: on ? colors.accent : colors.hairline,
            backgroundColor: on ? colors.surfaceElevated : colors.surface,
          },
        ]}
      >
        {body}
      </Press>
    );
  };
  return (
    <View style={styles.row} accessibilityRole="radiogroup" testID="catalog-subfilter">
      {pill(
        'all',
        t('catalog.sub.all'),
        <Txt variant="label" color={p.value === 'all' ? 'ink' : 'inkSecondary'} numberOfLines={1}>
          {t('catalog.sub.all')}
        </Txt>,
      )}
      {p.families.map((id) => {
        const f = familyById(id);
        return pill(
          id,
          t(f.labelKey),
          <>
            <Glyph name={f.icon} size={16} color={p.value === id ? 'accent' : 'inkSecondary'} />
            <Txt
              variant="caption"
              color={p.value === id ? 'ink' : 'inkSecondary'}
              numberOfLines={1}
              style={styles.short}
            >
              {t(`picker.short.${id}` as StringKey)}
            </Txt>
          </>,
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.xxs, paddingHorizontal: space.lg },
  pill: {
    flex: 1,
    minWidth: 0,
    minHeight: MIN_TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: 2,
    gap: 2,
  },
  short: { fontSize: 10, lineHeight: 12 },
});
