// Spanish dictionary (frozen on English fallback for new 07C-1 keys until 08B localization pass).
import { esContent } from './es-content.ts';
import { esCore } from './es-core.ts';
import { esDna } from './es-dna.ts';
import { esEditor } from './es-editor.ts';
import { esDnaPresets } from './es-dna-presets.ts';
import { esGimmicks } from './es-gimmicks.ts';
import { esHelp } from './es-help.ts';
import { esNotes } from './es-notes.ts';
import { esPacks } from './es-packs.ts';
import { esMetrics } from './es-metrics.ts';
import { esPicker } from './es-picker.ts';
import { esScreens } from './es-screens.ts';
import type { StringKey } from './strings-en.ts';

export const es: Partial<Record<StringKey, string>> = {
  ...esCore,
  ...esScreens,
  ...esContent,
  ...esGimmicks,
  ...esDna,
  ...esDnaPresets,
  ...esPacks,
  ...esHelp,
  ...esNotes,
  ...esPicker,
  ...esMetrics,
  ...esEditor,
};
