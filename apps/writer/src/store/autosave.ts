// Hybrid debounced auto-save: idle debounce (default 1000 ms) + max-wait safety cap (default
// 10,000 ms) so rapid typing and formatting taps collapse without disk churn, continuous sprints
// still flush every 10 s, and a write in flight is never overlapped.
export type SaveStatus = 'saved' | 'pending' | 'saving' | 'error';

export const DEFAULT_AUTOSAVE_DELAY_MS = 1000;
export const DEFAULT_AUTOSAVE_MAX_WAIT_MS = 10_000;

export interface AutosaverOptions {
  delayMs?: number;
  maxWaitMs?: number;
}

export interface Autosaver<T> {
  schedule(value: T): void;
  /** True while an unsaved draft is queued or a write is currently in flight. */
  hasPending(): boolean;
  /** Saves any pending value now. Resolves when storage is up to date. */
  flush(): Promise<void>;
  dispose(): void;
}

export function createAutosaver<T>(
  save: (value: T) => Promise<void>,
  onStatus: (status: SaveStatus, error?: unknown) => void,
  options: number | AutosaverOptions = DEFAULT_AUTOSAVE_DELAY_MS,
): Autosaver<T> {
  const delayMs =
    typeof options === 'number' ? options : (options.delayMs ?? DEFAULT_AUTOSAVE_DELAY_MS);
  const maxWaitMs =
    typeof options === 'number'
      ? DEFAULT_AUTOSAVE_MAX_WAIT_MS
      : (options.maxWaitMs ?? DEFAULT_AUTOSAVE_MAX_WAIT_MS);
  let pending: { value: T } | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let maxTimer: ReturnType<typeof setTimeout> | null = null;
  let running: Promise<void> | null = null;

  const clearTimers = (): void => {
    if (timer) clearTimeout(timer);
    if (maxTimer) clearTimeout(maxTimer);
    timer = null;
    maxTimer = null;
  };

  const run = async (): Promise<void> => {
    clearTimers();
    while (running) await running;
    while (pending) {
      const { value } = pending;
      pending = null;
      let failed = false;
      onStatus('saving');
      running = save(value).then(
        () => onStatus(pending ? 'pending' : 'saved'),
        (err: unknown) => {
          failed = true;
          // Restore failed draft unless a newer edit has already superseded it.
          if (!pending) pending = { value };
          onStatus('error', err);
        },
      );
      try {
        await running;
      } finally {
        running = null;
      }
      if (failed) break;
    }
  };

  return {
    schedule(value) {
      pending = { value };
      onStatus('pending');
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => void run(), delayMs);
      if (!maxTimer && maxWaitMs > 0) {
        maxTimer = setTimeout(() => void run(), maxWaitMs);
      }
    },
    hasPending: () => pending !== null || running !== null,
    flush: run,
    dispose() {
      clearTimers();
    },
  };
}
