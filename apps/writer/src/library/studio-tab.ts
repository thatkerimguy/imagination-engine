export type StudioTab = 'details' | 'look';

/** `?tab=` value to a Book Studio tab; anything unknown opens Details. */
export const studioTab = (raw: string | string[] | undefined): StudioTab =>
  (Array.isArray(raw) ? raw[0] : raw) === 'look' ? 'look' : 'details';
