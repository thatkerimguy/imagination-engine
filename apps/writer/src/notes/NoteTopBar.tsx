// The note editor's slim top bar: Back, `118w · Saved`, Undo, Redo and the ⋯ menu.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { SaveStatus } from '../editor/SaveStatus.tsx';
import { IconBtn } from '../ui/IconBtn.tsx';
import { PopoverMenu, type MenuItem } from '../ui/PopoverMenu.tsx';
import { Press } from '../ui/Press.tsx';
import { TopBar } from '../ui/TopBar.tsx';
import { Txt } from '../ui/Txt.tsx';
import type { NoteDraft } from './use-note-draft.ts';

export interface NoteTopBarProps {
  words: number;
  draft: Pick<NoteDraft, 'status' | 'canUndo' | 'canRedo' | 'undo' | 'redo'>;
  scrolled: boolean;
  menu: readonly MenuItem[];
  onBack(): void;
  onStats(): void;
}

export function NoteTopBar({ draft, ...p }: NoteTopBarProps): ReactNode {
  const { t, formatNumber } = useI18n();
  return (
    <TopBar
      scrolled={p.scrolled}
      onBack={p.onBack}
      testID="editor-top-bar"
      titleSlot={
        <Press
          onPress={p.onStats}
          wash={null}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            minHeight: 44,
            alignSelf: 'flex-start',
          }}
          accessibilityRole="button"
          accessibilityLabel={t('note.statsA11y', { n: formatNumber(p.words) })}
          testID="stats-pill"
        >
          <Txt
            variant="meta"
            color="inkMuted"
          >{`${t('note.wordsShort', { n: formatNumber(p.words) })} · `}</Txt>
          <SaveStatus status={draft.status} />
        </Press>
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
