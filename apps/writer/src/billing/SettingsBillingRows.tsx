// OVERHAUL-08A: Settings rows for Studio Unlock (top of Display) and the __DEV__-only override
// toggle (Diagnostics). Rows only: SettingsView keeps its four CardGroups.
import type { ReactNode } from 'react';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { ListRow } from '../ui/Page.tsx';
import { Toggle } from '../ui/Toggle.tsx';
import { useBilling } from './BillingProvider.tsx';

const IS_DEV = typeof __DEV__ !== 'undefined' && __DEV__;

export function StudioUnlockRow(): ReactNode {
  const { t } = useI18n();
  const { unlocked, localizedPrice, openUpgrade } = useBilling();
  return (
    <ListRow
      icon={unlocked ? 'check-circle' : 'star'}
      title={t('billing.settingsTitle')}
      subtitle={t(unlocked ? 'billing.settingsUnlockedSub' : 'billing.settingsLockedSub')}
      detail={unlocked ? t('billing.unlockedLabel') : localizedPrice}
      last
      testID="settings-studio-unlock"
      onPress={() => openUpgrade('settings')}
    />
  );
}

export function DevBillingRow(): ReactNode {
  const { t } = useI18n();
  const { unlocked, setDevUnlocked } = useBilling();
  if (!IS_DEV) return null;
  return (
    <ListRow
      icon="sliders"
      title={t('billing.devToggle')}
      subtitle={t('billing.devToggleSub')}
      last
      testID="settings-dev-billing-row"
      trailing={
        <Toggle
          value={unlocked}
          onValueChange={(on) => setDevUnlocked(on)}
          accessibilityLabel={t('billing.devToggle')}
          testID="settings-dev-billing"
        />
      }
    />
  );
}
