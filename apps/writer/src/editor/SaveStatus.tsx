import type { ReactNode } from 'react';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { StringKey } from '../i18n/i18n.ts';
import type { ChapterDraft } from '../store/use-chapter-draft.ts';
import { Press } from '../ui/Press.tsx';
import { Txt } from '../ui/Txt.tsx';

const LABELS: Record<ChapterDraft['status'], StringKey> = {
  saved: 'common.saved',
  saving: 'note.save.saving',
  pending: 'note.save.edited',
  error: 'note.save.failed',
};

/** Quiet status UI: idle, edited, and normal background saves stay silent; only failures warn. */
export function SaveStatus({
  status,
  onRetry,
}: {
  status: ChapterDraft['status'];
  onRetry?(): void;
}): ReactNode {
  const { t } = useI18n();
  if (status !== 'error') return null;
  const label = (
    <Txt variant="meta" color="danger" testID="save-status" accessibilityLiveRegion="polite">
      {t(LABELS[status])}
    </Txt>
  );
  if (!onRetry) return label;
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={t(LABELS[status])}
      onPress={onRetry}
      testID="save-status-retry"
    >
      {label}
    </Press>
  );
}
