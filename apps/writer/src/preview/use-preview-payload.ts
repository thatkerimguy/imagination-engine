// Builds the exact message the reader preview renders: the novel and season from storage and
// the chapter from the editor's live (unsaved) draft when one is open.
import { Platform } from 'react-native';
import type { NovelManifest, SeasonManifest } from '@kn/core';
import { loadSettings, previewUrl, type PreviewMode } from '../settings/app-settings.ts';
import { useRepoQuery } from '../store/context.tsx';
import { draftKey, getLiveDraft } from '../store/live-drafts.ts';
import { catalogResolver } from '../store/blueprint-resolver.ts';
import { prepareChapter } from '../store/sanitize.ts';
import { loadOfflineReaderHtml } from './offline-reader';
import { previewDna, type PreviewLoadMessage, type PreviewTier } from './protocol.ts';

export interface PreviewPayload {
  mode: PreviewMode;
  /** Bundled reader HTML (offline mode); null when custom-url or when loading it failed. */
  html: string | null;
  /** Why the bundled reader could not be loaded (offline mode only). */
  htmlError: string | null;
  url: string | null;
  readerUrl: string;
  /** Chapter title shown in the Preview top chrome. */
  chapterTitle: string;
  /** `at` overrides the start block (the last reported reading position, after a remount). */
  build(tier: PreviewTier, at?: string): PreviewLoadMessage;
  /** True when the chapter came from the open editor rather than storage. */
  fromLiveDraft: boolean;
}

export type PreviewData = { ok: true; payload: PreviewPayload } | { ok: false; errors: string[] };

/** Non-empty marker: the Android asset WebView loads the reader from assets and ignores the HTML. */
const ASSET_WEBVIEW_HTML = '<!-- kn-reader-assets -->';

/** Android's KnReaderWebView serves split chunks itself, so the ~1 MB legacy HTML stays unread. */
function skipsLegacyHtml(): boolean {
  if (Platform.OS !== 'android') return false;
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- lazy: keep the native frame out of web/iOS
  const mod = require('./PreviewFrame.android.tsx') as { KN_ASSET_WEBVIEW_ENABLED: boolean };
  return mod.KN_ASSET_WEBVIEW_ENABLED;
}

export function usePreviewPayload(
  novelId: string,
  seasonId: string,
  chapterId: string,
  blockId: string | undefined,
) {
  return useRepoQuery<PreviewData>(
    `${novelId}/${seasonId}/${chapterId}/${blockId ?? ''}`,
    async (repo) => {
      const [settings, novel, season, stored] = await Promise.all([
        loadSettings(repo),
        repo.getNovel(novelId),
        repo.getSeason(novelId, seasonId),
        repo.getChapter(novelId, seasonId, chapterId),
      ]);
      const live = getLiveDraft(draftKey(novelId, seasonId, chapterId));
      const draft = live ?? stored;
      if (!novel || !season || !draft)
        return { ok: false, errors: ['This chapter no longer exists.'] };
      const prepared = prepareChapter(draft, await catalogResolver(repo.db, [draft]));
      if (!prepared.ok) return { ok: false, errors: prepared.errors };
      const chapter = prepared.chapter;
      const startBlockId =
        blockId && chapter.blocks.some((b) => b.id === blockId) ? blockId : undefined;
      let html: string | null = null;
      let htmlError: string | null = null;
      if (settings.previewMode === 'offline') {
        try {
          html = skipsLegacyHtml() ? ASSET_WEBVIEW_HTML : await loadOfflineReaderHtml();
        } catch (e) {
          htmlError = e instanceof Error ? e.message : 'The built-in reader could not be loaded.';
        }
      }
      const n: NovelManifest = novel;
      const s: SeasonManifest = season;
      return {
        ok: true,
        payload: {
          mode: settings.previewMode,
          html,
          htmlError,
          url: settings.previewMode === 'custom-url' ? previewUrl(settings.readerUrl) : null,
          readerUrl: settings.readerUrl,
          chapterTitle: chapter.title,
          fromLiveDraft: !!live,
          build: (tier, at) => {
            const start = at && chapter.blocks.some((b) => b.id === at) ? at : startBlockId;
            return {
              type: 'kn-preview-load',
              novel: n,
              season: s,
              chapter,
              tier,
              visualDna: previewDna(n),
              ...(start ? { startBlockId: start } : {}),
            };
          },
        },
      };
    },
  );
}
