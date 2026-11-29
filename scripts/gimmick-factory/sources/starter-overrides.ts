// Patches for starter blueprints that live in @kn/engines (frozen for this task). The factory
// applies them on top of the starter before signing, so shipped packs stay consistent:
// sampleProps[variantKey] must equal defaultProps[variantKey] (Gate 3).
import type { BlueprintFieldSpec } from './kit.ts';

export interface StarterPatch {
  sampleProps?: Record<string, unknown>;
  defaultProps?: Record<string, unknown>;
  extraFields?: BlueprintFieldSpec[];
}

const PAGES_FIELD: BlueprintFieldSpec = {
  key: 'pages',
  label: 'File pages',
  type: 'records',
  optional: true,
  minItems: 0,
  maxItems: 5,
  itemLabel: 'Page',
  columns: [
    { key: 'heading', label: 'Heading', type: 'text', optional: true },
    { key: 'body', label: 'Page text', type: 'text' },
  ],
};

export const STARTER_PATCHES: Record<string, StarterPatch> = {
  'level-up-chord': { sampleProps: { foley: 'level-chord' } },
  'crt-scanline-glitch': { sampleProps: { effect: 'crt-scanlines', caption: 'Signal dropping.' } },
  'rain-on-tin': { sampleProps: { scene: 'rain-tin', label: 'Rain on a loading dock' } },
  'blade-unsheathe': {
    sampleProps: { foley: 'unsheathe', label: 'The guard drew his sword' },
  },
  'lore-footnote': { sampleProps: { style: 'footnote' } },
  'ember-storm': {
    sampleProps: { preset: 'embers', caption: 'Sparks climbed off the burning roofs.' },
  },
  'frost-creep-chill': {
    sampleProps: { effect: 'frost-creep', caption: 'Frost crept across the glass.' },
  },
  'falling-lines-poem': {
    sampleProps: {
      layout: 'falling-lines',
      entries: [{ text: 'Hello?' }, { text: 'hello?', indent: 3 }, { text: 'hello…', indent: 6 }],
    },
  },
  'gaslight-rewrite': { sampleProps: { mode: 'gaslight' } },
  'dual-pov-split': { sampleProps: { layout: 'dual-pov', leftLabel: 'Then', rightLabel: 'Now' } },
  'barroom-hum': { sampleProps: { scene: 'barroom-hum', label: 'Back room of the bar' } },
  'pov-whisper-note': { sampleProps: { style: 'pov-whisper' } },
  'cherry-blossom-drift': {
    sampleProps: { preset: 'blossoms', caption: 'Petals gathered on the path.' },
  },
  'police-dossier': {
    extraFields: [PAGES_FIELD],
    defaultProps: {
      pages: [
        { heading: 'Statement', body: 'Victim last seen leaving the Marlow Hotel at 21:40.' },
        { heading: 'Evidence log', body: 'One grey coat, size 40, found on the harbor fence.' },
        { heading: 'Follow-up', body: 'Re-interview the doorman. Check the 21:15 ferry list.' },
      ],
    },
  },
};
