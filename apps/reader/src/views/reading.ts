import type { DnaArchetypeId } from '@kn/core/dna';
import type { QualityTier } from '@kn/core/renderer';
import type { ChapterDocument, CueBlock, NovelManifest, SeasonManifest } from '@kn/core/guard';
import { h } from '../dom.ts';
import { loadChapter, loadNovel, loadSeason, novelUrl } from '../data.ts';
import { getPrefs, soundAllowed, type TierPreference } from '../prefs.ts';
import { inPreviewMode, reportEndpoint } from '../report-endpoint.ts';
import { renderBlock } from '../reading/blocks.ts';
import { readBookmark, saveBookmark } from '../reading/bookmark.ts';
import { Pacer } from '../reading/pacing.ts';
import type { Route } from '../router.ts';
import { createBlockHost } from '../runtime/block-host.ts';
import { seedTier } from '../runtime/tier-bus.ts';
import { deviceHints, resolveTier } from '../tier.ts';
import { applyTheme, type Cleanup, type ViewContext } from './shared.ts';

type ReadRoute = Extract<Route, { view: 'read' }>;

export interface ChapterData {
  novel: NovelManifest;
  season: SeasonManifest;
  chapter: ChapterDocument;
}

export interface MountOptions {
  startBlockId: string | null;
  /** Shown under the last segment (next chapter / back link). */
  footerLink: HTMLElement;
  /** Overrides the reader's own tier preference (writer preview). */
  tier?: TierPreference;
  /** Writer preview: drafts render, no bookmarks or URL updates, curtain optional. */
  preview?: { curtain: boolean; onAudioUnlocked(): void; onPosition?: (blockId: string) => void };
  /** Host accessibility setting (writer preview); forces the reduced tier. */
  reducedMotion?: boolean;
  /** DNA archetype used when the book has no visualDna. */
  dnaFallback?: DnaArchetypeId;
}

export async function readingView(v: ViewContext, route: ReadRoute): Promise<Cleanup> {
  const [novel, season, chapter] = await Promise.all([
    loadNovel(route.novel),
    loadSeason(route.novel, route.season),
    loadChapter(route.novel, route.season, route.chapter),
  ]);
  v.setBar(chapter.title, { view: 'chapters', novel: novel.id, season: season.id });
  if (chapter.status === 'draft') {
    applyTheme(v.main, novel.theme, season.accentColor);
    v.main.replaceChildren(h('p', { class: 'kn-empty' }, 'This chapter is not published yet.'));
    return () => undefined;
  }
  const mark = readBookmark(novel.id);
  const resume =
    mark?.chapterId === chapter.id && mark.seasonId === season.id ? mark.blockId : null;
  return mountChapter(
    v,
    { novel, season, chapter },
    {
      startBlockId: route.block ?? resume,
      footerLink: await nextLink(v, route, season.chapters),
    },
  );
}

function blueprintEngine(block: CueBlock, blueprints?: Record<string, unknown>): string | null {
  const bp = blueprints?.[block.blueprintId];
  if (bp && typeof bp === 'object' && 'engine' in bp && typeof bp.engine === 'string')
    return bp.engine;
  return null;
}

const hasAudioPreset = (p?: string): boolean => !!p && p !== 'none';
const hasAtmo = (a?: ChapterDocument['atmosphere']): boolean =>
  !!(a && (a.audioPreset || a.particlePreset || a.lightingPreset));

/** True if the chapter uses any audio-bed, audio-stinger, or scene audioPreset. */
export function chapterHasAudio(chapter: ChapterDocument): boolean {
  if (hasAudioPreset(chapter.atmosphere?.audioPreset)) return true;
  for (const b of chapter.blocks) {
    if (b.kind === 'scene-break' && hasAudioPreset(b.atmosphere?.audioPreset)) return true;
    if (b.kind !== 'cue') continue;
    const engine = blueprintEngine(b, chapter.blueprints);
    if (engine === 'audio-bed' || engine === 'audio-stinger') return true;
    if (engine === null && (typeof b.props.scene === 'string' || typeof b.props.foley === 'string'))
      return true;
  }
  return false;
}

/** True for tap-to-reveal / tap-triggered cues that should not block passive cues below. */
export function isInteractiveCue(block: CueBlock, blueprints?: Record<string, unknown>): boolean {
  const engine = blueprintEngine(block, blueprints);
  if (engine === 'tactile-reveal') return true;
  return block.props.trigger === 'tap';
}

/** Renders and paces one chapter from in-memory data (shared by reading and writer preview). */
export function mountChapter(v: ViewContext, data: ChapterData, opts: MountOptions): Cleanup {
  const { novel, season, chapter } = data;
  const preview = opts.preview;
  applyTheme(v.main, novel.theme, season.accentColor);
  const blocks = chapter.blocks;
  const elements = blocks.map(renderBlock);
  const endpoint = reportEndpoint();
  let closeReport: (() => void) | null = null;
  const footer = h(
    'footer',
    { class: 'kn-chapter-end', hidden: true },
    h('span', { class: 'kn-break-mark' }, '◆'),
    opts.footerLink,
    endpoint && !preview && !inPreviewMode()
      ? h(
          'button',
          {
            type: 'button',
            class: 'kn-report-btn',
            'data-testid': 'report-abuse',
            onClick: (e: Event) => {
              const returnFocus = e.currentTarget as HTMLElement;
              void import('./report-modal.ts').then((m) => {
                closeReport?.();
                closeReport = m.openReportModal({
                  endpoint,
                  novelSlug: novel.id,
                  chapterSlug: chapter.id,
                  returnFocus,
                });
              });
            },
          },
          'Report abuse',
        )
      : null,
  );
  const article = h(
    'article',
    { class: 'kn-chapter' },
    h(
      'header',
      { class: 'kn-hero' },
      h('p', { class: 'kn-card-kicker' }, season.title),
      h('h1', {}, chapter.title),
    ),
    ...elements,
    footer,
  );
  v.main.replaceChildren(article);
  let detachDnaFn: (() => void) | null = null;
  // Book Visual DNA lands on open, even for prose-only chapters (own lazy chunk).
  void import('../dna-apply.ts').then(async (d) => {
    const dna = await d.bookDna(chapter.visualDna ?? novel.visualDna, opts.dnaFallback);
    if (!article.isConnected || disposed) return;
    d.attachDna(v.main, dna);
    detachDnaFn = () => d.detachDna(v.main);
  });

  const restoreAt = opts.startBlockId ? blocks.findIndex((b) => b.id === opts.startBlockId) : -1;
  const tierPref = opts.tier ?? getPrefs().tier;
  const calm = !!opts.reducedMotion || getPrefs().calmMode;
  const tier: QualityTier = resolveTier(tierPref, deviceHints(calm));
  document.documentElement.dataset.tier = tier;
  seedTier(tier, calm);
  v.audio.setCalm(calm || tier === 'reduced');
  // The GL stage keeps full 2x sharpness only for an explicit High choice (webgl-stage.ts).
  document.documentElement.dataset.tierPref = tierPref;

  const pacer = new Pacer({
    blocks,
    elements,
    tier,
    restoreIndex: restoreAt > 0 ? restoreAt : null,
    isInteractive: (block) => isInteractiveCue(block, chapter.blueprints),
    engineOf: (block) => blueprintEngine(block, chapter.blueprints),
    createHost: (block: CueBlock, el, t) =>
      createBlockHost(block, el, t, {
        audio: v.audio,
        resolveAsset: (path) => novelUrl(novel.id, path),
        dnaRoot: v.main,
        visualDna: chapter.visualDna ?? novel.visualDna,
        dnaFallback: opts.dnaFallback,
        blueprints: chapter.blueprints,
      }),
    onPosition(blockId) {
      if (preview) return preview.onPosition?.(blockId);
      saveBookmark(novel.id, { seasonId: season.id, chapterId: chapter.id, blockId });
      history.replaceState(history.state, '', `#b-${blockId}`);
    },
    onFinished: () => undefined,
    onLastSegment: () => (footer.hidden = false),
  });

  let disposed = false;
  let disposeAtmosphere: (() => void) | null = null;
  const hasAtmosphere =
    hasAtmo(chapter.atmosphere) ||
    blocks.some((b) => b.kind === 'scene-break' && hasAtmo(b.atmosphere));
  const needsCurtain =
    !calm && chapterHasAudio(chapter) && !v.audio.unlocked && !(preview && !preview.curtain);
  if (chapterHasAudio(chapter) && !needsCurtain) void v.audio.preload?.();
  const curtain = needsCurtain
    ? Promise.all([import('../curtain.ts'), v.audio.preload?.()]).then(([m]) =>
        disposed
          ? undefined
          : m.showCurtain(
              document.body,
              chapter.title,
              `${novel.title} · ${season.title}`,
              (sound) => {
                v.audio.unlock(sound && !calm && soundAllowed(getPrefs()));
                preview?.onAudioUnlocked();
              },
            ),
      )
    : Promise.resolve();
  void curtain.then(() => {
    if (disposed) return;
    void pacer.start();
    if (hasAtmosphere) {
      void import('../runtime/scene-atmosphere.ts').then((m) => {
        if (disposed) return;
        disposeAtmosphere = m.mountSceneAtmosphere({
          root: v.main,
          blocks,
          elements,
          chapterAtmosphere: chapter.atmosphere,
          audio: v.audio,
          tier,
          calm,
          restoreIndex: restoreAt > 0 ? restoreAt : null,
        }).dispose;
      });
    }
  });

  return () => {
    disposed = true;
    detachDnaFn?.();
    detachDnaFn = null;
    disposeAtmosphere?.();
    disposeAtmosphere = null;
    closeReport?.();
    document.querySelector('.kn-curtain')?.remove();
    pacer.dispose();
    v.audio.stopAmbient(1.2);
  };
}

async function nextLink(
  v: ViewContext,
  route: ReadRoute,
  order: readonly string[],
): Promise<HTMLElement> {
  const i = order.indexOf(route.chapter);
  const nextId = order[i + 1];
  let next: ChapterDocument | null = null;
  if (nextId) next = await loadChapter(route.novel, route.season, nextId).catch(() => null);
  if (next && next.status === 'published') {
    return v.link({ ...route, chapter: next.id, block: null }, `Next: ${next.title} →`);
  }
  return v.link({ view: 'chapters', novel: route.novel, season: route.season }, 'Back to chapters');
}
