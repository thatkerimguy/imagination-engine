// Pure keyed-row editing: every op returns new arrays and moves stable string keys in lockstep with
// rows, so React keys follow the row (not its index) through add, edit, reorder and remove.
import { moveAt, removeAt, replaceAt } from './form-model.ts';

export interface Keyed<T> {
  readonly rows: readonly T[];
  readonly keys: readonly string[];
}

export type NextKey = () => string;

/** Monotonic key source; one per mounted field. */
export function keySource(prefix = 'r'): NextKey {
  let n = 0;
  return () => `${prefix}${(n += 1)}`;
}

/** Keeps existing keys, appends fresh ones or trims the tail when the external length changes. */
export function syncKeys(keys: readonly string[], length: number, next: NextKey): string[] {
  if (keys.length === length) return [...keys];
  if (keys.length > length) return keys.slice(0, length);
  const out = [...keys];
  while (out.length < length) out.push(next());
  return out;
}

export function keyed<T>(rows: readonly T[], next: NextKey): Keyed<T> {
  return { rows: [...rows], keys: syncKeys([], rows.length, next) };
}

export function addRow<T>(s: Keyed<T>, row: T, next: NextKey): Keyed<T> {
  return { rows: [...s.rows, row], keys: [...s.keys, next()] };
}

export function editRow<T>(s: Keyed<T>, i: number, row: T): Keyed<T> {
  return { rows: replaceAt(s.rows, i, row), keys: [...s.keys] };
}

export function moveRow<T>(s: Keyed<T>, i: number, dir: 1 | -1): Keyed<T> {
  return { rows: moveAt(s.rows, i, dir), keys: moveAt(s.keys, i, dir) };
}

export const moveUp = <T>(s: Keyed<T>, i: number): Keyed<T> => moveRow(s, i, -1);
export const moveDown = <T>(s: Keyed<T>, i: number): Keyed<T> => moveRow(s, i, 1);

export function removeRow<T>(s: Keyed<T>, i: number): Keyed<T> {
  if (i < 0 || i >= s.rows.length) return { rows: [...s.rows], keys: [...s.keys] };
  return { rows: removeAt(s.rows, i), keys: removeAt(s.keys, i) };
}
