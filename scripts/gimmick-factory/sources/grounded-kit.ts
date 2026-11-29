// Field specs and export templates per engine for this pack (pure data, mirrors the props each
// engine reads). Shared by the 4 grounded packs.
import { SEAL_FIELD, list, multi, opts, select, sound, text } from './kit.ts';
import type { BlueprintExports, BlueprintFieldSpec } from './kit.ts';
import type { BlueprintRecord } from '../../../packages/core/src/gimmicks/types.ts';

export const v = (...values: string[]): string[] => values;
export const num = (
  key: string,
  label: string,
  min: number,
  max: number,
  step: number,
  unit?: string,
) => ({ key, label, type: 'number', min, max, step, ...(unit ? { unit } : {}) }) as const;
const detail = list('meta', 'Details', 'Detail', 6);

export const docFields: BlueprintFieldSpec[] = [
  select(
    'docType',
    'Document',
    v('dossier', 'diary', 'newsprint', 'ticket', 'contract', 'manifest-ledger', 'program-folio'),
  ),
  text('referenceNo', 'Reference number'),
  text('stamp', 'Stamp', true),
  text('heading', 'Heading'),
  detail,
  list('body', 'Paragraphs', 'Paragraph', 8),
  text('signature', 'Signature', true),
];

/** Optional multi-page case file: each page is a heading plus body text. */
export const docFieldsPaged: BlueprintFieldSpec[] = [
  ...docFields,
  {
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
  },
];

const DOC_BODY =
  '{{#each meta}}<p><small>{{.}}</small></p>{{/each}}{{#each body}}<p>{{.}}</p>{{/each}}' +
  '{{#if signature}}<p><em>{{signature}}</em></p>{{/if}}{{#if stamp}}<p><strong>{{stamp}}</strong></p>{{/if}}';
export const docExports = (paper = 'f4efe4', ink = '2a2620'): BlueprintExports => ({
  transcript:
    '{{heading}} ({{referenceNo}})\n{{#each meta}}{{.}}\n{{/each}}{{#each body}}{{.}}\n{{/each}}{{signature}} {{stamp}}',
  summary: '{{heading}}, {{referenceNo}}',
  epubXhtml: `<section class="kn-doc"><header><small>{{referenceNo}}</small><h3>{{heading}}</h3></header>${DOC_BODY}</section>`,
  royalRoadHtml: `<div style="background-color:#${paper};color:#${ink};border:1px solid #${ink};padding:10px"><p><small>{{referenceNo}}</small></p><p><b>{{heading}}</b></p>${DOC_BODY}</div>`,
});

/** Adds the optional `pages` loop to a document's four export templates. */
export const withPages = (e: BlueprintExports): BlueprintExports => ({
  transcript: `${e.transcript}
{{#each pages}}{{heading}} {{body}}
{{/each}}`,
  summary: e.summary,
  epubXhtml: e.epubXhtml.replace(
    /<\/section>$/,
    '{{#each pages}}<p><strong>{{heading}}</strong> {{body}}</p>{{/each}}</section>',
  ),
  royalRoadHtml: e.royalRoadHtml.replace(
    /<\/div>$/,
    '{{#each pages}}<p><b>{{heading}}</b> {{body}}</p>{{/each}}</div>',
  ),
});

const MESSAGE_COLUMNS = [
  { key: 'sender', label: 'Sender', type: 'text' as const },
  { key: 'text', label: 'Message', type: 'text' as const },
  {
    key: 'side',
    label: 'Side',
    type: 'select' as const,
    options: opts('left', 'right', 'system'),
    optional: true,
  },
  { key: 'time', label: 'Time', type: 'text' as const, optional: true },
];
export const chatFields: BlueprintFieldSpec[] = [
  text('channel', 'Channel'),
  select('encryption', 'Line type', v('open', 'aes-q', 'spoofed'), true),
  {
    key: 'messages',
    label: 'Messages',
    type: 'records',
    columns: MESSAGE_COLUMNS,
    itemLabel: 'Message',
    minItems: 1,
    maxItems: 8,
  },
  num('lineDelay', 'Seconds between lines', 0.4, 4, 0.1, 's'),
  sound,
];
export const chatExports: BlueprintExports = {
  transcript: '[{{channel}}]\n{{#each messages}}{{sender}}: {{text}}\n{{/each}}',
  summary: 'Thread with {{channel}}',
  epubXhtml:
    '<section class="kn-chat" role="log"><p><strong>{{channel}}</strong></p><ul>{{#each messages}}<li><strong>{{sender}}</strong> {{text}}{{#if time}} <small>{{time}}</small>{{/if}}</li>{{/each}}</ul></section>',
  royalRoadHtml:
    '<blockquote><p><b>{{channel}}</b></p>{{#each messages}}<p><b>{{sender}}:</b> {{text}}{{#if time}} <small>{{time}}</small>{{/if}}</p>{{/each}}</blockquote>',
};
export const msgs = (...rows: [string, string, string?, string?][]): BlueprintRecord[] =>
  rows.map(([sender, body, side, time]) => ({
    sender,
    text: body,
    ...(side ? { side } : {}),
    ...(time ? { time } : {}),
  }));

export const alchemyFields: BlueprintFieldSpec[] = [
  select('mode', 'Effect', v('gaslight', 'whisper', 'redact', 'cipher')),
  multi('initialText', 'What the reader sees first'),
  multi('alteredText', 'What it becomes'),
  text('hint', 'Hint', true),
];
export const alchemyExports: BlueprintExports = {
  transcript: '{{initialText}}\n(becomes) {{alteredText}}',
  summary: 'Text that changes: {{initialText}}',
  epubXhtml:
    '<div class="kn-alchemy"><p>{{initialText}}</p><p><em>{{alteredText}}</em></p>{{#if hint}}<p><small>{{hint}}</small></p>{{/if}}</div>',
  royalRoadHtml: '<p>{{initialText}}</p><p><i>{{alteredText}}</i></p>',
};

export const revealFields: BlueprintFieldSpec[] = [
  { key: 'prompt', label: 'Prompt', type: 'text', maxLength: 120 },
  { key: 'label', label: 'Action label', type: 'text', maxLength: 40 },
  { key: 'revealedTitle', label: 'Revealed title', type: 'text', maxLength: 60 },
  { key: 'revealedBody', label: 'Revealed text', type: 'list', minItems: 1, maxItems: 6 },
  select('mechanism', 'Mechanism', v('wax-seal', 'scratch-off', 'biometric-hold', 'fog-wipe')),
  SEAL_FIELD,
  sound,
];
export const revealExports: BlueprintExports = {
  transcript: '{{prompt}} [{{revealedTitle}}] {{#each revealedBody}}{{.}} {{/each}}',
  summary: '{{revealedTitle}}: {{prompt}}',
  epubXhtml:
    '<section class="kn-reveal"><p><em>{{prompt}}</em></p><h3>{{revealedTitle}}</h3>{{#each revealedBody}}<p>{{.}}</p>{{/each}}</section>',
  royalRoadHtml:
    '<div style="border:1px solid #8a7a5a;padding:10px"><p><em>{{prompt}}</em></p><p><b>{{revealedTitle}}</b></p>{{#each revealedBody}}<p>{{.}}</p>{{/each}}</div>',
};

export const meterFields: BlueprintFieldSpec[] = [
  { key: 'label', label: 'Label', type: 'text', maxLength: 40 },
  { key: 'unit', label: 'Unit', type: 'text', maxLength: 8, optional: true },
  num('value', 'Value', 0, 100000, 1),
  num('max', 'Maximum', 1, 100000, 1),
  { ...num('threshold', 'Warning threshold', 0, 100000, 1), optional: true },
  {
    key: 'items',
    label: 'Extra readings',
    type: 'records',
    optional: true,
    maxItems: 5,
    itemLabel: 'Reading',
    columns: [
      { key: 'name', label: 'Name', type: 'text' },
      { key: 'value', label: 'Value', type: 'number' },
      { key: 'max', label: 'Maximum', type: 'number' },
    ],
  },
  select('style', 'Style', v('bars', 'countdown', 'ekg', 'radar', 'compass', 'dial')),
  text('statusLabel', 'Badge when past threshold', true),
  text('steadyLabel', 'Badge otherwise', true),
  sound,
];
export const meterExports: BlueprintExports = {
  transcript:
    '{{label}}: {{value}} {{unit}} (of {{max}})\n{{#each items}}{{name}}: {{value}} / {{max}}\n{{/each}}',
  summary: '{{label}} {{value}} of {{max}}',
  epubXhtml:
    '<aside class="kn-meter" role="group" aria-label="{{label}}"><p><strong>{{label}}</strong>: {{value}} {{unit}} <small>of {{max}}</small></p><ul>{{#each items}}<li>{{name}}: {{value}} / {{max}}</li>{{/each}}</ul></aside>',
  royalRoadHtml:
    '<div style="border:1px solid #888;padding:8px"><p><b>{{label}}</b>: {{value}} {{unit}} <small>of {{max}}</small></p><ul>{{#each items}}<li>{{name}}: {{value}} / {{max}}</li>{{/each}}</ul></div>',
};
