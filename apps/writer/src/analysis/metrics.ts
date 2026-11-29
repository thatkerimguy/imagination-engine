// Shared contract for the 27 real-time text metrics: the result shape produced by
// realtime.ts `analyzeDocument()` and the labels / formatters used by the ribbon and sheets.
import type { StringKey } from '../i18n/strings-en.ts';
import type { MetricId } from '../store/writer-prefs.ts';

export type { MetricId } from '../store/writer-prefs.ts';
export { METRIC_IDS } from '../store/writer-prefs.ts';

export type DocumentMetrics = Readonly<Record<MetricId, number>> & {
  /** SMOG is only reliable from 30 sentences; below that it is flagged as an estimate. */
  readonly smogIsEstimate: boolean;
};

export interface TypingSpeed {
  cpm: number;
  wpm: number;
}

export interface AnalyzeOptions {
  /** Also count `gits-cyberbrain-chat` message lines (module prop `messages`). Default false. */
  includeChat?: boolean;
  /** Live typing speed from a TypingMeter; 0 when omitted. */
  typing?: TypingSpeed;
}

/** Rolling 60 s typing-speed window that pauses after 5 s idle (implemented in realtime.ts). */
export interface TypingMeter {
  /** Reports the document's current character count at time `now` (ms). */
  record(totalChars: number, now: number): void;
  speed(now: number): TypingSpeed;
  reset(): void;
}

export type MetricGroup = 'counts' | 'vocabulary' | 'readability' | 'time' | 'speed';

export interface MetricInfo {
  id: MetricId;
  /** Full label key (`metric.<id>`): analysis drawer, picker sheet, a11y. */
  label: StringKey;
  /** Compact upper-case label key (`metric.<id>.short`) for the 38dp ribbon. */
  short: StringKey;
  group: MetricGroup;
  format(value: number): string;
}

const int = (v: number): string => Math.round(v).toLocaleString('en-US');
const dec = (v: number): string => (Number.isFinite(v) ? v.toFixed(1) : '–');
const pct = (v: number): string => `${dec(v)}%`;
const minutes = (v: number): string => {
  const s = Math.round(v * 60);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`;
};

const m = (id: MetricId, group: MetricGroup, format: (v: number) => string): MetricInfo => ({
  id,
  label: `metric.${id}` as StringKey,
  short: `metric.${id}.short` as StringKey,
  group,
  format,
});

/** Reading / speaking time values are minutes. Percentages are 0–100. */
export const METRICS: Readonly<Record<MetricId, MetricInfo>> = {
  chars: m('chars', 'counts', int),
  charsNoSpaces: m('charsNoSpaces', 'counts', int),
  words: m('words', 'counts', int),
  sentences: m('sentences', 'counts', int),
  paragraphs: m('paragraphs', 'counts', int),
  typingCpm: m('typingCpm', 'speed', int),
  typingWpm: m('typingWpm', 'speed', int),
  uniqueWords: m('uniqueWords', 'vocabulary', int),
  uniquePct: m('uniquePct', 'vocabulary', pct),
  mattr: m('mattr', 'vocabulary', pct),
  lexicalDensity: m('lexicalDensity', 'vocabulary', pct),
  grammarWords: m('grammarWords', 'vocabulary', int),
  contentWords: m('contentWords', 'vocabulary', int),
  syllables: m('syllables', 'counts', int),
  complexWords: m('complexWords', 'vocabulary', int),
  avgWordLength: m('avgWordLength', 'counts', dec),
  avgSentenceLength: m('avgSentenceLength', 'counts', dec),
  avgParagraphLength: m('avgParagraphLength', 'counts', dec),
  readingTime: m('readingTime', 'time', minutes),
  speakingTime: m('speakingTime', 'time', minutes),
  fleschEase: m('fleschEase', 'readability', dec),
  fleschKincaid: m('fleschKincaid', 'readability', dec),
  gunningFog: m('gunningFog', 'readability', dec),
  smog: m('smog', 'readability', dec),
  colemanLiau: m('colemanLiau', 'readability', dec),
  ari: m('ari', 'readability', dec),
  dialogueShare: m('dialogueShare', 'counts', pct),
};
