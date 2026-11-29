// The note editor's slim top bar: Back, `118 words ▾`, Undo, Redo and the ⋯ menu.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { WordPill } from '../editor/WordPill.tsx';
import { IconBtn } from '../ui/IconBtn.tsx';
import { PopoverMenu, type MenuItem } from '../ui/PopoverMenu.tsx';
import { TopBar } from '../ui/TopBar.tsx';
import type { NoteDraft } from './use-note-draft.ts';

export interface NoteTopBarProps {
  words: number;
  draft: Pick<NoteDraft, 'status' | 'canUndo' | 'canRedo' | 'undo' | 'redo'>;
  scrolled: boolean;
  menu: readonly MenuItem[];
  onBack(): void;
  onStats(): void;
  ribbonOpen?: boolean;
  onToggleRibbon?(): void;
}

export function NoteTopBar({ draft, ...p }: NoteTopBarProps): ReactNode {
  const { t } = useI18n();
  return (
    <TopBar
      scrolled={p.scrolled}
      onBack={p.onBack}
      testID="editor-top-bar"
      titleSlot={
        <WordPill
          words={p.words}
          status={draft.status}
          ribbonOpen={p.ribbonOpen}
          onToggleRibbon={p.onToggleRibbon}
          onStats={p.onStats}
        />
      }
      actions={
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <IconBtn
            icon="rotate-ccw"
            accessibilityLabel={t('note.undo')}
            onPress={draft.undo}
            disabled={!draft.canUndo}
            testID="undo-button"
          />
          <IconBtn
            icon="rotate-cw"
            accessibilityLabel={t('note.redo')}
            onPress={draft.redo}
            disabled={!draft.canRedo}
            testID="redo-button"
          />
          <PopoverMenu items={p.menu} accessibilityLabel={t('note.more')} testID="editor-menu" />
        </View>
      }
    />
  );
}
