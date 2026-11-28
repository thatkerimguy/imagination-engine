// A boolean that turns itself off after `ms`; re-showing restarts the timer, cancel() clears it.
export interface TimedFlag {
  show(): void;
  cancel(): void;
}

export function createTimedFlag(
  set: (on: boolean) => void,
  ms: number,
  setTimer: (fn: () => void, ms: number) => unknown = (fn, d) => setTimeout(fn, d),
  clearTimer: (h: unknown) => void = (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
): TimedFlag {
  let handle: unknown = null;
  const clear = (): void => {
    if (handle !== null) clearTimer(handle);
    handle = null;
  };
  return {
    show() {
      clear();
      set(true);
      handle = setTimer(() => {
        handle = null;
        set(false);
      }, ms);
    },
    cancel: clear,
  };
}
