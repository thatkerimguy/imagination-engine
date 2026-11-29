// Shared field specs + export templates for the speculative packs (kinetic-prose, margin-note,
// spatial-layout, particle-field, audio-bed, audio-stinger, screen-fx). Pure data.
import { multi, select, sound, text } from './kit.ts';
import type { BlueprintExports, BlueprintFieldSpec } from './kit.ts';

export const PROSE_FIELDS: BlueprintFieldSpec[] = [
  multi('text', 'Text'),
  select('effect', 'Effect', ['shiver', 'drop-cap', 'typewriter', 'echo', 'sink', 'pulse']),
  text('emphasisWord', 'Emphasised word', true),
  sound,
];

export const proseExports: BlueprintExports = {
  transcript: '{{text}}',
  summary: '{{text}}',
  epubXhtml: '<p class="kinetic">{{text}}</p>',
  royalRoadHtml: '<p>{{text}}</p>',
};

export const NOTE_FIELDS: BlueprintFieldSpec[] = [
  text('anchorText', 'Anchor words'),
  text('noteTitle', 'Note title'),
  multi('noteBody', 'Note text'),
  text('authorLabel', 'Signed by', true),
  select('style', 'Style', ['footnote', 'lore-card', 'scratch-out', 'pov-whisper']),
  sound,
];

export const noteExports: BlueprintExports = {
  transcript: '{{anchorText}} [{{noteTitle}}: {{noteBody}} {{authorLabel}}]',
  summary: '{{anchorText}}: {{noteTitle}}',
  epubXhtml:
    '<p><strong>{{anchorText}}</strong><sup>*</sup></p><aside class="kn-note" role="note"><h4>{{noteTitle}}</h4><p>{{noteBody}}</p>{{#if authorLabel}}<p><em>{{authorLabel}}</em></p>{{/if}}</aside>',
  royalRoadHtml:
    '<p><u>{{anchorText}}</u></p><blockquote><p><strong>{{noteTitle}}</strong></p><p>{{noteBody}}</p>{{#if authorLabel}}<p><i>{{authorLabel}}</i></p>{{/if}}</blockquote>',
};

export const SPATIAL_FIELDS: BlueprintFieldSpec[] = [
  select('layout', 'Layout', ['dual-pov', 'staggered-echo', 'split-timeline', 'falling-lines']),
  text('leftLabel', 'Left label', true),
  text('rightLabel', 'Right label', true),
  {
    key: 'entries',
    label: 'Lines',
    type: 'records',
    minItems: 1,
    maxItems: 16,
    itemLabel: 'Line',
    columns: [
      {
        key: 'col',
        label: 'Column',
        type: 'select',
        optional: true,
        options: [
          { value: 'left', label: 'Left' },
          { value: 'right', label: 'Right' },
          { value: 'center', label: 'Center' },
        ],
      },
      { key: 'text', label: 'Text', type: 'text' },
      { key: 'indent', label: 'Indent', type: 'number', optional: true },
    ],
  },
  sound,
];

const pair = (sep: string): string =>
  `{{#if leftLabel}}{{leftLabel}}{{#if rightLabel}}${sep}{{rightLabel}}{{/if}}{{else}}{{rightLabel}}{{/if}}`;
const when = (inner: string, tail = ''): string =>
  `{{#if leftLabel}}${inner}${tail}{{else}}{{#if rightLabel}}${inner}${tail}{{/if}}{{/if}}`;

export const spatialExports: BlueprintExports = {
  transcript: `${when(pair(' / '), '\n')}{{#each entries}}{{text}}\n{{/each}}`,
  summary: `${when(pair(' and '), ': ')}{{#each entries}}{{text}} {{/each}}`,
  epubXhtml: `<section class="kn-spatial">${when(`<h4>${pair(' / ')}</h4>`)}{{#each entries}}<p>{{text}}</p>{{/each}}</section>`,
  royalRoadHtml: `<div style="border-left:2px solid #888;padding-left:10px">${when(`<p><strong>${pair(' / ')}</strong></p>`)}{{#each entries}}<p>{{text}}</p>{{/each}}</div>`,
};

export const PARTICLE_FIELDS: BlueprintFieldSpec[] = [
  select('preset', 'Particles', ['blossoms', 'embers', 'snow', 'digital-rain', 'fireflies', 'ash']),
  { key: 'density', label: 'Density', type: 'number', min: 4, max: 45, step: 1 },
  { key: 'wind', label: 'Wind', type: 'number', min: -1, max: 1, step: 0.1 },
  { key: 'speed', label: 'Speed', type: 'number', min: 0.2, max: 2, step: 0.1 },
  select('colorRole', 'Colour', ['primary', 'secondary', 'warning', 'neutral']),
  text('caption', 'Caption', true),
  { key: 'fullBleed', label: 'Fill the screen behind the text', type: 'boolean', optional: true },
];

export const particleExports: BlueprintExports = {
  transcript: '[{{preset}} drift] {{caption}}',
  summary: 'Ambient {{preset}}. {{caption}}',
  epubXhtml: '<hr class="kn-particles"/><p style="text-align:center"><em>{{caption}}</em></p>',
  royalRoadHtml: '<hr><p style="text-align:center"><em>{{caption}}</em></p>',
};

export const BED_FIELDS: BlueprintFieldSpec[] = [
  select('scene', 'Ambience', [
    'rain-tin',
    'barroom-hum',
    'starship-bridge',
    'ocean-surf',
    'forest-wind',
    'vinyl-crackle',
  ]),
  text('label', 'Label'),
  { key: 'volume', label: 'Volume', type: 'number', min: 0, max: 1, step: 0.05 },
  {
    key: 'fadeMs',
    label: 'Crossfade',
    type: 'number',
    min: 500,
    max: 12000,
    step: 250,
    unit: 'ms',
  },
  { key: 'stop', label: 'Fade out the current ambience instead', type: 'boolean', optional: true },
];

export const bedExports: BlueprintExports = {
  transcript: '[Ambient sound: {{label}}]',
  summary: 'Ambient sound: {{label}}',
  epubXhtml: '<p class="kn-ambient"><em>[Ambient sound: {{label}}]</em></p>',
  royalRoadHtml: '<p><em>[Ambient sound: {{label}}]</em></p>',
};

export const STINGER_FIELDS: BlueprintFieldSpec[] = [
  select('foley', 'Sound', [
    'unsheathe',
    'thunder',
    'level-chord',
    'revolver-click',
    'typewriter-bell',
    'heartbeat',
    'radio-static',
  ]),
  text('label', 'Caption'),
  { key: 'gain', label: 'Loudness', type: 'number', min: 0, max: 1, step: 0.05 },
  {
    key: 'pitchShift',
    label: 'Pitch',
    type: 'number',
    min: -12,
    max: 12,
    step: 1,
    unit: 'st',
    optional: true,
  },
];

export const stingerExports: BlueprintExports = {
  transcript: '[Sound: {{label}}]',
  summary: 'Sound cue: {{label}}',
  epubXhtml: '<p class="kn-sound"><em>[Sound: {{label}}]</em></p>',
  royalRoadHtml: '<p><em>[Sound: {{label}}]</em></p>',
};

export const FX_FIELDS: BlueprintFieldSpec[] = [
  select('effect', 'Effect', [
    'frost-creep',
    'blood-pulse',
    'crt-scanlines',
    'spotlight',
    'sepia-flash',
    'rain-streaks',
  ]),
  { key: 'intensity', label: 'Intensity', type: 'number', min: 0.1, max: 0.85, step: 0.05 },
  {
    key: 'durationMs',
    label: 'Duration',
    type: 'number',
    min: 1500,
    max: 9000,
    step: 100,
    unit: 'ms',
  },
  text('caption', 'Caption', true),
  sound,
];

export const fxExports: BlueprintExports = {
  transcript: '[Visual effect: {{effect}}] {{caption}}',
  summary: 'Screen effect: {{effect}}. {{caption}}',
  epubXhtml:
    '<aside class="kn-fx" role="note"><p><em>Visual effect: {{effect}}</em></p><p>{{caption}}</p></aside>',
  royalRoadHtml: '<p><em>[Visual effect: {{effect}}]</em></p><p>{{caption}}</p>',
};
