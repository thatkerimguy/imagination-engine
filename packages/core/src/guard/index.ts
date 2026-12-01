// `@kn/core/guard`: zero-dependency content checks for the reader (never pulls in Zod).
export { checkChapterDocument, checkNovelManifest, checkSeasonManifest } from './content.ts';
export { isUlid } from '../ids.ts';
export type {
  AtmosphereMeta,
  Block,
  ChapterDocument,
  CueBlock,
  NovelManifest,
  ParseResult,
  SeasonManifest,
} from '../schema.ts';
