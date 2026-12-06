// Canonical English dictionary, composed from per-domain parts (each file stays under 250 lines).
// Every other language must provide every key (type-checked); {{name}} placeholders must match.
import { enBilling } from './en-billing.ts';
import { enContent } from './en-content.ts';
import { enCore } from './en-core.ts';
import { enDna } from './en-dna.ts';
import { enEditor } from './en-editor.ts';
import { enDnaPresets } from './en-dna-presets.ts';
import { enGimmicks } from './en-gimmicks.ts';
import { enHelp } from './en-help.ts';
import { enNotes } from './en-notes.ts';
import { enPacks } from './en-packs.ts';
import { enMetrics } from './en-metrics.ts';
import { enPicker } from './en-picker.ts';
import { enScreens } from './en-screens.ts';

export const en = {
  ...enCore,
  ...enScreens,
  ...enContent,
  ...enGimmicks,
  ...enDna,
  ...enDnaPresets,
  ...enPacks,
  ...enHelp,
  ...enNotes,
  ...enPicker,
  ...enMetrics,
  ...enEditor,
  ...enBilling,
} as const;

export type StringKey = keyof typeof en;
