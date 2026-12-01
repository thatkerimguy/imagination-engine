// Root tab shell (native): Material 3 tap-only top-level tabs (Library · Notes · Settings) inside
// the `/` route. No horizontal swipe capture, eliminating fast-swipe jitter and gesture conflicts
// with horizontal filter chips or carousels. Back on Notes / Settings unwinds to Library.
import { useEffect, useRef, type ReactNode } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import { resetHeaderScrolled } from '../ui/header-scroll.tsx';
import { useTheme } from '../ui/theme.tsx';
import { PagerPages, usePagerShell } from './pager-shell.tsx';
import { useRootTab } from './root-tab.ts';

export function RootTabsPager(): ReactNode {
  const { colors } = useTheme();
  const index = useRootTab();
  const shell = usePagerShell(index);
  const prev = useRef(index);

  useEffect(() => {
    shell.mount(index);
    if (prev.current === index) return;
    prev.current = index;
    resetHeaderScrolled();
    Keyboard.dismiss();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount reads stable state setter only
  }, [index]);

  return (
    <View
      style={[styles.viewport, { backgroundColor: colors.canvas }]}
      testID="root-tabs-pager"
    >
      <PagerPages index={index} mounted={shell.mounted} />
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: { flex: 1 },
});
