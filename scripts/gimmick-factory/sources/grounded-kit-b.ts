// Field specs and export templates, part B (prose, notes, spatial, fx, particles, audio, hud).
import { list, opts, select, sound, text } from './kit.ts';
import type { BlueprintExports, BlueprintFieldSpec } from './kit.ts';
import { num, v } from './grounded-kit.ts';

export const proseFields: BlueprintFieldSpec[] = [
  { key: 'text', label: 'Text', type: 'multiline', maxLength: 600 },
  select('effect', 'Effect', v('shiver', 'drop-cap', 'typewriter', 'echo', 'sink', 'pulse')),
  { key: 'emphasisWord', label: 'Emphasised word', type: 'text', maxLength: 30, optional: true },
  sound,
];
export const proseExports: BlueprintExports = {
  transcript: '{{text}}',
  summary: '{{text}}',
  epubXhtml: '<p class="kn-prose">{{text}}</p>',
  royalRoadHtml: '<p>{{text}}</p>',
};

export const noteFields: BlueprintFieldSpec[] = [
  { key: 'anchorText', label: 'Anchor words', type: 'text', maxLength: 60 },
  { key: 'noteTitle', label: 'Note title', type: 'text', maxLength: 60 },
  { key: 'noteBody', label: 'Note text', type: 'multiline', maxLength: 500 },
  { key: 'authorLabel', label: 'Signed by', type: 'text', maxLength: 40, optional: true },
  select('style', 'Style', v('footnote', 'lore-card', 'scratch-out', 'pov-whisper')),
  sound,
];
export const noteExports: BlueprintExports = {
  transcript: '{{anchorText}} [{{noteTitle}}: {{noteBody}} {{authorLabel}}]',
  summary: '{{anchorText}}: {{noteTitle}}',
  epubXhtml:
    '<p><strong>{{anchorText}}</strong><sup>*</sup></p><aside class="kn-note" role="note"><h4>{{noteTitle}}</h4><p>{{noteBody}}</p>{{#if authorLabel}}<p><em>{{authorLabel}}</em></p>{{/if}}</aside>',
  royalRoadHtml:
    '<p><u>{{anchorText}}</u></p><blockquote><p><b>{{noteTitle}}</b></p><p>{{noteBody}}</p>{{#if authorLabel}}<p><i>{{authorLabel}}</i></p>{{/if}}</blockquote>',
};

export const spatialFields: BlueprintFieldSpec[] = [
  select('layout', 'Layout', v('dual-pov', 'staggered-echo', 'split-timeline', 'falling-lines')),
  text('leftLabel', 'Left label', true),
  text('rightLabel', 'Right label', true),
  {
    key: 'entries',
    label: 'Lines',
    type: 'records',
    minItems: 1,
    maxItems: 10,
    itemLabel: 'Line',
    columns: [
      {
        key: 'col',
        label: 'Column',
        type: 'select',
        options: opts('left', 'right', 'center'),
        optional: true,
      },
      { key: 'text', label: 'Text', type: 'text' },
      { key: 'indent', label: 'Indent', type: 'number', optional: true },
    ],
  },
  sound,
];
export const spatialExports: BlueprintExports = {
  transcript:
    '{{#if leftLabel}}{{leftLabel}} / {{rightLabel}}\n{{/if}}{{#each entries}}{{text}}\n{{/each}}',
  summary: '{{#each entries}}{{text}} {{/each}}',
  epubXhtml:
    '<section class="kn-spatial">{{#if leftLabel}}<h4>{{leftLabel}} / {{rightLabel}}</h4>{{/if}}{{#each entries}}<p>{{text}}</p>{{/each}}</section>',
  royalRoadHtml:
    '<div style="border-left:2px solid #888;padding-left:10px">{{#if leftLabel}}<p><b>{{leftLabel}} / {{rightLabel}}</b></p>{{/if}}{{#each entries}}<p>{{text}}</p>{{/each}}</div>',
};

export const fxFields: BlueprintFieldSpec[] = [
  select(
    'effect',
    'Effect',
    v('frost-creep', 'blood-pulse', 'crt-scanlines', 'spotlight', 'sepia-flash', 'rain-streaks'),
  ),
  num('intensity', 'Intensity', 0.1, 0.85, 0.05),
  num('durationMs', 'Duration', 1500, 9000, 100, 'ms'),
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

export const particleFields: BlueprintFieldSpec[] = [
  select(
    'preset',
    'Particles',
    v('blossoms', 'embers', 'snow', 'digital-rain', 'fireflies', 'ash'),
  ),
  num('density', 'Density', 4, 45, 1),
  num('wind', 'Wind', -1, 1, 0.1),
  num('speed', 'Speed', 0.2, 2, 0.1),
  select('colorRole', 'Colour', v('primary', 'secondary', 'warning', 'neutral')),
  text('caption', 'Caption', true),
  { key: 'fullBleed', label: 'Fill the screen behind the text', type: 'boolean', optional: true },
];
export const particleExports: BlueprintExports = {
  transcript: '[{{preset}} drift] {{caption}}',
  summary: 'Ambient {{preset}}. {{caption}}',
  epubXhtml: '<hr class="kn-particles"/><p style="text-align:center"><em>{{caption}}</em></p>',
  royalRoadHtml: '<hr><p style="text-align:center"><em>{{caption}}</em></p>',
};

export const bedFields: BlueprintFieldSpec[] = [
  select(
    'scene',
    'Ambience',
    v('rain-tin', 'barroom-hum', 'starship-bridge', 'ocean-surf', 'forest-wind', 'vinyl-crackle'),
  ),
  text('label', 'Label'),
  num('volume', 'Volume', 0, 1, 0.05),
  num('fadeMs', 'Crossfade', 500, 12000, 250, 'ms'),
  { key: 'stop', label: 'Fade out the current ambience instead', type: 'boolean', optional: true },
];
export const bedExports: BlueprintExports = {
  transcript: '[Ambient sound: {{label}}]',
  summary: 'Ambient sound: {{label}}',
  epubXhtml: '<p class="kn-ambient"><em>[Ambient sound: {{label}}]</em></p>',
  royalRoadHtml: '<p><em>[Ambient sound: {{label}}]</em></p>',
};

export const stingerFields: BlueprintFieldSpec[] = [
  select(
    'foley',
    'Sound',
    v(
      'unsheathe',
      'thunder',
      'level-chord',
      'revolver-click',
      'typewriter-bell',
      'heartbeat',
      'radio-static',
    ),
  ),
  text('label', 'Caption'),
  num('gain', 'Loudness', 0, 1, 0.05),
  { ...num('pitchShift', 'Pitch', -12, 12, 1, 'st'), optional: true },
];
export const stingerExports: BlueprintExports = {
  transcript: '[Sound: {{label}}]',
  summary: 'Sound cue: {{label}}',
  epubXhtml: '<p class="kn-sound"><em>[Sound: {{label}}]</em></p>',
  royalRoadHtml: '<p><em>[Sound: {{label}}]</em></p>',
};

export const hudFields: BlueprintFieldSpec[] = [
  text('header', 'Header'),
  text('title', 'Title'),
  text('badge', 'Badge', true),
  list('lines', 'Lines', 'Line', 6),
  text('footer', 'Footer', true),
  sound,
];
export const hudExports: BlueprintExports = {
  transcript:
    '{{header}}\n{{title}}{{#if badge}} {{badge}}{{/if}}\n{{#each lines}}> {{.}}\n{{/each}}{{footer}}',
  summary: '{{header}}: {{title}}',
  epubXhtml:
    '<aside class="kn-hud" role="note"><p><strong>{{header}}</strong></p><h4>{{title}}</h4><ul>{{#each lines}}<li>{{.}}</li>{{/each}}</ul>{{#if footer}}<p><em>{{footer}}</em></p>{{/if}}</aside>',
  royalRoadHtml:
    '<blockquote><p><b>{{header}}</b>{{#if badge}} {{badge}}{{/if}}</p><p><b>{{title}}</b></p>{{#each lines}}<p>{{.}}</p>{{/each}}{{#if footer}}<p><i>{{footer}}</i></p>{{/if}}</blockquote>',
};
