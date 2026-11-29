// Debounced autosave (pure): `push` replaces the pending value and restarts the timer; `flush`
// saves it now (used on unmount so the last edit is never lost); `cancel` drops it.
export interface Autosave<T> {
  push(value: T): void;
  flush(): void;
  cancel(): void;
}

export function createAutosave<T>(
  save: (value: T) => void,
  ms: number,
  setTimer: (fn: () => void, ms: number) => unknown = (fn, d) => setTimeout(fn, d),
  clearTimer: (h: unknown) => void = (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
): Autosave<T> {
  let handle: unknown = null;
  let pending: { value: T } | null = null;
  const stop = (): void => {
    if (handle !== null) clearTimer(handle);
    handle = null;
  };
  const flush = (): void => {
    stop();
    const next = pending;
    pending = null;
    if (next) save(next.value);
  };
  return {
    push(value) {
      pending = { value };
      stop();
      handle = setTimer(flush, ms);
    },
    flush,
    cancel() {
      stop();
      pending = null;
    },
  };
}
