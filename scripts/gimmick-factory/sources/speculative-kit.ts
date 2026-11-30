// Shared field specs + export templates for the speculative packs (frame-hud, chat-thread,
// text-alchemy, artifact-doc, tactile-reveal, telemetry-meter). Pure data, no behaviour.
import { SEAL_FIELD, list, multi, opts, select, sound, text } from './kit.ts';
import type { BlueprintExports, BlueprintFieldSpec } from './kit.ts';
import type { BlueprintRecord } from '../../../packages/core/src/gimmicks/types.ts';

export const HUD_FIELDS: BlueprintFieldSpec[] = [
  text('header', 'Header'),
  text('title', 'Title'),
  text('badge', 'Badge', true),
  list('lines', 'Lines', 'Line'),
  text('footer', 'Footer', true),
  select('accentRole', 'Accent', ['primary', 'secondary', 'warning', 'success', 'neutral'], true),
  sound,
];

export const hudExports = (lead = ''): BlueprintExports => ({
  transcript: `${lead}{{header}}
{{title}}{{#if badge}} {{badge}}{{/if}}
{{#each lines}}> {{.}}
{{/each}}{{footer}}`,
  summary: '{{header}}: {{title}}',
  epubXhtml:
    '<aside class="kn-hud" role="note"><p><strong>{{header}}</strong></p><h4>{{title}}</h4>{{#if lines}}<ul>{{#each lines}}<li>{{.}}</li>{{/each}}</ul>{{/if}}{{#if footer}}<p><em>{{footer}}</em></p>{{/if}}</aside>',
  royalRoadHtml:
    '<blockquote><p><strong>{{header}}</strong>{{#if badge}} {{badge}}{{/if}}</p><p><strong>{{title}}</strong></p>{{#each lines}}<p>{{.}}</p>{{/each}}{{#if footer}}<p><em>{{footer}}</em></p>{{/if}}</blockquote>',
});

/** Optional multi-view window: tabs of newline-separated lines (e.g. Stats | Skills | Titles). */
export const VIEWS_FIELD: BlueprintFieldSpec = {
  key: 'views',
  label: 'Window views',
  type: 'records',
  optional: true,
  minItems: 0,
  maxItems: 5,
  itemLabel: 'View',
  columns: [
    { key: 'label', label: 'Tab label', type: 'text' },
    { key: 'lines', label: 'Lines (one per line)', type: 'text' },
    { key: 'badge', label: 'Badge', type: 'text', optional: true },
  ],
};

/** Optional tap-to-inspect rows: a label the reader taps and the text it reveals. */
export const ACTIONS_FIELD: BlueprintFieldSpec = {
  key: 'actions',
  label: 'Tap to inspect',
  type: 'records',
  optional: true,
  minItems: 0,
  maxItems: 4,
  itemLabel: 'Row',
  columns: [
    { key: 'label', label: 'Row label', type: 'text' },
    { key: 'reveal', label: 'Revealed text', type: 'text' },
  ],
};

/** Appends the optional `views` and `actions` loops to a HUD's four export templates. */
export const withHudExtras = (e: BlueprintExports): BlueprintExports => ({
  transcript: `${e.transcript}
{{#each views}}
[{{label}}]
{{lines}}
{{/each}}{{#each actions}}
> {{label}}: {{reveal}}{{/each}}`,
  summary: e.summary,
  epubXhtml: e.epubXhtml.replace(
    /<\/aside>$/,
    '{{#each views}}<p><strong>{{label}}</strong></p><p>{{lines}}</p>{{/each}}{{#each actions}}<p>{{label}}: {{reveal}}</p>{{/each}}</aside>',
  ),
  royalRoadHtml: e.royalRoadHtml.replace(
    /<\/tbody><\/table>$/,
    `{{#each views}}<tr><td style="${RR_CELL}"><b>{{label}}</b> {{lines}}</td></tr>{{/each}}{{#each actions}}<tr><td style="${RR_CELL}">{{label}}: {{reveal}}</td></tr>{{/each}}</tbody></table>`,
  ),
});

const RR_TABLE =
  'border-collapse:collapse;width:100%;background:#0c2340;color:#eef6ff;border:2px solid #3b82f6;margin:1em 0;';
const RR_CELL = 'padding:6px 12px;border:1px solid #3b82f6;';

/** Cobalt Royal Road "blue box": inline-styled table that survives the site editor. */
export const blueBoxExports = (lead = '[SYSTEM] '): BlueprintExports => ({
  ...hudExports(lead),
  royalRoadHtml:
    `<table style="${RR_TABLE}"><tbody>` +
    `<tr><td style="${RR_CELL}text-align:center;font-weight:700;letter-spacing:0.06em;">{{header}}{{#if badge}} - {{badge}}{{/if}}</td></tr>` +
    `<tr><td style="${RR_CELL}text-align:center;font-weight:700;">{{title}}</td></tr>` +
    `{{#each lines}}<tr><td style="${RR_CELL}">{{.}}</td></tr>{{/each}}` +
    `{{#if footer}}<tr><td style="${RR_CELL}font-style:italic;">{{footer}}</td></tr>{{/if}}` +
    '</tbody></table>',
});

export const CHAT_FIELDS: BlueprintFieldSpec[] = [
  text('channel', 'Channel'),
  select('encryption', 'Encryption', ['aes-q', 'open', 'spoofed']),
  {
    key: 'messages',
    label: 'Messages',
    type: 'records',
    itemLabel: 'Message',
    minItems: 1,
    maxItems: 12,
    columns: [
      { key: 'sender', label: 'Sender', type: 'text' },
      { key: 'text', label: 'Message', type: 'text' },
      {
        key: 'side',
        label: 'Side',
        type: 'select',
        options: opts('left', 'right', 'system'),
        optional: true,
      },
      { key: 'time', label: 'Time', type: 'text', optional: true },
    ],
  },
  {
    key: 'lineDelay',
    label: 'Seconds between lines',
    type: 'number',
    min: 0.4,
    max: 4,
    step: 0.1,
    unit: 's',
  },
  sound,
];

/** Xianxia telepathy: a diegetic channel seal instead of sci-fi encryption labels (05A). */
export const TELEPATHY_FIELDS: BlueprintFieldSpec[] = CHAT_FIELDS.map((f) =>
  f.key === 'encryption' ? select('encryption', 'Channel seal', ['jade', 'none']) : f,
);

export const chatExports = (lead = ''): BlueprintExports => ({
  transcript: `${lead}[{{channel}}]\n{{#each messages}}{{sender}}: {{text}}\n{{/each}}`,
  summary: 'Thread on {{channel}}',
  epubXhtml:
    '<section class="kn-chat" role="log"><p><strong>{{channel}}</strong></p><ul>{{#each messages}}<li><strong>{{sender}}</strong> {{text}}</li>{{/each}}</ul></section>',
  royalRoadHtml:
    '<blockquote><p><b>{{channel}}</b></p>{{#each messages}}<p><b>{{sender}}:</b> {{text}}</p>{{/each}}</blockquote>',
});

export const msgs = (...rows: [string, string, string?, string?][]): BlueprintRecord[] =>
  rows.map(([sender, body, side, time]) => ({
    sender,
    text: body,
    ...(side ? { side } : {}),
    ...(time ? { time } : {}),
  }));

export const ALCHEMY_FIELDS: BlueprintFieldSpec[] = [
  select('mode', 'Effect', ['gaslight', 'whisper', 'redact', 'cipher']),
  multi('initialText', 'What the reader sees first'),
  multi('alteredText', 'What it becomes'),
  text('hint', 'Hint', true),
];

export const alchemyExports: BlueprintExports = {
  transcript: '{{initialText}}\n(becomes) {{alteredText}}',
  summary: 'Text that changes: {{initialText}}',
  epubXhtml: '<div class="kn-alchemy"><p>{{initialText}}</p><p><em>{{alteredText}}</em></p></div>',
  royalRoadHtml: '<p>{{initialText}}</p><p><i>{{alteredText}}</i></p>',
};

export const DOC_FIELDS: BlueprintFieldSpec[] = [
  select('docType', 'Document', [
    'dossier',
    'diary',
    'newsprint',
    'ticket',
    'contract',
    'manifest-ledger',
    'program-folio',
  ]),
  text('referenceNo', 'Reference number'),
  text('stamp', 'Stamp', true),
  text('heading', 'Heading'),
  { key: 'meta', label: 'Details', type: 'list', itemLabel: 'Detail', maxItems: 8 },
  list('body', 'Paragraphs', 'Paragraph'),
  text('signature', 'Signature'),
];

export const docExports: BlueprintExports = {
  transcript:
    '{{heading}} ({{referenceNo}})\n{{#each meta}}{{.}}\n{{/each}}{{#each body}}{{.}}\n{{/each}}{{signature}}',
  summary: '{{heading}} {{referenceNo}}',
  epubXhtml:
    '<section class="kn-doc"><header><small>{{referenceNo}}</small><h3>{{heading}}</h3></header>{{#each meta}}<p><small>{{.}}</small></p>{{/each}}{{#each body}}<p>{{.}}</p>{{/each}}<footer><em>{{signature}}</em>{{#if stamp}} <strong>{{stamp}}</strong>{{/if}}</footer></section>',
  royalRoadHtml:
    '<blockquote><p><small>{{referenceNo}}</small></p><p><b>{{heading}}</b></p>{{#each body}}<p>{{.}}</p>{{/each}}<p><i>{{signature}}</i>{{#if stamp}} <b>{{stamp}}</b>{{/if}}</p></blockquote>',
};

export const REVEAL_FIELDS: BlueprintFieldSpec[] = [
  text('prompt', 'Prompt'),
  text('label', 'Action label'),
  text('revealedTitle', 'Revealed title'),
  list('revealedBody', 'Revealed text', 'Line', 8),
  select('mechanism', 'Mechanism', ['wax-seal', 'scratch-off', 'biometric-hold', 'fog-wipe']),
  SEAL_FIELD,
  sound,
];

export const revealExports: BlueprintExports = {
  transcript: '{{prompt}} [{{revealedTitle}}] {{#each revealedBody}}{{.}} {{/each}}',
  summary: '{{revealedTitle}}: {{prompt}}',
  epubXhtml:
    '<section class="reveal"><p><em>{{prompt}}</em></p><h3>{{revealedTitle}}</h3>{{#each revealedBody}}<p>{{.}}</p>{{/each}}</section>',
  royalRoadHtml:
    '<div style="border:1px solid #888;padding:10px"><p><em>{{prompt}}</em></p><p><strong>{{revealedTitle}}</strong></p>{{#each revealedBody}}<p>{{.}}</p>{{/each}}</div>',
};

export const METER_FIELDS: BlueprintFieldSpec[] = [
  text('label', 'Label'),
  text('unit', 'Unit', true),
  { key: 'value', label: 'Value', type: 'number', min: 0, max: 100000, step: 1 },
  { key: 'max', label: 'Maximum', type: 'number', min: 1, max: 100000, step: 1 },
  {
    key: 'threshold',
    label: 'Warning threshold',
    type: 'number',
    min: 0,
    max: 100000,
    step: 1,
    optional: true,
  },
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
  select('style', 'Style', ['bars', 'countdown', 'ekg', 'radar', 'compass', 'dial']),
  text('statusLabel', 'Badge when past threshold', true),
  text('steadyLabel', 'Badge otherwise', true),
  sound,
];

export const meterExports: BlueprintExports = {
  transcript: '{{label}}: {{value}} {{unit}} (max {{max}})',
  summary: '{{label}} {{value}}/{{max}}',
  epubXhtml:
    '<aside class="meter" role="group" aria-label="{{label}}"><p><strong>{{label}}</strong>: {{value}} {{unit}} <small>of {{max}}</small></p><ul>{{#each items}}<li>{{name}}: {{value}} / {{max}}</li>{{/each}}</ul></aside>',
  royalRoadHtml:
    '<div style="border:1px solid #888;padding:8px"><p><strong>{{label}}</strong>: {{value}} {{unit}} <small>of {{max}}</small></p><ul>{{#each items}}<li>{{name}}: {{value}} / {{max}}</li>{{/each}}</ul></div>',
};
