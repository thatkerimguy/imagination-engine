// Schema-driven two-tier cue editor: Content fields open at top, Style & Behavior (plus Beat Stop)
// in a collapsed accordion by default. Validation errors stay visible immediately.
import type { BlueprintFieldSpec, GimmickBlueprint } from '@kn/core/gimmicks';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { ActionButton } from '../ui/ActionButton.tsx';
import { Glyph } from '../ui/Glyph.tsx';
import { SectionLabel } from '../ui/Page.tsx';
import { Press } from '../ui/Press.tsx';
import { Toggle } from '../ui/Toggle.tsx';
import { Txt } from '../ui/Txt.tsx';
import { MIN_TOUCH } from '../ui/a11y.ts';
import { useTheme } from '../ui/theme.tsx';
import { radius, space } from '../ui/tokens.ts';
import { BooleanField, ColorField, NumberField, SelectField, TextField } from './form-fields.tsx';
import { ListField, RecordsField } from './form-records.tsx';
import {
  errorCount,
  fieldErrors,
  initialValues,
  setValue,
  toCueProps,
  type FieldErrors,
  type FormValues,
} from './form-model.ts';
import { partitionFields } from './form-tiers.ts';

export interface BlueprintFormProps {
  blueprint: GimmickBlueprint;
  /** The cue's stored field props (may be partial; defaults fill the gaps). */
  initialProps: Record<string, unknown>;
  /** Called on every edit with the valid cue props, or null while a field is invalid. */
  onChange(props: Record<string, unknown> | null): void;
  /** Optional Beat Stop toggle rendered inside the Style & Behavior accordion. */
  beatStop?: boolean;
  onToggleBeatStop?(next: boolean): void;
}

function Control(p: {
  f: BlueprintFieldSpec;
  value: unknown;
  invalid: boolean;
  set(v: Parameters<typeof setValue>[2]): void;
}): ReactNode {
  const { f, value, invalid } = p;
  const common = { value, invalid, onChange: p.set as (v: string | number | boolean) => void };
  switch (f.type) {
    case 'text':
    case 'multiline':
      return <TextField field={f} {...common} />;
    case 'select':
      return <SelectField field={f} {...common} />;
    case 'number':
      return <NumberField field={f} {...common} />;
    case 'boolean':
      return <BooleanField field={f} {...common} />;
    case 'color':
      return <ColorField field={f} {...common} />;
    case 'list':
      return <ListField field={f} value={value} invalid={invalid} onChange={p.set} />;
    case 'records':
      return <RecordsField field={f} value={value} onChange={p.set} />;
  }
}

function FieldList(p: {
  fields: readonly BlueprintFieldSpec[];
  values: FormValues;
  errors: FieldErrors;
  onEdit(f: BlueprintFieldSpec, v: Parameters<typeof setValue>[2]): void;
}): ReactNode {
  const { t } = useI18n();
  return (
    <View style={styles.tierBody}>
      {p.fields.map((f) => {
        const errs = p.errors[f.key] ?? [];
        return (
          <View key={f.key} style={styles.field}>
            {f.type !== 'boolean' ? (
              <Txt
                variant="label"
                color={errs.length ? 'danger' : 'inkSecondary'}
                style={styles.label}
              >
                {f.optional ? `${f.label} (${t('form.optional')})` : f.label}
              </Txt>
            ) : null}
            <Control
              f={f}
              value={p.values[f.key]}
              invalid={errs.length > 0}
              set={(v) => p.onEdit(f, v)}
            />
            {f.help && !errs.length ? (
              <Txt variant="caption" color="inkMuted">
                {f.help}
              </Txt>
            ) : null}
            {errs.map((e) => (
              <Txt key={e} variant="caption" color="danger" testID={`field-error-${f.key}`}>
                {e}
              </Txt>
            ))}
          </View>
        );
      })}
    </View>
  );
}

export function BlueprintForm({
  blueprint: bp,
  initialProps,
  onChange,
  beatStop,
  onToggleBeatStop,
}: BlueprintFormProps): ReactNode {
  const { t } = useI18n();
  const { colors } = useTheme();
  const [values, setValues] = useState<FormValues>(() => initialValues(bp, initialProps));
  const [styleOpen, setStyleOpen] = useState(false);
  const errors = useMemo(() => fieldErrors(bp, values), [bp, values]);
  const tiers = useMemo(() => partitionFields(bp.fields), [bp.fields]);
  const styleErrorCount = useMemo(
    () => tiers.style.reduce((n, f) => n + ((errors[f.key]?.length ?? 0) > 0 ? 1 : 0), 0),
    [tiers.style, errors],
  );
  const hasStyleTier = tiers.style.length > 0 || onToggleBeatStop !== undefined;
  const showStyle = styleOpen || styleErrorCount > 0;
  const emit = useRef(onChange);
  emit.current = onChange;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) return void (first.current = false);
    emit.current(toCueProps(bp, values));
  }, [bp, values]);
  const onEdit = (f: BlueprintFieldSpec, v: Parameters<typeof setValue>[2]): void =>
    setValues((cur) => setValue(cur, f, v));

  return (
    <View style={styles.form} testID="blueprint-form">
      {errorCount(errors) > 0 ? (
        <Txt variant="meta" color="danger" testID="blueprint-form-invalid">
          {t('form.invalid')}
        </Txt>
      ) : null}
      <View style={styles.tier} testID="cue-tier-content">
        {hasStyleTier ? <SectionLabel>{t('form.tier.content')}</SectionLabel> : null}
        <FieldList fields={tiers.content} values={values} errors={errors} onEdit={onEdit} />
      </View>
      {hasStyleTier ? (
        <View
          style={[styles.accordion, { borderColor: colors.hairline }]}
          testID="cue-tier-style"
        >
          <Press
            accessibilityRole="button"
            accessibilityState={{ expanded: showStyle }}
            onPress={() => setStyleOpen((o) => !o)}
            testID="cue-tier-style-toggle"
            style={styles.accordionHead}
          >
            <Txt
              variant="label"
              color={styleErrorCount > 0 ? 'danger' : 'inkSecondary'}
              style={styles.label}
            >
              {t('form.tier.style')}
            </Txt>
            <Glyph
              name={showStyle ? 'chevron-up' : 'chevron-down'}
              size={16}
              color={styleErrorCount > 0 ? 'danger' : 'inkMuted'}
            />
          </Press>
          {showStyle ? (
            <View style={styles.accordionBody}>
              <FieldList fields={tiers.style} values={values} errors={errors} onEdit={onEdit} />
              {onToggleBeatStop ? (
                <View style={styles.beatRow}>
                  <Txt variant="label" style={styles.label}>
                    {t('cue.beatStop')}
                  </Txt>
                  <Toggle
                    value={!!beatStop}
                    onValueChange={onToggleBeatStop}
                    accessibilityLabel={t('cue.beatStop')}
                    testID="cue-sheet-beat-stop"
                  />
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : null}
      <ActionButton
        label={t('form.reset')}
        variant="ghost"
        quiet
        icon="rotate-ccw"
        testID="blueprint-form-reset"
        onPress={() => setValues(initialValues(bp, bp.sampleProps))}
        style={styles.reset}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: space.lg },
  tier: { gap: space.xs },
  tierBody: { gap: space.md },
  field: { gap: space.xxs },
  label: { flex: 1, flexShrink: 1 },
  accordion: { borderWidth: 1, borderRadius: radius.md, overflow: 'hidden' },
  accordionHead: {
    minHeight: MIN_TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.md,
  },
  accordionBody: { paddingHorizontal: space.md, paddingBottom: space.md, gap: space.md },
  beatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: MIN_TOUCH,
    gap: space.md,
  },
  reset: { alignSelf: 'flex-start' },
});
