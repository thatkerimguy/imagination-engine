import { useEffect, useRef } from 'react';
import { createAutosave, type Autosave } from './autosave.ts';

/** Debounced save that always calls the latest `save` and flushes pending edits on unmount. */
export function useAutosave<T>(save: (value: T) => void, ms = 600): Autosave<T> {
  const latest = useRef(save);
  latest.current = save;
  const ref = useRef<Autosave<T> | null>(null);
  ref.current ??= createAutosave<T>((v) => latest.current(v), ms);
  useEffect(() => () => ref.current?.flush(), []);
  return ref.current;
}
