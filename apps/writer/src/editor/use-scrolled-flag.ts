// Whether a scroll view has left its top edge (drives the top bar's hairline). Re-renders only
// when the flag flips, not on every scroll event.
import { useCallback, useRef, useState, type RefObject } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

type ScrollHandler = (e: NativeSyntheticEvent<NativeScrollEvent>) => void;

export function useScrolledFlag(
  threshold = 4,
): readonly [boolean, ScrollHandler, RefObject<number>] {
  const [scrolled, setScrolled] = useState(false);
  const flag = useRef(false);
  const scrollY = useRef(0);
  const onScroll = useCallback<ScrollHandler>(
    (e) => {
      const y = e.nativeEvent.contentOffset.y;
      scrollY.current = y;
      const next = y > threshold;
      if (flag.current === next) return;
      flag.current = next;
      setScrolled(next);
    },
    [threshold],
  );
  return [scrolled, onScroll, scrollY] as const;
}
