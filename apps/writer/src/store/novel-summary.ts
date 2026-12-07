// Bookshelf row data for each active book: counts, words, accent, cover and latest edit time —
// straight from node rows (word counts are maintained on every chapter save; no body reads).
import type { NodeRecord, NovelManifest, SectionLabel } from '@kn/core';
import {
  DNA_ARCHETYPES,
  isDnaArchetypeId,
  parseVisualDna,
  resolveVisualDna,
} from '@kn/core/dna';
import { previewDna } from '../preview/protocol.ts';
import { coverUriOf } from './covers.ts';
import { ms, toManifest } from './node-mapping.ts';
import type { NovelRepository } from './repository.ts';

export interface NovelSummary {
  id: string;
  title: string;
  subtitle?: string;
  author: string;
  sectionLabel: SectionLabel;
  seasonCount: number;
  chapterCount: number;
  /** Prose + dialogue words across every active chapter. */
  words: number;
  /** The novel's accent colour (theme `--accent` or Visual DNA accent). */
  accent?: string;
  /** Visual DNA ground colour for typographic default covers (dark / light). */
  coverBg?: string;
  coverBgLight?: string;
  /** Visual DNA title ink colour for typographic default covers (dark / light). */
  coverInk?: string;
  coverInkLight?: string;
  /** Cover art (`media_assets` via `nodes.cover_asset_id`), when set. */
  coverUri?: string;
  updatedAt: number;
}

function dnaCoverPalette(n: Pick<NovelManifest, 'id' | 'visualDna' | 'theme'>) {
  const raw = previewDna(n);
  const parsed = isDnaArchetypeId(raw) ? null : parseVisualDna(raw);
  const dna = isDnaArchetypeId(raw)
    ? DNA_ARCHETYPES[raw]
    : parsed?.ok
      ? parsed.dna
      : DNA_ARCHETYPES['editorial-minimal'];
  const dark = resolveVisualDna(dna, 'dark');
  const light = resolveVisualDna(dna, 'light');
  return {
    coverBg: dark.tokens['--dna-page-bg'] ?? dark.colors['--dna-bg'],
    coverInk: dark.colors['--dna-ink'],
    coverBgLight: light.tokens['--dna-page-bg'] ?? light.colors['--dna-bg'],
    coverInkLight: light.colors['--dna-ink'],
    accent: n.theme['--accent'] ?? dark.colors['--dna-accent'],
  };
}

export async function summarizeNovel(
  repo: NovelRepository,
  book: NodeRecord,
): Promise<NovelSummary> {
  const seasons = await repo.children(book.id, 'season');
  const active = new Set(seasons.map((s) => s.id));
  const chapters = (await repo.db.listNodes({ bookId: book.id, kinds: ['chapter'] })).filter(
    (c) => c.parentId !== null && active.has(c.parentId),
  );
  const n = toManifest(
    book,
    seasons.map((s) => s.id),
  );
  let updatedAt = ms(book.updatedAt);
  let words = 0;
  for (const c of chapters) {
    updatedAt = Math.max(updatedAt, ms(c.updatedAt));
    words += c.wordCount;
  }
  const dnaCover = dnaCoverPalette(n);
  const coverUri = await coverUriOf(repo, book);
  return {
    id: n.id,
    title: n.title,
    ...(n.subtitle ? { subtitle: n.subtitle } : {}),
    author: n.author,
    sectionLabel: n.sectionLabel,
    seasonCount: seasons.length,
    chapterCount: chapters.length,
    words,
    accent: dnaCover.accent,
    coverBg: dnaCover.coverBg,
    coverBgLight: dnaCover.coverBgLight,
    coverInk: dnaCover.coverInk,
    coverInkLight: dnaCover.coverInkLight,
    ...(coverUri ? { coverUri } : {}),
    updatedAt,
  };
}

/** Summaries of the given books, most recently edited first. */
export async function summarizeNovels(
  repo: NovelRepository,
  books: readonly NodeRecord[],
): Promise<NovelSummary[]> {
  const out: NovelSummary[] = [];
  for (const b of books) out.push(await summarizeNovel(repo, b));
  return out.sort((a, b) => b.updatedAt - a.updatedAt);
}
