// Pure rules for the Book Outline: a one-part book is a flat chapter list; two or more parts
// get collapsible accordion headers (`Part 1 · 4 ch · 9,420 words`). The data model stays seasons.

/** Flat until the author adds a second part. */
export const isFlatOutline = (partCount: number): boolean => partCount <= 1;

/** `Season 3`, `Volume 2`, `Arc 1`, `Part 4`: the auto-generated title nobody typed. */
export const isDefaultPartTitle = (title: string): boolean =>
  /^(Season|Volume|Arc|Part)\s+\d+$/i.test(title.trim()) || title.trim() === '';

/** Heading text: `Part 2`, or `Part 2 · The Drowned City` when the author named the part. */
export function partHeading(label: string, index: number, title: string): string {
  const base = `${label} ${index + 1}`;
  return isDefaultPartTitle(title) ? base : `${base} · ${title.trim()}`;
}
