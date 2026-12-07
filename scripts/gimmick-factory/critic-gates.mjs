// The Gimmick Factory Quality Critic, static Gates 1-4 (pure, no browser):
//   G1 schema + security: full Zod validation, XSS / URL / style allowlist, unique ids, no emoji
//   G2 law: 4-Archetype ornament law, engine variant validity, pack genre, DNA colour neutrality
//   G3 anti-slop: banned AI cliches + Jaccard token similarity < 0.55 against same-engine peers
//   G4 exports: 4 formats render non-empty, no {{...}} left, allowlisted HTML, closed XHTML voids
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './load-sources.mjs';

const imp = (rel) => import(pathToFileURL(join(ROOT, rel)).href);
const { validateBlueprint } = await imp('packages/core/src/gimmicks/validate.ts');
const { renderBlueprintExport } = await imp('packages/core/src/gimmicks/templates.ts');
const { styleIssues, templateTagIssues } = await imp('packages/core/src/gimmicks/security.ts');

export const JACCARD_MAX = 0.55;

export const BANNED_SLOP = [
  /\bneon[- ]drenched\b/i,
  /\btapestry of\b/i,
  /\bdelve[sd]? into\b/i,
  /\bancient prophecy of doom\b/i,
  /\bwhispered secrets of the void\b/i,
  /\ba testament to\b/i,
  /\bsymphony of\b/i,
  /\bkaleidoscope of\b/i,
  /\bin a world where\b/i,
  /\bembark(s|ed)? on a journey\b/i,
  /\bshivers? down (your|her|his|their) spine\b/i,
  /\bpalpable\b/i,
  /\blorem ipsum\b/i,
  /\btodo\b/i,
  /\bplaceholder\b/i,
  /\bfoo\b|\bbar baz\b/i,
];

/** Never on paper (mirrors @kn/engines shared INSTRUMENT_GRAMMARS). */
export const INSTRUMENT_ORNAMENTS = new Set([
  'cyber-brackets',
  'chamfer-tech',
  'orbital-crosshair',
  'rivet-stencil',
  'clinical-ruler',
  'rune-notch',
]);
const FRAMELESS = new Set(['kinetic-prose', 'margin-note', 'spatial-layout', 'particle-field']);
const STAGE = new Set(['audio-bed', 'audio-stinger', 'bespoke-3d']);
const EMOJI_RE = /\p{Extended_Pictographic}/u;
const COLOR_RE = /#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(|\boklch\(/i;
const VOID_OPEN = /<(br|hr)(\s[^>]*)?(?<!\/)>/i;

function tokenize(bp) {
  const raw = [bp.name, bp.tagline, bp.visual?.layout ?? '', JSON.stringify(bp.sampleProps ?? {})]
    .join(' ')
    .toLowerCase();
  return new Set(
    raw
      .replace(/[^a-z0-9]+/g, ' ')
      .split(' ')
      .filter((w) => w.length >= 3),
  );
}

export function jaccard(a, b) {
  let inter = 0;
  for (const w of a) if (b.has(w)) inter++;
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

/** Unbalanced or misnested elements in an XHTML fragment (void tags must self-close). */
export function xhtmlIssues(html) {
  const stack = [];
  for (const m of html.matchAll(/<(\/?)([a-zA-Z][a-zA-Z0-9:-]*)([^>]*?)(\/?)>/g)) {
    const [, close, tag, , self] = m;
    if (self) continue;
    if (!close) stack.push(tag.toLowerCase());
    else if (stack.pop() !== tag.toLowerCase()) return [`misnested </${tag}>`];
  }
  return stack.length ? [`unclosed <${stack.join('>, <')}>`] : [];
}

function colorProps(bp) {
  const colorKeys = new Set(bp.fields.filter((f) => f.type === 'color').map((f) => f.key));
  const bad = [];
  for (const [which, props] of [
    ['defaultProps', bp.defaultProps],
    ['sampleProps', bp.sampleProps],
  ]) {
    for (const [k, v] of Object.entries(props ?? {})) {
      if (!colorKeys.has(k) && COLOR_RE.test(JSON.stringify(v))) bad.push(`${which}.${k}`);
    }
  }
  if (COLOR_RE.test(JSON.stringify(bp.visual ?? {}))) bad.push('visual');
  return bad;
}

const LAYER2_ENGINES = new Set(['audio-bed', 'particle-field', 'screen-fx']);

function gate2(bp, pack, variants) {
  const errs = [];
  const orn = bp.visual?.ornament;
  if (LAYER2_ENGINES.has(bp.engine)) {
    errs.push(`G2: "${bp.engine}" belongs to Layer 2 Scene Atmosphere, not inline Layer 1 packs`);
  }
  if (bp.genre !== pack.genre) errs.push(`G2: genre "${bp.genre}" must equal pack genre`);
  const paper = bp.engine === 'artifact-doc' || bp.visual?.layout === 'decree';
  if (paper && INSTRUMENT_ORNAMENTS.has(orn)) {
    errs.push(`G2: paper artifact cannot pin instrument ornament "${orn}"`);
  }
  if ((FRAMELESS.has(bp.engine) || STAGE.has(bp.engine)) && !['inherit', 'minimal'].includes(orn)) {
    errs.push(`G2: frameless/stage engine "${bp.engine}" must use ornament inherit|minimal`);
  }
  const v = variants[bp.engine];
  if (v) {
    if (!v.values.includes(bp.visual?.layout)) {
      errs.push(`G2: visual.layout "${bp.visual?.layout}" not a ${bp.engine} ${v.key}`);
    }
    for (const props of [bp.defaultProps, bp.sampleProps]) {
      const want = props?.[v.key];
      if (want !== undefined && !v.values.includes(want)) {
        errs.push(`G2: ${v.key} "${want}" is not a ${bp.engine} variant`);
      }
    }
    const field = bp.fields.find((f) => f.key === v.key);
    for (const o of field?.options ?? []) {
      if (!v.values.includes(o.value)) errs.push(`G2: ${v.key} option "${o.value}" unsupported`);
    }
  }
  const colors = colorProps(bp);
  if (colors.length)
    errs.push(`G2: hard-coded colour breaks DNA neutrality in ${colors.join(', ')}`);
  return errs;
}

/** G3: a sample must show the same mechanic as the default (variant key). */
export function sampleMechanicIssues(bp, variants) {
  const key = variants[bp.engine]?.key;
  if (!key) return [];
  const s = bp.sampleProps?.[key];
  const d = bp.defaultProps?.[key];
  return s !== undefined && s !== d
    ? [`G3: sampleProps.${key} "${s}" must match defaultProps "${d}"`]
    : [];
}

/** G3 (05A): sci-fi channel copy must not leak into packs whose genres have no ciphers. */
const NO_SCIFI_PACKS = new Set([
  'pack-fantasy-myth',
  'pack-historical-epistolary',
  'pack-romance-cozy',
  'pack-literary-academic',
]);
const SCIFI_LEAK_RE = /AES-Q|ENCRYPTED/i;
function sciFiLeak(bp, packId) {
  if (!NO_SCIFI_PACKS.has(packId)) return [];
  const props = `${JSON.stringify(bp.sampleProps ?? {})} ${JSON.stringify(bp.defaultProps ?? {})}`;
  return SCIFI_LEAK_RE.test(props) ? ['G3: sci-fi copy (AES-Q / ENCRYPTED) leaks into props'] : [];
}

function gate4(bp) {
  const errs = [];
  for (const fmt of ['transcript', 'summary', 'royalRoadHtml', 'epubXhtml']) {
    const tpl = bp.exports?.[fmt];
    if (!tpl || !tpl.trim()) {
      errs.push(`G4: empty export template "${fmt}"`);
      continue;
    }
    for (const props of [bp.sampleProps, bp.defaultProps]) {
      const out = renderBlueprintExport(bp, props, fmt);
      if (!out.trim()) errs.push(`G4: rendered "${fmt}" is empty`);
      if (/\{\{|\}\}/.test(out)) errs.push(`G4: unresolved placeholder in "${fmt}"`);
      if (fmt === 'royalRoadHtml' || fmt === 'epubXhtml') {
        const tagErrs = templateTagIssues(out);
        if (tagErrs.length) errs.push(`G4: disallowed HTML in "${fmt}": ${tagErrs.join(', ')}`);
        if (/<(p|h[1-6]|li|b|strong|i|em)>\s*<\/\1>/i.test(out)) {
          errs.push(`G4: empty tag rendered in "${fmt}"`);
        }
        for (const st of out.matchAll(/style="([^"]*)"/g)) {
          const s = styleIssues(st[1]);
          if (s.length) errs.push(`G4: unsafe inline CSS in "${fmt}": ${s.join(', ')}`);
        }
      }
      if (fmt === 'epubXhtml') {
        if (VOID_OPEN.test(out)) errs.push('G4: unclosed void tag in epubXhtml (use <br/>, <hr/>)');
        const x = xhtmlIssues(out);
        if (x.length) errs.push(`G4: malformed epubXhtml: ${x.join(', ')}`);
      }
    }
  }
  return [...new Set(errs)];
}

/** Quota: each pack holds exactly its starters + newQuota per engine; totals match taxonomy. */
export function quotaIssues(drafts, tax) {
  const errs = [];
  const engineTotals = {};
  for (const d of drafts) {
    const want = {};
    const starterEngines = d.payload.blueprints.filter((b) => !d.authoredIds.includes(b.id));
    for (const b of starterEngines) want[b.engine] = (want[b.engine] ?? 0) + 1;
    for (const [e, n] of Object.entries(d.spec.newQuota)) want[e] = (want[e] ?? 0) + n;
    const have = {};
    for (const b of d.payload.blueprints) {
      have[b.engine] = (have[b.engine] ?? 0) + 1;
      engineTotals[b.engine] = (engineTotals[b.engine] ?? 0) + 1;
    }
    for (const e of new Set([...Object.keys(want), ...Object.keys(have)])) {
      if ((want[e] ?? 0) !== (have[e] ?? 0)) {
        errs.push(`${d.spec.packId}: ${e} has ${have[e] ?? 0}, quota ${want[e] ?? 0}`);
      }
    }
    if (d.payload.blueprints.length !== d.spec.count) {
      errs.push(
        `${d.spec.packId}: ${d.payload.blueprints.length} blueprints, expected ${d.spec.count}`,
      );
    }
  }
  for (const [e, n] of Object.entries(tax.engineTotals)) {
    if ((engineTotals[e] ?? 0) < n) errs.push(`engine ${e}: ${engineTotals[e] ?? 0} < ${n}`);
  }
  return { errs, engineTotals };
}

/** Gates 1-4 over every pack draft. Returns per-blueprint failures. */
export function runStaticGates(drafts, tax) {
  const failures = [];
  const byEngine = new Map();
  const seenIds = new Set();
  for (const d of drafts) {
    for (const bp of d.payload.blueprints) {
      const errs = [];
      if (seenIds.has(bp.id)) errs.push(`G1: duplicate blueprint id ${bp.id}`);
      seenIds.add(bp.id);
      const v = validateBlueprint(bp);
      if (!v.ok) {
        failures.push({
          packId: d.spec.packId,
          id: bp.id,
          engine: bp.engine,
          errs: v.errors.map((e) => `G1: ${e}`),
        });
        continue;
      }
      const textBlob = `${bp.name} ${bp.tagline} ${JSON.stringify(bp.sampleProps)} ${JSON.stringify(bp.defaultProps)}`;
      if (EMOJI_RE.test(textBlob)) errs.push('G1: emoji in blueprint text/props (monochrome only)');
      errs.push(...gate2(bp, d.spec, tax.variants));
      for (const re of BANNED_SLOP) if (re.test(textBlob)) errs.push(`G3: banned cliche ${re}`);
      errs.push(...sciFiLeak(bp, d.spec.packId));
      errs.push(...sampleMechanicIssues(bp, tax.variants));
      const tokens = tokenize(bp);
      const peers = byEngine.get(bp.engine) ?? [];
      for (const peer of peers) {
        const sim = jaccard(tokens, peer.tokens);
        if (sim >= JACCARD_MAX) {
          errs.push(
            `G3: near-duplicate of "${peer.id}" (Jaccard ${sim.toFixed(2)} >= ${JACCARD_MAX})`,
          );
        }
      }
      peers.push({ id: bp.id, tokens });
      byEngine.set(bp.engine, peers);
      errs.push(...gate4(bp));
      if (errs.length) failures.push({ packId: d.spec.packId, id: bp.id, engine: bp.engine, errs });
    }
  }
  return failures;
}
