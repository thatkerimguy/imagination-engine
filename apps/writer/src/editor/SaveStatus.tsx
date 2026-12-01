import type { ReactNode } from 'react';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { StringKey } from '../i18n/i18n.ts';
import type { ChapterDraft } from '../store/use-chapter-draft.ts';
import { Txt } from '../ui/Txt.tsx';

const LABELS: Record<ChapterDraft['status'], StringKey> = {
  saved: 'common.saved',
  saving: 'note.save.saving',
  pending: 'note.save.edited',
  error: 'note.save.failed',
};

/** Quiet status UI: idle, edited, and normal background saves stay silent; only failures warn. */
export function SaveStatus({ status }: { status: ChapterDraft['status'] }): ReactNode {
  const { t } = useI18n();
  if (status !== 'error') return null;
  return (
    <Txt
      variant="meta"
      color="danger"
      testID="save-status"
      accessibilityLiveRegion="polite"
    >
      {t(LABELS[status])}
    </Txt>
  );
}
