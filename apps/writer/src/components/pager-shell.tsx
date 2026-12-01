// Shared plumbing of both RootTabsPager builds (native and web): the three root pages
// (Library | Notes | Settings), lazy mounting (tabs mount on first visit, no idle warm-up),
// Android back unwinding (Notes / Settings → Library → exit), and tap-only page visibility.
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { LibraryView } from '../library/LibraryView.tsx';
import { NotesWorkspace } from '../notes/NotesWorkspace.tsx';
import { SettingsView } from '../settings/SettingsView.tsx';
import { PageActiveContext } from '../ui/ScreenOptions.tsx';
import { useBackIntercept } from '../ui/use-back-intercept.ts';
import { initialMounted, withMounted } from './pager-mount.ts';
import { setRootTab } from './root-tab.ts';
import { rootBackTarget } from './tab-pager-math.ts';

// Created once: React reuses identical elements, so switching tabs never re-renders the pages.
const PAGES: readonly ReactNode[] = [
  <LibraryView key="library" />,
  <NotesWorkspace key="notes" folderId={null} />,
  <SettingsView key="settings" />,
];

/** Which pages are mounted, plus Android back unwinding to Library. */
export function usePagerShell(index: number) {
  const [mounted, setMounted] = useState<ReadonlySet<number>>(() => initialMounted(index));
  const mount = (...ids: number[]): void => setMounted((m) => withMounted(m, ...ids));

  useBackIntercept([{ open: index !== 0, close: () => setRootTab(rootBackTarget(index) ?? 0) }]);
  return { mounted, mount };
}

/** Tap-only root tab slots: mounted pages keep state; inactive ones stay hidden from layout/a11y. */
export function PagerPages(p: { index: number; mounted: ReadonlySet<number> }): ReactNode {
  return PAGES.map((page, i) => {
    const active = i === p.index;
    return (
      <View
        key={i}
        style={[styles.page, !active && styles.hidden]}
        aria-hidden={!active}
        importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
        accessibilityElementsHidden={!active}
        testID={`root-page-${i}`}
      >
        <PageActiveContext.Provider value={active}>
          {p.mounted.has(i) ? page : null}
        </PageActiveContext.Provider>
      </View>
    );
  });
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  hidden: { display: 'none' },
});
