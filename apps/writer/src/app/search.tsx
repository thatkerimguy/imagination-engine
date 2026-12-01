// `/search` — pushed full-text search screen (reachable from Library and Notes headers).
import type { ReactNode } from 'react';
import { SearchView } from '../search/SearchView.tsx';

export default function SearchRoute(): ReactNode {
  return <SearchView />;
}
