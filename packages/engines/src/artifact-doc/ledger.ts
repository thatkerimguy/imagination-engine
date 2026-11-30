// artifact-doc extra document types (OVERHAUL-07B): manifest-ledger (ruled columns) and
// program-folio (centred folded programme). Pure DOM, author text via text nodes only.
import { cls, el } from '../shared/dom-safe.ts';

const c = (part: string): string => cls('artifact-doc', part);

/** Splits a row on " | " or a tab. */
export const splitCols = (row: string): string[] =>
  row
    .split(/\s\|\s|\t/)
    .map((s) => s.trim())
    .filter((s, _i, a) => s || a.length > 1);

/** Ruled rows; the last column of a multi-column row is right-aligned mono figures. */
export function ledgerRows(entries: readonly string[]): HTMLElement[] {
  return entries.map((row) => {
    const cols = splitCols(row);
    return el(
      'div',
      { class: c('lrow'), role: 'row' },
      ...cols.map((t, i) =>
        el(
          'span',
          {
            class:
              i === cols.length - 1 && cols.length > 1 ? `${c('lcell')} ${c('lnum')}` : c('lcell'),
            role: 'cell',
          },
          t,
        ),
      ),
    );
  });
}

/** Centred programme lines with a hairline between each. */
export function folioItems(entries: readonly string[]): HTMLElement[] {
  return entries.map((t) => el('p', { class: c('fitem') }, t));
}
