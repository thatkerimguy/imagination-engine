// Gimmick Factory batch scaffold for packs #101-#1000+: asks Claude to DRAFT new blueprints for
// one pack + engine quota, then runs Gates 1-4 on the draft. Drafts land in
// scripts/gimmick-factory/drafts/<packId>-<stamp>.json for HUMAN review; nothing here ever signs,
// installs or edits sources. A reviewer ports accepted drafts into sources/<packId>/ by hand.
//   node scripts/gimmick-factory/generate-pack.mjs --pack pack-romance-cozy --engine chat-thread --count 3
//   --dry-run   print the prompt only (default when no credentials are configured)
// Needs the official SDK (`pnpm add -Dw @anthropic-ai/sdk`, not installed by default) and an
// Anthropic credential (ANTHROPIC_API_KEY or an `ant auth login` profile).
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { runStaticGates } from './critic-gates.mjs';
import { FACTORY_DIR, loadPackDrafts, taxonomy } from './load-sources.mjs';

const MODEL = 'claude-opus-5-5';
const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};

const packId = opt('pack');
const engine = opt('engine');
const count = Number(opt('count', '3'));
const tax = taxonomy();
const spec = tax.packs.find((p) => p.packId === packId);
if (!spec || !tax.variants[engine] || !(count >= 1 && count <= 10)) {
  console.error('Usage: --pack <packId> --engine <engineId> [--count 1..10] [--dry-run]');
  process.exit(2);
}

const [draft] = await loadPackDrafts({ only: [packId] });
const examples = draft.payload.blueprints.filter((b) => b.engine === engine).slice(0, 2);
const peers = draft.payload.blueprints.map((b) => `${b.id} (${b.engine}): ${b.name}`);
const variant = tax.variants[engine];

const prompt = [
  `You are drafting ${count} new Gimmick v2 blueprints for the "${spec.title}" genre pack`,
  `(genre slug "${spec.genre}", ${spec.category}, book DNA "${spec.dna}") on engine "${engine}".`,
  '',
  'A blueprint is declarative JSON (never code) that configures one runtime engine for a',
  'linear novel reader. Mirror the field keys and prop shapes of these existing examples exactly:',
  JSON.stringify(examples, null, 1),
  '',
  `Legal ${engine} variants (visual.layout and the "${variant.key}" prop): ${variant.values.join(', ')}.`,
  'Rules:',
  `- genre must be "${spec.genre}"; ids unique lowercase-kebab, not any of: ${peers.join('; ')}`,
  '- concrete, specific, voicey sample text with names, numbers and sensory detail; no cliches',
  '  ("tapestry of", "delve into", "a testament to", "palpable", "symphony of"), no emoji',
  '- no hex/rgb colours in props or visual; no URLs, <script>, event handlers, <img>, <svg>, <style>',
  '- all four exports (transcript, summary, epubXhtml, royalRoadHtml) render with defaultProps',
  '  AND sampleProps; epubXhtml is well-formed XHTML with self-closed <br/> and <hr/>',
  '- no unbroken token over 22 characters; at most 6 list items; fits a 336 px phone card',
  '- each draft must differ clearly from the examples and from each other',
  '',
  'Reply with ONLY a JSON object: {"blueprints": [ ...GimmickBlueprint objects... ]}.',
].join('\n');

if (args.includes('--dry-run')) {
  console.log(prompt);
  process.exit(0);
}

let Anthropic;
try {
  ({ default: Anthropic } = await import('@anthropic-ai/sdk'));
} catch {
  console.error('Install the SDK first: pnpm add -Dw @anthropic-ai/sdk (or pass --dry-run)');
  process.exit(2);
}

const client = new Anthropic();
let message;
try {
  message = await client.beta.messages
    .stream({
      model: MODEL,
      max_tokens: 64000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'high' },
      messages: [{ role: 'user', content: prompt }],
    })
    .finalMessage();
} catch (err) {
  if (err instanceof Anthropic.RateLimitError) console.error('Rate limited: retry later.');
  else if (err instanceof Anthropic.APIError)
    console.error(`API error ${err.status}: ${err.message}`);
  else console.error(String(err));
  process.exit(1);
}

if (message.stop_reason === 'refusal') {
  console.error(`Declined (${message.stop_details?.category ?? 'unknown'}). Nothing written.`);
  process.exit(1);
}
const text = message.content
  .filter((b) => b.type === 'text')
  .map((b) => b.text)
  .join('');
let blueprints;
try {
  blueprints = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)).blueprints;
  if (!Array.isArray(blueprints)) throw new Error('no blueprints array');
} catch (err) {
  console.error(`Reply was not the expected JSON (${err.message}). Nothing written.`);
  process.exit(1);
}

// Critic Gates 1-4 against the whole pack, so Jaccard compares drafts with their real peers.
const trial = [{ ...draft, authoredIds: [...draft.authoredIds, ...blueprints.map((b) => b.id)] }];
trial[0].payload = { ...draft.payload, blueprints: [...draft.payload.blueprints, ...blueprints] };
const failures = runStaticGates(trial, tax).filter((f) => blueprints.some((b) => b.id === f.id));

const dir = join(FACTORY_DIR, 'drafts');
mkdirSync(dir, { recursive: true });
const out = join(dir, `${packId}-${Date.now()}.json`);
writeFileSync(
  out,
  `${JSON.stringify({ packId, engine, model: message.model, failures, blueprints }, null, 2)}\n`,
);
console.log(`${blueprints.length} draft(s) → ${out}`);
for (const f of failures) console.error(`❌ ${f.id}: ${f.errs.join(' | ')}`);
console.log(
  failures.length ? 'Fix or drop failing drafts before porting.' : '✅ Drafts pass Gates 1-4',
);
