// The ⋯ menu shared by the list row and the grid tile of a novel.
import type { StringKey } from '../i18n/i18n.ts';
import type { MenuItem } from '../ui/PopoverMenu.tsx';

export function novelMenuItems(
  t: (key: StringKey) => string,
  id: string,
  on: { onExport(): void; onSettings(): void; onDelete(): void },
): MenuItem[] {
  return [
    {
      label: t('library.menu.export'),
      icon: 'share',
      onPress: on.onExport,
      testID: `novel-export-${id}`,
    },
    {
      label: t('library.menu.settings'),
      icon: 'settings',
      onPress: on.onSettings,
      testID: `novel-settings-${id}`,
    },
    {
      label: t('library.menu.trash'),
      icon: 'trash-2',
      destructive: true,
      onPress: on.onDelete,
      testID: `novel-delete-${id}`,
    },
  ];
}
