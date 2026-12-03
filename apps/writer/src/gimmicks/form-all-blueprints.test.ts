// Every list/records field in all 34 signed starter blueprints survives add -> edit -> moveDown ->
// moveUp -> remove with keys in lockstep, and inline hitSlop never lets neighbours overlap.
import {
  resolveBlueprintProps,
  type BlueprintFieldSpec,
  type BlueprintRecord,
} from '@kn/core/gimmicks';
import { isSignedPackShape } from '@kn/core/gimmicks/packs';
import { describe, expect, it } from 'vitest';
import { BUNDLED_PACKS } from '../packs/bundled.ts';
import { inlineHitSlop } from '../ui/inline-slop.ts';
import { blankRecord, listOf, recordsOf } from './form-model.ts';
import {
  addRow,
  editRow,
  keyed,
  keySource,
  moveDown,
  moveUp,
  removeRow,
  syncKeys,
  type Keyed,
} from './row-ops.ts';

type RowField = Extract<BlueprintFieldSpec, { type: 'list' | 'records' }>;
const SIGNED = BUNDLED_PACKS.filter(isSignedPackShape).flatMap((p) => p.blueprints);
const rowFields = SIGNED.flatMap((bp) =>
  bp.fields
    .filter((f): f is RowField => f.type === 'list' || f.type === 'records')
    .map((f) => ({ bp, f })),
);

function filled(f: RowField): string | BlueprintRecord {
  if (f.type === 'list') return 'Edited row';
  const row = blankRecord(f.columns);
  for (const c of f.columns) if (c.type === 'text') row[c.key] = 'Edited';
  return row;
}

function cycle<T>(rows: readonly T[], fresh: T, edited: T): void {
  const next = keySource();
  const s0 = keyed(rows, next);
  const n = rows.length;
  const s1 = addRow(s0, fresh, next);
  expect(s1.rows).toHaveLength(n + 1);
  const newKey = s1.keys[n]!;
  expect(s0.keys).not.toContain(newKey);
  const s2 = editRow(s1, n, edited);
  expect(s2.rows[n]).toEqual(edited);
  expect(s2.keys).toEqual(s1.keys);
  const at = Math.max(0, n - 1);
  const s3: Keyed<T> = moveDown(s2, at);
  expect(s3.rows).toHaveLength(n + 1);
  if (n > 0) {
    expect(s3.keys[at]).toBe(newKey);
    expect(s3.rows[at]).toEqual(edited);
    expect(s3.rows[n]).toBe(rows[n - 1]);
  }
  const s4 = moveUp(s3, n > 0 ? n : 0);
  expect(s4.rows).toEqual(s2.rows);
  expect(s4.keys).toEqual(s2.keys);
  const s5 = removeRow(s4, s4.keys.indexOf(newKey));
  expect(s5.rows).toEqual([...rows]);
  expect(s5.keys).toEqual(s0.keys);
  for (const r of rows) expect(s5.rows).toContain(r);
  expect(s0.rows).toEqual([...rows]);
}

describe('row ops across all signed blueprints', () => {
  it('loads all 34 blueprints with list/records fields to exercise', () => {
    expect(SIGNED).toHaveLength(34);
    expect(rowFields.length).toBeGreaterThan(0);
  });

  it.each(rowFields.map(({ bp, f }) => [`${bp.id}.${f.key}`, bp, f] as const))(
    '%s round-trips add/edit/move/remove',
    (_, bp, f) => {
      const raw = bp.defaultProps[f.key];
      if (f.type === 'list') cycle(listOf(raw), '', filled(f) as string);
      else cycle(recordsOf(raw), blankRecord(f.columns), filled(f) as BlueprintRecord);
      expect(resolveBlueprintProps(bp, { ...bp.defaultProps }).ok).toBe(true);
    },
  );

  it('remove out of range deletes nothing; external resync keeps surviving keys', () => {
    const next = keySource();
    const s = keyed(['a', 'b'], next);
    expect(removeRow(s, 5)).toEqual(s);
    expect(removeRow(s, -1)).toEqual(s);
    expect(syncKeys(s.keys, 2, next)).toEqual(s.keys);
    expect(syncKeys(s.keys, 1, next)).toEqual([s.keys[0]]);
    const grown = syncKeys(s.keys, 3, next);
    expect(grown.slice(0, 2)).toEqual(s.keys);
    expect(new Set(grown).size).toBe(3);
  });
});

describe('inlineHitSlop', () => {
  it('keeps horizontal slop within the gap for compact box/gap pairs', () => {
    for (const box of [24, 28, 32, 36, 40, 44, 48])
      for (const gap of [0, 2, 4, 6, 8, 10, 12, 16]) {
        const s = inlineHitSlop(box, gap);
        expect((s.left ?? 0) + (s.right ?? 0)).toBeLessThanOrEqual(gap);
        expect(s.left).toBeGreaterThanOrEqual(0);
        expect((s.top ?? 0) * 2 + box).toBeGreaterThanOrEqual(48);
      }
    expect(inlineHitSlop(36, 12)).toEqual({ top: 6, bottom: 6, left: 6, right: 6 });
  });
});
