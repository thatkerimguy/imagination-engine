// Settings › Publishing & Web › Web Publishing & API: Publish API URL, author token, public reader
// URL + Test connection, the Live Preview reader source and the optional gimmick pack manifest. Page wraps a KeyboardAwareScrollView
// (PageScroll) so focused fields always clear the IME.
import type { ReactNode } from 'react';
import { PackManifestCard } from '../packs/PackManifestCard.tsx';
import { PublishSettingsCard } from '../publish/PublishSettingsCard.tsx';
import { LivePreviewCard } from '../settings/LivePreviewCard.tsx';
import { Page } from '../ui/Page.tsx';

export default function PublishingSettingsScreen(): ReactNode {
  return (
    <Page testID="settings-publishing-screen" keyboardShouldPersistTaps="handled">
      <PublishSettingsCard />
      <LivePreviewCard />
      <PackManifestCard />
    </Page>
  );
}
