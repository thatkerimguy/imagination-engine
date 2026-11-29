// Shared plumbing of both RootTabsPager builds (native UI-thread and web): the three root pages,
// lazy mounting (tabs mount on first visit, no idle warm-up), Android back unwinding (Notes / Search →
// Library → exit) and the page row markup with its accessibility hiding.
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { LibraryView } from '../library/LibraryView.tsx';
import { NotesWorkspace } from '../notes/NotesWorkspace.tsx';
import { SearchView } from '../search/SearchView.tsx';
import { PageActiveContext } from '../ui/ScreenOptions.tsx';
import { useBackIntercept } from '../ui/use-back-intercept.ts';
import { initialMounted, withMounted } from './pager-mount.ts';
import { setRootTab } from './root-tab.ts';
import { clampIndex, rootBackTarget } from './tab-pager-math.ts';

export const SEARCH_TAB = 2;

// Created once: React reuses identical elements, so switching tabs never re-renders the pages.
const PAGES: readonly ReactNode[] = [
  <LibraryView key="library" />,
  <NotesWorkspace key="notes" folderId={null} />,
  <SearchView key="search" />,
];

/** Which pages are mounted, plus `mountAround(i)` for the tabs a drag may reveal. */
export function usePagerShell(index: number) {
  const [mounted, setMounted] = useState<ReadonlySet<number>>(() => initialMounted(index));
  const mount = (...ids: number[]): void => setMounted((m) => withMounted(m, ...ids));
  const mountAround = (i: number): void => mount(clampIndex(i - 1), clampIndex(i + 1));

  useBackIntercept([{ open: index !== 0, close: () => setRootTab(rootBackTarget(index) ?? 0) }]);
  return { mounted, mount, mountAround };
}

/** The page row's children: one full-width slot per tab, inactive ones hidden from a11y. */
export function PagerPages(p: {
  index: number;
  width: number;
  mounted: ReadonlySet<number>;
}): ReactNode {
  return PAGES.map((page, i) => {
    const active = i === p.index;
    return (
      <View
        key={i}
        style={{ width: p.width }}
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
