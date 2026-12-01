// Turkish dictionary (frozen on English fallback for new 07C-1 keys until 08B localization pass).
import type { StringKey } from './strings-en.ts';
import { trContent } from './tr-content.ts';
import { trCore } from './tr-core.ts';
import { trDna } from './tr-dna.ts';
import { trEditor } from './tr-editor.ts';
import { trDnaPresets } from './tr-dna-presets.ts';
import { trGimmicks } from './tr-gimmicks.ts';
import { trHelp } from './tr-help.ts';
import { trNotes } from './tr-notes.ts';
import { trPacks } from './tr-packs.ts';
import { trMetrics } from './tr-metrics.ts';
import { trPicker } from './tr-picker.ts';
import { trScreens } from './tr-screens.ts';

export const tr: Partial<Record<StringKey, string>> = {
  ...trCore,
  ...trScreens,
  ...trContent,
  ...trGimmicks,
  ...trDna,
  ...trDnaPresets,
  ...trPacks,
  ...trHelp,
  ...trNotes,
  ...trPicker,
  ...trMetrics,
  ...trEditor,
};
