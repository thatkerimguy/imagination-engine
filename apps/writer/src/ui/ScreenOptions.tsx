// `<Stack.Screen options>` that only applies while its page is the visible one. The root tab pager
// hosts Library, Notes and Search inside one route, so each page's header actions must hand over
// the shared StackTopBar as the pager settles. Outside a pager every page counts as active.
import { Stack } from 'expo-router';
import { createContext, useContext, type ComponentProps, type ReactNode } from 'react';

export const PageActiveContext = createContext(true);

export const usePageActive = (): boolean => useContext(PageActiveContext);

type Options = ComponentProps<typeof Stack.Screen>['options'];

const NO_HEADER_RIGHT = (): ReactNode => null;

export function ScreenOptions({ options }: { options: Options }): ReactNode {
  const active = usePageActive();
  if (!active) return null;
  // Deterministic header contract: always specify headerRight so React Navigation's option merge
  // never leaks a previous root tab's action icons onto Settings or another tab.
  const normalized: Options =
    options && typeof options === 'object'
      ? { title: '', headerRight: NO_HEADER_RIGHT, ...options }
      : options;
  return <Stack.Screen options={normalized} />;
}
