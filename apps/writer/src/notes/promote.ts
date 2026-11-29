// Promote a note to a chapter, then open that chapter.
import { router } from 'expo-router';
import { useCallback } from 'react';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { routes } from '../routes.ts';
import { useRepository } from '../store/context.tsx';
import { promoteDocToChapter } from '../store/note-promote.ts';
import { useConfirm } from '../ui/ConfirmDialog.tsx';

export function usePromote(): (docId: string, novelId: string, seasonId: string) => Promise<void> {
  const repo = useRepository();
  const confirm = useConfirm();
  const { t } = useI18n();
  return useCallback(
    async (docId, novelId, seasonId) => {
      try {
        const chapter = await promoteDocToChapter(repo, docId, novelId, seasonId);
        router.push(routes.chapter(novelId, seasonId, chapter.id));
      } catch (err) {
        await confirm({
          title: t('note.promoteFailed'),
          message: err instanceof Error ? err.message : t('common.somethingWrong'),
          confirmLabel: t('common.ok'),
        });
      }
    },
    [repo, confirm, t],
  );
}
