// Pure mount-set logic of the root tab pager: only the initial tab is mounted at launch; others
// mount on first visit (tap, swipe activation reveals its neighbours) and then stay mounted.
export const initialMounted = (index: number): ReadonlySet<number> => new Set([index]);

/** The same set when every id is already mounted, otherwise a new set with them added. */
export function withMounted(
  mounted: ReadonlySet<number>,
  ...ids: readonly number[]
): ReadonlySet<number> {
  return ids.every((i) => mounted.has(i)) ? mounted : new Set([...mounted, ...ids]);
}
