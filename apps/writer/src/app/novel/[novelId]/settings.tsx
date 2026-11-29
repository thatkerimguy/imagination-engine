// Book Studio: `Details | Look` tabs in one screen (merged Novel Settings + Visual DNA).
// Everything autosaves; there is no Save button. `?tab=look` opens the Look tab (deep links).
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { DnaStudioScreen } from '../../../dna/DnaStudioScreen.tsx';
import { BookDetailsTab } from '../../../library/BookDetailsTab.tsx';
import { useI18n } from '../../../i18n/I18nProvider.tsx';
import { UnderlineTabs, type TabOption } from '../../../ui/UnderlineTabs.tsx';
import { studioTab, type StudioTab } from '../../../library/studio-tab.ts';
import { space } from '../../../ui/tokens.ts';

export default function BookStudioScreen(): ReactNode {
  const { novelId, tab } = useLocalSearchParams<{ novelId: string; tab?: string }>();
  const { t } = useI18n();
  const [current, setCurrent] = useState<StudioTab>(studioTab(tab));
  const options: readonly TabOption<StudioTab>[] = [
    { value: 'details', label: t('studio.tab.details'), testID: 'studio-tab-details' },
    { value: 'look', label: t('studio.tab.look'), testID: 'studio-tab-look' },
  ];
  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: t('novel.settingsTitle') }} />
      <UnderlineTabs<StudioTab>
        options={options}
        value={current}
        onChange={setCurrent}
        accessibilityLabel={t('studio.tabsA11y')}
        fill
        style={{ paddingHorizontal: space.gutter }}
        testID="studio-tabs"
      />
      {current === 'look' ? (
        <DnaStudioScreen key={novelId} novelId={novelId} />
      ) : (
        <BookDetailsTab key={novelId} novelId={novelId} />
      )}
    </View>
  );
}
