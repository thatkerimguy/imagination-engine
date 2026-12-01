// `/settings` — Settings is the 3rd root peer tab (Library | Notes | Settings); this route
// focuses it inside the root pager so the bottom tab bar stays visible with no back arrow.
import type { ReactNode } from 'react';
import { RootTabRoute } from '../components/RootTabRoute.tsx';

export default function SettingsRoute(): ReactNode {
  return <RootTabRoute tab="settings" />;
}
