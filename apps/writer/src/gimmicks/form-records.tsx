// List (string rows) and records (object rows) controls: add, remove and reorder with stable row keys.
import type { BlueprintRecord, RecordColumn, BlueprintFieldSpec } from '@kn/core/gimmicks';
import { useRef, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { ActionButton } from '../ui/ActionButton.tsx';
import { Field } from '../ui/Field.tsx';
import { SegmentControl } from '../ui/SegmentControl.tsx';
import { Stepper } from '../ui/Stepper.tsx';
import { Txt } from '../ui/Txt.tsx';
import { space } from '../ui/tokens.ts';
import { tapFeedback } from '../ui/haptics.ts';
import { OptionGrid } from '../ui/controls/OptionGrid.tsx';
import { blankRecord, listOf, numberOf, recordsOf, setCell, textOf } from './form-model.ts';
import { RowHead } from './RowHead.tsx';
import { addRow, editRow, keySource, moveRow, removeRow, syncKeys, type Keyed } from './row-ops.ts';

type ListSpec = Extract<BlueprintFieldSpec, { type: 'list' }>;
type RecordsSpec = Extract<BlueprintFieldSpec, { type: 'records' }>;

/** Keys follow rows through reorder/remove; an external length change appends or trims keys. */
function useRowKeys<T>(rows: readonly T[]): {
  s: Keyed<T>;
  next(): string;
  commit(n: Keyed<T>): T[];
} {
  const next = useRef(keySource()).current;
  const keys = useRef<string[]>([]);
  keys.current = syncKeys(keys.current, rows.length, next);
  const commit = (n: Keyed<T>): T[] => {
    keys.current = [...n.keys];
    return [...n.rows];
  };
  return { s: { rows, keys: keys.current }, next, commit };
}

export function ListField(p: {
  field: ListSpec;
  value: unknown;
  invalid: boolean;
  onChange(v: string[]): void;
}): ReactNode {
  const { t } = useI18n();
  const { field } = p;
  const { s, next, commit } = useRowKeys(listOf(p.value));
  const items = s.rows;
  const item = field.itemLabel ?? t('form.item');
  const min = field.minItems ?? 0;
  const apply = (n: Keyed<string>): void => p.onChange(commit(n));
  return (
    <View style={styles.stack}>
      {items.map((text, i) => (
        <View key={s.keys[i]} style={styles.stack}>
          <RowHead
            item={item}
            n={i}
            count={items.length}
            min={min}
            onMove={(d) => apply(moveRow(s, i, d))}
            onRemove={() => {
              tapFeedback();
              apply(removeRow(s, i));
            }}
          />
          <Field
            dense
            multiline
            testID={`field-${field.key}-${i}`}
            accessibilityLabel={`${item} ${i + 1}`}
            value={text}
            onChangeText={(v) => apply(editRow(s, i, v))}
            error={p.invalid && text.trim() === '' ? ' ' : null}
          />
        </View>
      ))}
      <ActionButton
        label={t('form.add', { item })}
        variant="secondary"
        compact
        icon="plus"
        disabled={field.maxItems !== undefined && items.length >= field.maxItems}
        testID={`field-${field.key}-add`}
        onPress={() => {
          tapFeedback();
          apply(addRow(s, '', next));
        }}
        style={styles.self}
      />
    </View>
  );
}

const MULTILINE_COLUMNS: ReadonlySet<string> = new Set(['lines', 'body', 'text', 'reveal']);

function Cell(p: {
  fieldKey: string;
  row: number;
  col: RecordColumn;
  value: unknown;
  onChange(v: string | number): void;
}): ReactNode {
  const { col } = p;
  const id = `field-${p.fieldKey}-${p.row}-${col.key}`;
  if (col.type === 'number')
    return (
      <View style={styles.self}>
        <Txt variant="caption" color="inkMuted">
          {col.label}
        </Txt>
        <Stepper
          compact
          testID={id}
          label={col.label}
          value={numberOf(p.value, 0)}
          min={-1e6}
          max={1e6}
          step={1}
          onChange={p.onChange}
        />
      </View>
    );
  if (col.type === 'select') {
    const options = col.options ?? [];
    const short = options.length <= 3 && options.every((o) => o.label.length <= 10);
    return short ? (
      <SegmentControl
        accessibilityLabel={col.label}
        value={textOf(p.value)}
        onChange={p.onChange}
        options={options.map((o) => ({
          value: o.value,
          label: o.label,
          testID: `${id}-${o.value}`,
        }))}
      />
    ) : (
      <OptionGrid
        role="radio"
        options={options}
        isSelected={(v) => v === textOf(p.value)}
        onPick={p.onChange}
        testIDFor={(v) => `${id}-${v}`}
      />
    );
  }
  return (
    <Field
      dense
      multiline={Boolean(col.multiline) || MULTILINE_COLUMNS.has(col.key)}
      label={col.label}
      testID={id}
      accessibilityLabel={col.label}
      value={textOf(p.value)}
      onChangeText={p.onChange}
    />
  );
}

export function RecordsField(p: {
  field: RecordsSpec;
  value: unknown;
  onChange(v: BlueprintRecord[]): void;
}): ReactNode {
  const { t } = useI18n();
  const { field } = p;
  const { s, next, commit } = useRowKeys(recordsOf(p.value));
  const rows = s.rows;
  const item = field.itemLabel ?? t('form.row');
  const min = field.minItems ?? 0;
  const apply = (n: Keyed<BlueprintRecord>): void => p.onChange(commit(n));
  return (
    <View style={styles.stack}>
      {rows.map((row, i) => (
        <View key={s.keys[i]} style={styles.stack}>
          <RowHead
            item={item}
            n={i}
            count={rows.length}
            min={min}
            onMove={(d) => apply(moveRow(s, i, d))}
            onRemove={() => apply(removeRow(s, i))}
          />
          {field.columns.map((col) => (
            <Cell
              key={col.key}
              fieldKey={field.key}
              row={i}
              col={col}
              value={row[col.key]}
              onChange={(v) => apply({ rows: setCell(rows, i, col, v), keys: s.keys })}
            />
          ))}
        </View>
      ))}
      <ActionButton
        label={t('form.add', { item })}
        variant="secondary"
        compact
        icon="plus"
        disabled={field.maxItems !== undefined && rows.length >= field.maxItems}
        testID={`field-${field.key}-add`}
        onPress={() => {
          tapFeedback();
          apply(addRow(s, blankRecord(field.columns), next));
        }}
        style={styles.self}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space.xs },
  self: { alignSelf: 'flex-start' },
});
