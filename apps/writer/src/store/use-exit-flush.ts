// Shared exit-flush hook for ChapterEditorScreen and NoteScreen: persists pending hybrid-autosave
// edits before React Navigation removes the screen, and exposes `flushAndGo` for Back buttons.
import { useCallback, useEffect, useRef } from 'react';

interface BeforeRemoveEvent {
  preventDefault(): void;
  data: { action: unknown };
}

interface ExitFlushNav {
  addListener(type: 'beforeRemove', cb: (e: BeforeRemoveEvent) => void): () => void;
  dispatch(action: never): void;
}

export function useExitFlush(
  navigation: unknown,
  hasPending: () => boolean,
  flush: () => Promise<void>,
): (go: () => void) => void {
  const leaving = useRef(false);

  useEffect(() => {
    const nav = navigation as ExitFlushNav;
    return nav.addListener('beforeRemove', (e) => {
      if (leaving.current || !hasPending()) return;
      e.preventDefault();
      leaving.current = true;
      void flush().finally(() => nav.dispatch(e.data.action as never));
    });
  }, [navigation, flush, hasPending]);

  return useCallback(
    (go: () => void) => {
      if (hasPending()) {
        leaving.current = true;
        void flush().finally(go);
      } else {
        go();
      }
    },
    [hasPending, flush],
  );
}
